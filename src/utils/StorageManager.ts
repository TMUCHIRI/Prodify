import * as vscode from 'vscode';
import { FlowMetrics } from '../types/FlowMetrics';

export class StorageManager {
    private workspaceState: vscode.Memento;
    private globalState: vscode.Memento;

    constructor(context: vscode.ExtensionContext) {
        this.workspaceState = context.workspaceState;
        this.globalState = context.globalState;
    }

    // Store metrics (workspace-specific)
    async saveMetrics(metrics: FlowMetrics): Promise<void> {
        await this.workspaceState.update('flowMetrics', metrics);
    }

    async getMetrics(): Promise<FlowMetrics | undefined> {
        return this.workspaceState.get<FlowMetrics>('flowMetrics');
    }

    // Store session data (workspace-specific)
    async saveSessionData(key: string, data: unknown): Promise<void> {
        await this.workspaceState.update(key, data);
    }

    async getSessionData<T>(key: string): Promise<T | undefined> {
        return this.workspaceState.get<T>(key);
    }

    // Store global settings
    async saveGlobalSetting(key: string, value: unknown): Promise<void> {
        await this.globalState.update(key, value);
    }

    async getGlobalSetting<T>(key: string): Promise<T | undefined> {
        return this.globalState.get<T>(key);
    }

    // Clear all workspace data
    async clearWorkspaceData(): Promise<void> {
        const keys = this.workspaceState.keys();
        for (const key of keys) {
            await this.workspaceState.update(key, undefined);
        }
    }

    // Clear all global data
    async clearGlobalData(): Promise<void> {
        const keys = this.globalState.keys();
        for (const key of keys) {
            await this.globalState.update(key, undefined);
        }
    }
}


