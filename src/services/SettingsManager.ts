import * as vscode from 'vscode';

export class SettingsManager {
    private context: vscode.ExtensionContext;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    isTrackingEnabled(): boolean {
        return vscode.workspace.getConfiguration('prodify').get<boolean>('enabled', true);
    }

    getIdleTimeout(): number {
        return vscode.workspace.getConfiguration('prodify').get<number>('idleTimeout', 300);
    }

    getDeepFocusKeystrokesPerMin(): number {
        return vscode.workspace.getConfiguration('prodify').get<number>('deepFocusKeystrokesPerMin', 60);
    }

    getActiveKeystrokesPerMin(): number {
        return vscode.workspace.getConfiguration('prodify').get<number>('activeKeystrokesPerMin', 20);
    }

    getSpotifyClientId(): string {
        return vscode.workspace.getConfiguration('prodify').get<string>('spotifyClientId', '');
    }

    getSpotifyRedirectUri(): string {
        return vscode.workspace.getConfiguration('prodify').get<string>('spotifyRedirectUri', 'http://127.0.0.1:8888/callback');
    }

    async updateSetting(key: string, value: unknown): Promise<void> {
        const config = vscode.workspace.getConfiguration('prodify');
        await config.update(key, value, vscode.ConfigurationTarget.Global);
    }

    onDidChangeConfiguration(callback: () => void): vscode.Disposable {
        return vscode.workspace.onDidChangeConfiguration((e) => {
            if (e.affectsConfiguration('prodify')) {
                callback();
            }
        });
    }
}


