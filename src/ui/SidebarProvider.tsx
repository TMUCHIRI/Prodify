import * as vscode from 'vscode';
import { RecommendationEngine } from '../services/RecommendationEngine';
import { FlowAnalyzer } from '../services/FlowAnalyzer';
import { SpotifyAuth } from '../services/SpotifyAuth';
import { ActivityTracker } from '../services/ActivityTracker';
import { SettingsManager } from '../services/SettingsManager';
import { FlowState } from '../types/FlowState';
import { FlowMetrics } from '../types/FlowMetrics';
import { SpotifyTrack } from '../types/SpotifyTypes';
import { ErrorHandler } from '../utils/ErrorHandler';
import { StorageManager } from '../utils/StorageManager';

export class SidebarProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'prodifySidebar';

    private _view?: vscode.WebviewView;
    private context: vscode.ExtensionContext;
    private recommendationEngine: RecommendationEngine;
    private flowAnalyzer: FlowAnalyzer;
    private spotifyAuth: SpotifyAuth;
    private activityTracker: ActivityTracker;
    private settingsManager: SettingsManager;

    constructor(
        context: vscode.ExtensionContext,
        recommendationEngine: RecommendationEngine,
        flowAnalyzer: FlowAnalyzer,
        spotifyAuth: SpotifyAuth,
        activityTracker: ActivityTracker
    ) {
        this.context = context;
        this.recommendationEngine = recommendationEngine;
        this.flowAnalyzer = flowAnalyzer;
        this.spotifyAuth = spotifyAuth;
        this.activityTracker = activityTracker;
        this.settingsManager = new SettingsManager(context);

        // Listen to flow state changes
        this.flowAnalyzer.onFlowStateChange(() => {
            this.updateWebview();
        });
    }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken
    ) {
        try {
            ErrorHandler.logInfo('resolveWebviewView called');
            this._view = webviewView;

            webviewView.webview.options = {
                enableScripts: true,
                localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, 'out')]
            };

            const html = this.getHtmlForWebview(webviewView.webview);
            webviewView.webview.html = html;
            ErrorHandler.logInfo('Webview HTML set successfully');
        } catch (error) {
            ErrorHandler.logError(error as Error, 'SidebarProvider.resolveWebviewView');
            webviewView.webview.html = `<html><body><h1>Error loading Prodify</h1><p>${error}</p></body></html>`;
        }

        // Handle messages from webview
        webviewView.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'getState':
                    await this.updateWebview();
                    break;
                case 'refresh':
                    await this.recommendationEngine.refreshRecommendations();
                    await this.updateWebview();
                    break;
                case 'authenticate':
                    try {
                        await this.spotifyAuth.authenticate();
                        vscode.window.showInformationMessage('Prodify: Successfully authenticated with Spotify!');
                        await this.updateWebview();
                    } catch (error) {
                        const msg = (error as Error)?.message ?? String(error);
                        if (msg.includes('Client ID not configured')) {
                            // Give the user a direct path to fix the problem
                            const action = await vscode.window.showErrorMessage(
                                'Prodify: Spotify Client ID is not set. Register your app at developer.spotify.com, then paste the Client ID into settings.',
                                'Open Settings'
                            );
                            if (action === 'Open Settings') {
                                vscode.commands.executeCommand(
                                    'workbench.action.openSettings',
                                    'prodify.spotifyClientId'
                                );
                            }
                        } else {
                            ErrorHandler.showError(`Authentication failed: ${msg}`);
                        }
                    }
                    break;
                case 'exportData':
                    await this.exportData();
                    break;
                case 'clearData':
                    await this.clearData();
                    break;
                case 'openSettings':
                    vscode.commands.executeCommand('workbench.action.openSettings', '@ext:prodify');
                    break;
            }
        });

        // Initial update
        this.updateWebview();
    }

    private async updateWebview() {
        if (!this._view) {
            return;
        }

        const flowState = this.flowAnalyzer.getCurrentState();
        const metrics = this.flowAnalyzer.getCurrentMetrics();
        const isAuthenticated = await this.spotifyAuth.isAuthenticated();
        const hasClientId = this.settingsManager.getSpotifyClientId().length > 0;

        let tracks: SpotifyTrack[] = [];
        if (isAuthenticated) {
            const recommendations = await this.recommendationEngine.getRecommendations();
            if (recommendations) {
                tracks = recommendations.tracks;
            }
        }

        this._view.webview.postMessage({
            command: 'updateState',
            flowState,
            metrics,
            tracks,
            isAuthenticated,
            hasClientId
        });
    }

    public refresh() {
        this.updateWebview();
    }

    private async exportData() {
        const metrics = this.flowAnalyzer.getCurrentMetrics();
        const flowState = this.flowAnalyzer.getCurrentState();
        const recommendations = await this.recommendationEngine.getRecommendations();

        const data = {
            exportDate: new Date().toISOString(),
            flowState,
            metrics,
            recommendations: recommendations ? {
                flowState: recommendations.flowState,
                trackCount: recommendations.tracks.length,
                timestamp: recommendations.timestamp
            } : null
        };

        const json = JSON.stringify(data, null, 2);
        const uri = await vscode.window.showSaveDialog({
            defaultUri: vscode.Uri.file('prodify-export.json'),
            filters: {
                'JSON': ['json']
            }
        });

        if (uri) {
            const encoder = new TextEncoder();
            await vscode.workspace.fs.writeFile(uri, encoder.encode(json));
            vscode.window.showInformationMessage('Prodify: Data exported successfully!');
        }
    }

    private async clearData() {
        const result = await vscode.window.showWarningMessage(
            'Are you sure you want to clear all stored data? This cannot be undone.',
            { modal: true },
            'Clear Data'
        );

        if (result === 'Clear Data') {
            // Clear persisted metrics and recommendations
            const storageManager = new StorageManager(this.context);
            await storageManager.clearWorkspaceData();

            // Reset the live ActivityTracker session counters
            this.activityTracker.reset();

            vscode.window.showInformationMessage('Prodify: Data cleared successfully!');
            await this.updateWebview();
        }
    }

    private getHtmlForWebview(webview: vscode.Webview): string {
        // Get paths to resources
        const scriptUri = webview.asWebviewUri(
            vscode.Uri.joinPath(this.context.extensionUri, 'out', 'ui', 'bundle.js')
        );

        // Read the HTML template
        const htmlPath = vscode.Uri.joinPath(this.context.extensionUri, 'src', 'ui', 'index.html');
        // For now, we'll inline the HTML since we can't read files easily
        // In production, you'd read the file and replace the script src

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Prodify</title>
    <style>
        body {
            margin: 0;
            padding: 0;
            font-family: var(--vscode-font-family);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
        }
        button {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 5px 10px;
            cursor: pointer;
            border-radius: 2px;
        }
        button:hover {
            background-color: var(--vscode-button-hoverBackground);
        }
        button:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
    </style>
</head>
<body>
    <div id="root">
        <div style="padding: 20px;">
            <h2>Loading Prodify...</h2>
            <p>If this message persists, check the browser console for errors.</p>
        </div>
    </div>
    <script>
        console.log('Prodify: Initializing webview...');
        try {
            const vscode = acquireVsCodeApi();
            window.vscode = vscode;
            console.log('Prodify: VS Code API acquired');
        } catch (error) {
            console.error('Prodify: Error acquiring VS Code API:', error);
        }
    </script>
    <script src="${scriptUri}" onerror="console.error('Prodify: Failed to load bundle.js')"></script>
    <script>
        // Fallback: if React doesn't load, show error
        setTimeout(() => {
            const root = document.getElementById('root');
            if (root && root.children.length === 1 && root.querySelector('h2')?.textContent === 'Loading Prodify...') {
                root.innerHTML = '<div style="padding: 20px;"><h2>Error Loading Prodify</h2><p>Failed to load React application. Check the browser console for details.</p><p>Script URI: ' + '${scriptUri}' + '</p></div>';
            }
        }, 3000);
    </script>
</body>
</html>`;
    }
}

