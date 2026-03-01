import axios, { AxiosInstance } from 'axios';
import {
    SpotifyTrack,
    SpotifyRecentlyPlayedResponse,
    SpotifyTopItemsResponse,
    SpotifySearchResponse
} from '../types/SpotifyTypes';
import { SpotifyAuth } from './SpotifyAuth';
import { ErrorHandler } from '../utils/ErrorHandler';

export class SpotifyAPI {
    private auth: SpotifyAuth;
    private apiClient: AxiosInstance;
    private readonly BASE_URL = 'https://api.spotify.com/v1';

    constructor(auth: SpotifyAuth) {
        this.auth = auth;
        this.apiClient = axios.create({
            baseURL: this.BASE_URL
        });
    }

    private async getAuthenticatedHeaders(): Promise<Record<string, string>> {
        const token = await this.auth.getAccessToken();
        if (!token) {
            throw new Error('Not authenticated with Spotify');
        }
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    }

    async getRecentlyPlayed(limit: number = 20): Promise<SpotifyTrack[]> {
        try {
            const headers = await this.getAuthenticatedHeaders();
            const response = await axios.get<SpotifyRecentlyPlayedResponse>(
                `${this.BASE_URL}/me/player/recently-played`,
                {
                    headers,
                    params: { limit }
                }
            );
            return response.data.items.map(item => item.track);
        } catch (error) {
            await ErrorHandler.handleApiError(error, 'fetch recently played tracks');
            throw error;
        }
    }

    async getTopTracks(limit: number = 20, timeRange: 'short_term' | 'medium_term' | 'long_term' = 'medium_term'): Promise<SpotifyTrack[]> {
        try {
            const headers = await this.getAuthenticatedHeaders();
            const response = await axios.get<SpotifyTopItemsResponse>(
                `${this.BASE_URL}/me/top/tracks`,
                {
                    headers,
                    params: { limit, time_range: timeRange }
                }
            );
            return response.data.items as SpotifyTrack[];
        } catch (error) {
            await ErrorHandler.handleApiError(error, 'fetch top tracks');
            throw error;
        }
    }

    async getTopArtists(limit: number = 20, timeRange: 'short_term' | 'medium_term' | 'long_term' = 'medium_term'): Promise<string[]> {
        try {
            const headers = await this.getAuthenticatedHeaders();
            const response = await axios.get<SpotifyTopItemsResponse>(
                `${this.BASE_URL}/me/top/artists`,
                {
                    headers,
                    params: { limit, time_range: timeRange }
                }
            );
            return response.data.items.map((artist: { id: string }) => artist.id);
        } catch (error) {
            await ErrorHandler.handleApiError(error, 'fetch top artists');
            throw error;
        }
    }

    async searchTracks(query: string, limit: number = 20): Promise<SpotifyTrack[]> {
        try {
            const headers = await this.getAuthenticatedHeaders();
            const response = await axios.get<SpotifySearchResponse>(
                `${this.BASE_URL}/search`,
                {
                    headers,
                    params: { q: query, type: 'track', limit, market: 'from_token' }
                }
            );
            return response.data.tracks.items;
        } catch (error) {
            await ErrorHandler.handleApiError(error, 'search tracks');
            throw error;
        }
    }
}


