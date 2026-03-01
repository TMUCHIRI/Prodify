import * as vscode from 'vscode';
import * as crypto from 'crypto';
import axios from 'axios';
import { SpotifyTokenResponse } from '../types/SpotifyTypes';
import { SettingsManager } from './SettingsManager';
import { ErrorHandler } from '../utils/ErrorHandler';

export class SpotifyAuth {
    private context: vscode.ExtensionContext;
    private settingsManager: SettingsManager;
    private readonly SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize';
    private readonly SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
    // Deduplicates concurrent refresh calls so only one HTTP request is in-flight
    private refreshInFlight: Promise<string> | null = null;
    private readonly SCOPES = [
        'user-read-recently-played',
        'user-top-read',
        'playlist-read-private',
        'user-read-private'
    ].join(' ');

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
        this.settingsManager = new SettingsManager(context);
    }

    async authenticate(): Promise<void> {
        const clientId = this.settingsManager.getSpotifyClientId();
        if (!clientId) {
            throw new Error('Spotify Client ID not configured. Please set prodify.spotifyClientId in settings.');
        }

        // Generate PKCE code verifier and challenge
        const codeVerifier = this.generateCodeVerifier();
        const codeChallenge = await this.generateCodeChallenge(codeVerifier);
        
        // Store code verifier for later use
        await this.context.secrets.store('spotify_code_verifier', codeVerifier);

        // Generate state for CSRF protection
        const state = crypto.randomBytes(16).toString('hex');
        await this.context.secrets.store('spotify_auth_state', state);

        // Build authorization URL
        const redirectUri = this.settingsManager.getSpotifyRedirectUri();
        const authUrl = new URL(this.SPOTIFY_AUTH_URL);
        authUrl.searchParams.append('response_type', 'code');
        authUrl.searchParams.append('client_id', clientId);
        authUrl.searchParams.append('scope', this.SCOPES);
        authUrl.searchParams.append('redirect_uri', redirectUri);
        authUrl.searchParams.append('state', state);
        authUrl.searchParams.append('code_challenge_method', 'S256');
        authUrl.searchParams.append('code_challenge', codeChallenge);

        // Open browser for authentication
        await vscode.env.openExternal(vscode.Uri.parse(authUrl.toString()));

        // Start local server to receive callback
        const authCode = await this.startCallbackServer(state);
        
        // Exchange authorization code for tokens
        await this.exchangeCodeForTokens(authCode, codeVerifier, redirectUri);
    }

    private generateCodeVerifier(): string {
        return crypto.randomBytes(32).toString('base64url');
    }

    private async generateCodeChallenge(verifier: string): Promise<string> {
        const hash = crypto.createHash('sha256').update(verifier).digest();
        return hash.toString('base64url');
    }

    private startCallbackServer(expectedState: string): Promise<string> {
        return new Promise((resolve, reject) => {
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const http = require('http');
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const url = require('url');
            
            const redirectUri = this.settingsManager.getSpotifyRedirectUri();
            const parsedRedirectUri = new URL(redirectUri);
            const port = parseInt(parsedRedirectUri.port, 10) || 8888;
            // Bind to the exact hostname in the redirect URI.
            // Spotify does an exact string match on redirect_uri, so the callback
            // server must listen on the same host (127.0.0.1 ≠ localhost).
            const hostname = parsedRedirectUri.hostname;

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const server = http.createServer((req: any, res: any) => {
                const parsedUrl = url.parse(req.url, true);
                
                if (parsedUrl.pathname === '/callback') {
                    const code = parsedUrl.query.code;
                    const state = parsedUrl.query.state;
                    const error = parsedUrl.query.error;

                    if (error) {
                        res.writeHead(400, { 'Content-Type': 'text/html' });
                        res.end(`<html><body><h1>Authentication Error</h1><p>${error}</p></body></html>`);
                        server.close();
                        reject(new Error(`Spotify authentication error: ${error}`));
                        return;
                    }

                    if (state !== expectedState) {
                        res.writeHead(400, { 'Content-Type': 'text/html' });
                        res.end('<html><body><h1>Authentication Error</h1><p>Invalid state parameter</p></body></html>');
                        server.close();
                        reject(new Error('Invalid state parameter'));
                        return;
                    }

                    res.writeHead(200, { 'Content-Type': 'text/html' });
                    res.end('<html><body><h1>Authentication Successful</h1><p>You can close this window and return to VS Code.</p></body></html>');
                    server.close();
                    
                    if (code) {
                        resolve(code);
                    } else {
                        reject(new Error('No authorization code received'));
                    }
                } else {
                    res.writeHead(404);
                    res.end('Not found');
                }
            });

            server.listen(port, hostname, () => {
                ErrorHandler.logInfo(`Callback server listening on ${hostname}:${port}`);
            });

            server.on('error', (err: Error) => {
                reject(new Error(`Failed to start callback server: ${err.message}`));
            });

            // Timeout after 5 minutes
            setTimeout(() => {
                server.close();
                reject(new Error('Authentication timeout'));
            }, 300000);
        });
    }

    private async exchangeCodeForTokens(
        authCode: string,
        codeVerifier: string,
        redirectUri: string
    ): Promise<void> {
        const clientId = this.settingsManager.getSpotifyClientId();
        
        try {
            const response = await axios.post<SpotifyTokenResponse>(
                this.SPOTIFY_TOKEN_URL,
                new URLSearchParams({
                    grant_type: 'authorization_code',
                    code: authCode,
                    redirect_uri: redirectUri,
                    client_id: clientId,
                    code_verifier: codeVerifier
                }),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded'
                    }
                }
            );

            await this.storeTokens(response.data);
            ErrorHandler.logInfo('Successfully authenticated with Spotify');
        } catch (error) {
            await ErrorHandler.handleApiError(error, 'exchange authorization code');
            throw error;
        }
    }

    async refreshAccessToken(): Promise<string> {
        // If a refresh is already in-flight, reuse the same promise so concurrent
        // callers don't each fire their own token-refresh HTTP request.
        if (this.refreshInFlight) {
            return this.refreshInFlight;
        }

        this.refreshInFlight = this._doRefreshAccessToken();
        try {
            return await this.refreshInFlight;
        } finally {
            this.refreshInFlight = null;
        }
    }

    private async _doRefreshAccessToken(): Promise<string> {
        const refreshToken = await this.getRefreshToken();
        if (!refreshToken) {
            throw new Error('No refresh token available. Please re-authenticate.');
        }

        const clientId = this.settingsManager.getSpotifyClientId();

        try {
            const response = await axios.post<SpotifyTokenResponse>(
                this.SPOTIFY_TOKEN_URL,
                new URLSearchParams({
                    grant_type: 'refresh_token',
                    refresh_token: refreshToken,
                    client_id: clientId
                }),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded'
                    }
                }
            );

            await this.storeTokens(response.data);
            return response.data.access_token;
        } catch (error) {
            await ErrorHandler.handleApiError(error, 'refresh access token');
            throw error;
        }
    }

    async getAccessToken(): Promise<string | null> {
        const token = await this.context.secrets.get('spotify_access_token');
        const expiresAt = await this.context.secrets.get('spotify_token_expires_at');
        
        if (!token || !expiresAt) {
            return null;
        }

        // Check if token is expired (with 5 minute buffer)
        const expiresAtTime = parseInt(expiresAt, 10);
        const now = Date.now();
        if (now >= expiresAtTime - 300000) {
            // Token expired or about to expire, refresh it
            try {
                return await this.refreshAccessToken();
            } catch (error) {
                ErrorHandler.logError(error as Error, 'SpotifyAuth');
                return null;
            }
        }

        return token;
    }

    private async getRefreshToken(): Promise<string | null> {
        const token = await this.context.secrets.get('spotify_refresh_token');
        return token || null;
    }

    private async storeTokens(tokenResponse: SpotifyTokenResponse): Promise<void> {
        const expiresAt = Date.now() + (tokenResponse.expires_in * 1000);
        
        await this.context.secrets.store('spotify_access_token', tokenResponse.access_token);
        await this.context.secrets.store('spotify_token_expires_at', expiresAt.toString());
        
        if (tokenResponse.refresh_token) {
            await this.context.secrets.store('spotify_refresh_token', tokenResponse.refresh_token);
        }
    }

    async isAuthenticated(): Promise<boolean> {
        const token = await this.getAccessToken();
        return token !== null;
    }

    async logout(): Promise<void> {
        await this.context.secrets.delete('spotify_access_token');
        await this.context.secrets.delete('spotify_refresh_token');
        await this.context.secrets.delete('spotify_token_expires_at');
        await this.context.secrets.delete('spotify_code_verifier');
        await this.context.secrets.delete('spotify_auth_state');
    }
}

