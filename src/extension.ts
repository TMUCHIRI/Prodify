import * as vscode from 'vscode';
import { ActivityTracker } from './services/ActivityTracker';
import { FlowAnalyzer } from './services/FlowAnalyzer';
import { SpotifyAuth } from './services/SpotifyAuth';
import { RecommendationEngine } from './services/RecommendationEngine';
import { SettingsManager } from './services/SettingsManager';
import { SidebarProvider } from './ui/SidebarProvider';
import { ErrorHandler } from './utils/ErrorHandler';

let activityTracker: ActivityTracker | undefined;
let flowAnalyzer: FlowAnalyzer | undefined;
let spotifyAuth: SpotifyAuth | undefined;
let recommendationEngine: RecommendationEngine | undefined;
let sidebarProvider: SidebarProvider | undefined;
let statusBarItem: vscode.StatusBarItem | undefined;

export function activate(context: vscode.ExtensionContext) {
    // Initialize error handler
    ErrorHandler.initialize(context);
    ErrorHandler.logInfo('Prodify extension is now active!');

    // Initialize services
    const settingsManager = new SettingsManager(context);
    
    // Initialize Spotify auth
    spotifyAuth = new SpotifyAuth(context);

    // Initialize activity tracker (always create, but only start if enabled)
    activityTracker = new ActivityTracker(context);
    
    // Initialize flow analyzer
    flowAnalyzer = new FlowAnalyzer(context, activityTracker);

    // Initialize recommendation engine
    recommendationEngine = new RecommendationEngine(
        context,
        flowAnalyzer,
        spotifyAuth
    );

    // Start tracking only if enabled
    if (settingsManager.isTrackingEnabled()) {
        activityTracker.start();
        flowAnalyzer.start();
    } else {
        vscode.window.showInformationMessage('Prodify: Activity tracking is disabled. Enable it in settings.');
    }

    // Initialize sidebar provider (always register) - MUST be registered synchronously
    sidebarProvider = new SidebarProvider(context, recommendationEngine, flowAnalyzer, spotifyAuth, activityTracker);
    ErrorHandler.logInfo(`Registering webview view provider with viewType: ${SidebarProvider.viewType}`);
    const providerRegistration = vscode.window.registerWebviewViewProvider(
        SidebarProvider.viewType,
        sidebarProvider,
        {
            webviewOptions: {
                retainContextWhenHidden: true
            }
        }
    );
    context.subscriptions.push(providerRegistration);
    ErrorHandler.logInfo('Webview view provider registered successfully');

    // Create status bar item
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = 'prodify.openSidebar';
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);

    // Update status bar on flow state changes
    flowAnalyzer.onFlowStateChange((event) => {
        if (statusBarItem) {
            const icons: Record<string, string> = {
                'DEEP_FOCUS': '$(zap)',
                'ACTIVE': '$(pencil)',
                'IDLE': '$(clock)',
                'TRANSITIONING': '$(sync~spin)'
            };
            statusBarItem.text = `${icons[event.state] || '$(music)'} ${event.state}`;
            statusBarItem.tooltip = `Prodify: Current flow state is ${event.state}`;
        }
    });

    // Register commands
    const openSidebarCommand = vscode.commands.registerCommand('prodify.openSidebar', () => {
        vscode.commands.executeCommand('workbench.view.extension.prodify');
    });

    const authenticateCommand = vscode.commands.registerCommand('prodify.authenticateSpotify', async () => {
        if (spotifyAuth) {
            try {
                await spotifyAuth.authenticate();
                vscode.window.showInformationMessage('Prodify: Successfully authenticated with Spotify!');
            } catch (error) {
                const msg = (error as Error)?.message ?? String(error);
                if (msg.includes('Client ID not configured')) {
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
                    vscode.window.showErrorMessage(`Prodify: Authentication failed — ${msg}`);
                }
            }
        }
    });

    const refreshCommand = vscode.commands.registerCommand('prodify.refreshPlaylists', async () => {
        if (recommendationEngine) {
            await recommendationEngine.refreshRecommendations();
            sidebarProvider?.refresh();
        }
    });

    const settingsCommand = vscode.commands.registerCommand('prodify.openSettings', () => {
        vscode.commands.executeCommand('workbench.action.openSettings', '@ext:prodify');
    });

    context.subscriptions.push(
        openSidebarCommand,
        authenticateCommand,
        refreshCommand,
        settingsCommand
    );
}

export function deactivate() {
    if (activityTracker) {
        activityTracker.stop();
    }
    if (flowAnalyzer) {
        flowAnalyzer.stop();
    }
    if (statusBarItem) {
        statusBarItem.dispose();
    }
}

