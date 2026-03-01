import * as vscode from 'vscode';
import { FlowState } from '../types/FlowState';
import { SpotifyTrack } from '../types/SpotifyTypes';
import { FlowAnalyzer } from './FlowAnalyzer';
import { SpotifyAuth } from './SpotifyAuth';
import { SpotifyAPI } from './SpotifyAPI';
import { getRecommendationConfig } from '../config/recommendationRules';
import { getOfflinePlaylists } from './OfflineFallback';
import { StorageManager } from '../utils/StorageManager';
import { ErrorHandler } from '../utils/ErrorHandler';

export interface RecommendationResult {
    tracks: SpotifyTrack[];
    flowState: FlowState;
    timestamp: number;
}

export class RecommendationEngine {
    private context: vscode.ExtensionContext;
    private flowAnalyzer: FlowAnalyzer;
    private spotifyAuth: SpotifyAuth;
    private spotifyAPI: SpotifyAPI | null = null;
    private storageManager: StorageManager;
    private cachedRecommendations: RecommendationResult | null = null;
    private lastRefreshTime: number = 0;
    private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

    constructor(
        context: vscode.ExtensionContext,
        flowAnalyzer: FlowAnalyzer,
        spotifyAuth: SpotifyAuth
    ) {
        this.context = context;
        this.flowAnalyzer = flowAnalyzer;
        this.spotifyAuth = spotifyAuth;
        this.storageManager = new StorageManager(context);

        // Initialize Spotify API when authenticated
        this.initializeSpotifyAPI();

        // Listen to flow state changes
        this.flowAnalyzer.onFlowStateChange(() => {
            // Refresh recommendations when flow state changes
            this.refreshRecommendations();
        });
    }

    private async initializeSpotifyAPI(): Promise<void> {
        const isAuthenticated = await this.spotifyAuth.isAuthenticated();
        if (isAuthenticated) {
            this.spotifyAPI = new SpotifyAPI(this.spotifyAuth);
        }
    }

    async refreshRecommendations(): Promise<RecommendationResult | null> {
        const now = Date.now();
        
        // Check cache
        if (this.cachedRecommendations && 
            (now - this.lastRefreshTime) < this.CACHE_DURATION &&
            this.cachedRecommendations.flowState === this.flowAnalyzer.getCurrentState()) {
            return this.cachedRecommendations;
        }

        // Check if authenticated
        const isAuthenticated = await this.spotifyAuth.isAuthenticated();
        if (!isAuthenticated) {
            ErrorHandler.logInfo('Not authenticated with Spotify. Serving offline recommendations.');
            const flowState = this.flowAnalyzer.getCurrentState();
            const offlineTracks = getOfflinePlaylists(flowState)
                .flatMap(playlist => playlist.tracks);
            const result = { tracks: offlineTracks, flowState, timestamp: now };
            // Cache so repeat calls within CACHE_DURATION skip this path entirely
            this.cachedRecommendations = result;
            this.lastRefreshTime = now;
            return result;
        }

        // Initialize API if needed
        if (!this.spotifyAPI) {
            await this.initializeSpotifyAPI();
            if (!this.spotifyAPI) {
                return null;
            }
        }

        try {
            const flowState = this.flowAnalyzer.getCurrentState();
            const config = getRecommendationConfig(flowState);

            // Fetch personalized listening history in parallel
            const [recentTracks, topTracks] = await Promise.all([
                this.spotifyAPI.getRecentlyPlayed(20).catch(() => [] as SpotifyTrack[]),
                this.spotifyAPI.getTopTracks(20).catch(() => [] as SpotifyTrack[])
            ]);

            // Merge and deduplicate by track ID
            const seen = new Set<string>();
            const combined: SpotifyTrack[] = [];
            for (const track of [...recentTracks, ...topTracks]) {
                if (!seen.has(track.id)) {
                    seen.add(track.id);
                    combined.push(track);
                }
            }

            // Supplement with genre search when personalized history is sparse
            if (combined.length < 10 && config.seedGenres && config.seedGenres.length > 0) {
                const query = config.seedGenres.slice(0, 2).map(g => `genre:${g}`).join(' ');
                const searchResults = await this.spotifyAPI.searchTracks(query, 20).catch(() => [] as SpotifyTrack[]);
                for (const track of searchResults) {
                    if (!seen.has(track.id)) {
                        seen.add(track.id);
                        combined.push(track);
                    }
                }
            }

            // Shuffle and cap at 20
            const recommendations = combined.sort(() => Math.random() - 0.5).slice(0, 20);

            // If all API calls returned empty (e.g. new account, all silent errors), prefer stale
            // cache before serving offline tracks so personalized results are preserved.
            if (recommendations.length === 0) {
                if (this.cachedRecommendations) {
                    ErrorHandler.logInfo('Using cached recommendations — Spotify returned no tracks');
                    return this.cachedRecommendations;
                }
                ErrorHandler.logInfo(`No tracks returned from Spotify. Serving offline tracks for ${flowState}.`);
                const offlineTracks = getOfflinePlaylists(flowState).flatMap(p => p.tracks);
                const offlineResult = { tracks: offlineTracks, flowState, timestamp: now };
                this.cachedRecommendations = offlineResult;
                this.lastRefreshTime = now;
                return offlineResult;
            }

            const result: RecommendationResult = {
                tracks: recommendations,
                flowState,
                timestamp: now
            };

            // Cache the result
            this.cachedRecommendations = result;
            this.lastRefreshTime = now;
            await this.storageManager.saveSessionData('lastRecommendations', result);

            return result;
        } catch (error) {
            ErrorHandler.logError(error as Error, 'RecommendationEngine');

            // Try to return cached recommendations even if expired
            if (this.cachedRecommendations) {
                ErrorHandler.logInfo('Using cached recommendations due to API error');
                return this.cachedRecommendations;
            }

            // Fall back to offline curated playlists so the UI is never empty
            const flowState = this.flowAnalyzer.getCurrentState();
            const offlineTracks = getOfflinePlaylists(flowState)
                .flatMap(playlist => playlist.tracks);
            ErrorHandler.logInfo(`Spotify API unavailable. Serving ${offlineTracks.length} offline tracks for ${flowState}.`);
            return {
                tracks: offlineTracks,
                flowState,
                timestamp: now
            };
        }
    }

    async getRecommendations(): Promise<RecommendationResult | null> {
        // Try to get from cache first
        if (this.cachedRecommendations) {
            const now = Date.now();
            if ((now - this.lastRefreshTime) < this.CACHE_DURATION) {
                return this.cachedRecommendations;
            }
        }

        // Try to load from storage
        const stored = await this.storageManager.getSessionData<RecommendationResult>('lastRecommendations');
        if (stored) {
            this.cachedRecommendations = stored;
            this.lastRefreshTime = stored.timestamp;
        }

        // Refresh if needed
        return await this.refreshRecommendations();
    }

    getCurrentFlowState(): FlowState {
        return this.flowAnalyzer.getCurrentState();
    }

    getCurrentMetrics() {
        return this.flowAnalyzer.getCurrentMetrics();
    }
}




