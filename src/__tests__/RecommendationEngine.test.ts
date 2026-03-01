import * as vscode from 'vscode';
import { RecommendationEngine } from '../services/RecommendationEngine';
import { FlowAnalyzer } from '../services/FlowAnalyzer';
import { ActivityTracker } from '../services/ActivityTracker';
import { SpotifyAuth } from '../services/SpotifyAuth';
import { SpotifyAPI } from '../services/SpotifyAPI';
import { FlowState } from '../types/FlowState';
import { SpotifyTrack } from '../types/SpotifyTypes';
import { ExtensionContext } from '../__tests__/mocks/vscode';

// A minimal SpotifyTrack factory for test doubles
function makeTrack(id: string): SpotifyTrack {
    return {
        id,
        name: `Track ${id}`,
        artists: [{ id: 'artist', name: 'Artist', external_urls: { spotify: '' } }],
        album: { id: 'album', name: 'Album', images: [] },
        external_urls: { spotify: `https://open.spotify.com/track/${id}` },
        preview_url: null,
        duration_ms: 200000
    };
}

const MOCK_TRACKS = [makeTrack('t1'), makeTrack('t2'), makeTrack('t3')];

describe('RecommendationEngine', () => {
    let mockContext: vscode.ExtensionContext;
    let activityTracker: ActivityTracker;
    let flowAnalyzer: FlowAnalyzer;
    let spotifyAuth: SpotifyAuth;
    let recommendationEngine: RecommendationEngine;

    beforeEach(() => {
        jest.useFakeTimers();
        mockContext = new ExtensionContext();
        activityTracker = new ActivityTracker(mockContext);
        flowAnalyzer = new FlowAnalyzer(mockContext, activityTracker);
        spotifyAuth = new SpotifyAuth(mockContext);
        recommendationEngine = new RecommendationEngine(mockContext, flowAnalyzer, spotifyAuth);
    });

    afterEach(() => {
        flowAnalyzer.stop();
        activityTracker.stop();
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    // -----------------------------------------------------------------------
    // Initialisation
    // -----------------------------------------------------------------------

    test('should initialize without throwing', () => {
        expect(recommendationEngine).toBeDefined();
    });

    test('getCurrentFlowState delegates to FlowAnalyzer', () => {
        jest.spyOn(flowAnalyzer, 'getCurrentState').mockReturnValue(FlowState.ACTIVE);
        expect(recommendationEngine.getCurrentFlowState()).toBe(FlowState.ACTIVE);
    });

    test('getCurrentMetrics delegates to FlowAnalyzer', () => {
        const metrics = activityTracker.getMetrics();
        jest.spyOn(flowAnalyzer, 'getCurrentMetrics').mockReturnValue(metrics);
        expect(recommendationEngine.getCurrentMetrics()).toEqual(metrics);
    });

    // -----------------------------------------------------------------------
    // Offline fallback — unauthenticated
    // -----------------------------------------------------------------------

    test('should return offline tracks when not authenticated', async () => {
        jest.spyOn(spotifyAuth, 'isAuthenticated').mockResolvedValue(false);
        jest.spyOn(flowAnalyzer, 'getCurrentState').mockReturnValue(FlowState.DEEP_FOCUS);

        const result = await recommendationEngine.refreshRecommendations();

        expect(result).not.toBeNull();
        expect(result!.tracks.length).toBeGreaterThan(0);
        expect(result!.flowState).toBe(FlowState.DEEP_FOCUS);
    });

    test('offline fallback tracks differ per flow state', async () => {
        jest.spyOn(spotifyAuth, 'isAuthenticated').mockResolvedValue(false);

        jest.spyOn(flowAnalyzer, 'getCurrentState').mockReturnValue(FlowState.IDLE);
        const idleResult = await recommendationEngine.refreshRecommendations();

        // Reset cache so we get a fresh response for the next call
        (recommendationEngine as any).cachedRecommendations = null;
        (recommendationEngine as any).lastRefreshTime = 0;

        jest.spyOn(flowAnalyzer, 'getCurrentState').mockReturnValue(FlowState.DEEP_FOCUS);
        const deepResult = await recommendationEngine.refreshRecommendations();

        expect(idleResult!.flowState).toBe(FlowState.IDLE);
        expect(deepResult!.flowState).toBe(FlowState.DEEP_FOCUS);
        // The track lists should not be identical
        const idleIds = idleResult!.tracks.map(t => t.id).sort();
        const deepIds = deepResult!.tracks.map(t => t.id).sort();
        expect(idleIds).not.toEqual(deepIds);
    });

    // -----------------------------------------------------------------------
    // Caching
    // -----------------------------------------------------------------------

    test('should return cached result within CACHE_DURATION', async () => {
        jest.spyOn(spotifyAuth, 'isAuthenticated').mockResolvedValue(false);
        jest.spyOn(flowAnalyzer, 'getCurrentState').mockReturnValue(FlowState.ACTIVE);

        const first = await recommendationEngine.refreshRecommendations();

        // Advance time by less than 5 minutes
        jest.advanceTimersByTime(2 * 60 * 1000);

        // Make isAuthenticated behave differently — cached result should be returned anyway
        jest.spyOn(spotifyAuth, 'isAuthenticated').mockResolvedValue(true);
        const second = await recommendationEngine.refreshRecommendations();

        // Should be the same object from cache
        expect(second).toBe(first);
    });

    test('refreshes when cache is expired', async () => {
        jest.spyOn(spotifyAuth, 'isAuthenticated').mockResolvedValue(false);
        jest.spyOn(flowAnalyzer, 'getCurrentState').mockReturnValue(FlowState.ACTIVE);

        await recommendationEngine.refreshRecommendations();

        // Advance past CACHE_DURATION (5 minutes)
        jest.advanceTimersByTime(6 * 60 * 1000);

        // Second call should go through the full path again
        const isAuthSpy = jest.spyOn(spotifyAuth, 'isAuthenticated').mockResolvedValue(false);
        await recommendationEngine.refreshRecommendations();

        // isAuthenticated should have been called again (not returned early from cache)
        expect(isAuthSpy).toHaveBeenCalled();
    });

    // -----------------------------------------------------------------------
    // Offline fallback — API error
    // -----------------------------------------------------------------------

    test('should fall back to offline tracks when Spotify API throws', async () => {
        jest.spyOn(spotifyAuth, 'isAuthenticated').mockResolvedValue(true);
        jest.spyOn(flowAnalyzer, 'getCurrentState').mockReturnValue(FlowState.TRANSITIONING);

        // Simulate SpotifyAPI being initialised but all calls failing
        const mockAPI = {
            getRecentlyPlayed: jest.fn().mockRejectedValue(new Error('Network error')),
            getTopTracks: jest.fn().mockRejectedValue(new Error('Network error')),
            searchTracks: jest.fn().mockRejectedValue(new Error('Network error'))
        } as unknown as SpotifyAPI;
        (recommendationEngine as any).spotifyAPI = mockAPI;

        const result = await recommendationEngine.refreshRecommendations();

        expect(result).not.toBeNull();
        expect(result!.tracks.length).toBeGreaterThan(0);
        expect(result!.flowState).toBe(FlowState.TRANSITIONING);
    });

    test('should prefer stale cache over offline tracks on API error', async () => {
        jest.spyOn(spotifyAuth, 'isAuthenticated').mockResolvedValue(true);
        jest.spyOn(flowAnalyzer, 'getCurrentState').mockReturnValue(FlowState.ACTIVE);

        // Pre-populate cache
        const staleResult = { tracks: MOCK_TRACKS, flowState: FlowState.ACTIVE, timestamp: Date.now() };
        (recommendationEngine as any).cachedRecommendations = staleResult;
        (recommendationEngine as any).lastRefreshTime = 0; // force cache expiry

        const mockAPI = {
            getRecentlyPlayed: jest.fn().mockRejectedValue(new Error('API down')),
            getTopTracks: jest.fn().mockRejectedValue(new Error('API down')),
            searchTracks: jest.fn().mockRejectedValue(new Error('API down'))
        } as unknown as SpotifyAPI;
        (recommendationEngine as any).spotifyAPI = mockAPI;

        const result = await recommendationEngine.refreshRecommendations();

        // Should return the stale cache, not generate offline tracks
        expect(result).toBe(staleResult);
    });

    // -----------------------------------------------------------------------
    // getRecommendations (public entry point)
    // -----------------------------------------------------------------------

    test('getRecommendations returns cached data without calling isAuthenticated again', async () => {
        jest.spyOn(flowAnalyzer, 'getCurrentState').mockReturnValue(FlowState.IDLE);
        const isAuthSpy = jest.spyOn(spotifyAuth, 'isAuthenticated').mockResolvedValue(false);

        // First call — populates the cache
        const first = await recommendationEngine.refreshRecommendations();
        const callCountAfterFirst = isAuthSpy.mock.calls.length;

        // getRecommendations() should hit the cache and not call isAuthenticated again
        const second = await recommendationEngine.getRecommendations();

        expect(second).toBe(first);
        expect(isAuthSpy.mock.calls.length).toBe(callCountAfterFirst); // no extra call
    });
});
