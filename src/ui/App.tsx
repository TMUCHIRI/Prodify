import * as React from 'react';
import { FlowIndicator } from './components/FlowIndicator';
import { PlaylistList } from './components/PlaylistList';
import { Settings } from './components/Settings';
import { FlowState } from '../types/FlowState';
import { SpotifyTrack } from '../types/SpotifyTypes';
import { FlowMetrics } from '../types/FlowMetrics';

interface AppState {
    flowState: FlowState;
    metrics: FlowMetrics | null;
    tracks: SpotifyTrack[];
    isAuthenticated: boolean;
    hasClientId: boolean;
    isLoading: boolean;
    showSettings: boolean;
}

export default class App extends React.Component<{}, AppState> {
    private vscode: any;
    // Prevents the user from spamming the Refresh button and hitting Spotify rate limits
    private lastRefreshTime: number = 0;
    private readonly REFRESH_COOLDOWN_MS = 30_000;

    constructor(props: {}) {
        super(props);
        
        // Get vscode API - it should already be available from the HTML script
        if ((window as any).vscode) {
            this.vscode = (window as any).vscode;
        } else {
            // Fallback: try to acquire it
            try {
                this.vscode = (window as any).acquireVsCodeApi();
                (window as any).vscode = this.vscode;
            } catch (error) {
                console.error('Failed to acquire VS Code API:', error);
                // Create a mock for development
                this.vscode = {
                    postMessage: (msg: any) => console.log('postMessage:', msg),
                    getState: () => null,
                    setState: () => {}
                };
            }
        }
        
        this.state = {
            flowState: FlowState.IDLE,
            metrics: null,
            tracks: [],
            isAuthenticated: false,
            hasClientId: false,
            isLoading: true,
            showSettings: false
        };
    }

    componentDidMount() {
        // Request initial data
        this.vscode.postMessage({ command: 'getState' });

        // Listen for messages from extension
        window.addEventListener('message', (event: MessageEvent) => {
            const message = event.data;
            switch (message.command) {
                case 'updateState':
                    this.setState({
                        flowState: message.flowState,
                        metrics: message.metrics,
                        tracks: message.tracks || [],
                        isAuthenticated: message.isAuthenticated || false,
                        hasClientId: message.hasClientId || false,
                        isLoading: false
                    });
                    break;
                case 'refreshComplete':
                    this.vscode.postMessage({ command: 'getState' });
                    break;
            }
        });
    }

    handleRefresh = () => {
        const now = Date.now();
        if (now - this.lastRefreshTime < this.REFRESH_COOLDOWN_MS) {
            return; // Still within cooldown — ignore click
        }
        this.lastRefreshTime = now;
        this.setState({ isLoading: true });
        this.vscode.postMessage({ command: 'refresh' });
    };

    handleAuthenticate = () => {
        this.vscode.postMessage({ command: 'authenticate' });
    };

    handleToggleSettings = () => {
        this.setState({ showSettings: !this.state.showSettings });
    };

    handleExportData = () => {
        this.vscode.postMessage({ command: 'exportData' });
    };

    handleClearData = () => {
        this.vscode.postMessage({ command: 'clearData' });
    };

    handleOpenSettings = () => {
        this.vscode.postMessage({ command: 'openSettings' });
    };

    render() {
        const { flowState, metrics, tracks, isAuthenticated, hasClientId, isLoading, showSettings } = this.state;

        if (showSettings) {
            return (
                <Settings
                    onBack={this.handleToggleSettings}
                    onExport={this.handleExportData}
                    onClear={this.handleClearData}
                />
            );
        }

        return (
            <div style={{ padding: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <h2 style={{ margin: 0 }}>Prodify</h2>
                    <button onClick={this.handleToggleSettings} style={{ padding: '5px 10px' }}>
                        Settings
                    </button>
                </div>

                <FlowIndicator flowState={flowState} metrics={metrics} />

                {!isAuthenticated && !hasClientId && (
                    <div style={{ margin: '20px 0', padding: '10px', backgroundColor: 'var(--vscode-inputValidation-warningBackground)' }}>
                        <p style={{ margin: '0 0 8px 0', fontWeight: 'bold' }}>Setup required</p>
                        <p style={{ margin: '0 0 8px 0', fontSize: '0.9em' }}>
                            To get Spotify recommendations, create a free app at{' '}
                            <strong>developer.spotify.com</strong>, copy the Client ID, and paste it into settings.
                        </p>
                        <button onClick={this.handleOpenSettings} style={{ padding: '5px 10px' }}>
                            Open Settings
                        </button>
                    </div>
                )}

                {!isAuthenticated && hasClientId && (
                    <div style={{ margin: '20px 0', padding: '10px', backgroundColor: 'var(--vscode-inputValidation-warningBackground)' }}>
                        <p style={{ margin: '0 0 8px 0' }}>Connect your Spotify account to get personalised playlist recommendations.</p>
                        <button onClick={this.handleAuthenticate} style={{ padding: '5px 10px' }}>
                            Connect Spotify
                        </button>
                    </div>
                )}

                {isAuthenticated && (
                    <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
                            <h3 style={{ margin: 0 }}>Recommended Playlists</h3>
                            <button onClick={this.handleRefresh} disabled={isLoading} style={{ padding: '5px 10px' }}>
                                {isLoading ? 'Loading...' : 'Refresh'}
                            </button>
                        </div>
                        <PlaylistList tracks={tracks} isLoading={isLoading} />
                    </>
                )}
            </div>
        );
    }
}

