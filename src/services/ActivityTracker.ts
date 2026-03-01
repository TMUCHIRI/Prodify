import * as vscode from 'vscode';
import { ActivityEvent, FlowMetrics } from '../types/FlowMetrics';
import { IdleDetector } from './IdleDetector';
import { StorageManager } from '../utils/StorageManager';
import { SettingsManager } from './SettingsManager';

export class ActivityTracker {
    private context: vscode.ExtensionContext;
    private storageManager: StorageManager;
    private settingsManager: SettingsManager;
    private idleDetector: IdleDetector;
    
    private keystrokes: number = 0;
    private filesChanged: Set<string> = new Set();
    private sessionStartTime: number = Date.now();
    private lastActivityTime: number = Date.now();
    private activityEvents: ActivityEvent[] = [];
    private activityBursts: number = 0;
    
    private disposables: vscode.Disposable[] = [];
    private updateInterval: NodeJS.Timeout | undefined;
    private isTracking: boolean = false;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
        this.storageManager = new StorageManager(context);
        this.settingsManager = new SettingsManager(context);
        
        const idleTimeout = this.settingsManager.getIdleTimeout();
        this.idleDetector = new IdleDetector(idleTimeout);
    }

    start(): void {
        if (this.isTracking) {
            return;
        }

        if (!this.settingsManager.isTrackingEnabled()) {
            return;
        }

        this.isTracking = true;
        this.sessionStartTime = Date.now();
        this.lastActivityTime = Date.now();

        // Subscribe to text document changes
        const textDocumentChangeDisposable = vscode.workspace.onDidChangeTextDocument(
            (event) => {
                if (!this.settingsManager.isTrackingEnabled()) {
                    return;
                }
                this.handleTextChange(event);
            }
        );

        // Subscribe to active editor changes
        const activeEditorChangeDisposable = vscode.window.onDidChangeActiveTextEditor(
            (editor) => {
                if (!this.settingsManager.isTrackingEnabled()) {
                    return;
                }
                if (editor) {
                    this.handleEditorChange(editor);
                }
            }
        );

        this.disposables.push(textDocumentChangeDisposable, activeEditorChangeDisposable);

        // Update metrics periodically
        this.updateInterval = setInterval(() => {
            this.updateMetrics();
        }, 60000); // Every minute

        // Initialize idle detector
        this.idleDetector.setOnIdleCallback(() => {
            // Idle state detected
        });

        this.idleDetector.setOnActiveCallback(() => {
            // Active state detected
        });
    }

    stop(): void {
        this.isTracking = false;
        
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
        }

        this.disposables.forEach(d => d.dispose());
        this.disposables = [];
        
        this.idleDetector.dispose();
    }

    private handleTextChange(event: vscode.TextDocumentChangeEvent): void {
        const document = event.document;
        if (document.uri.scheme !== 'file') {
            return;
        }

        const changeCount = event.contentChanges.length;
        if (changeCount === 0) {
            return;
        }

        // Count keystrokes (approximate)
        let keystrokesInChange = 0;
        for (const change of event.contentChanges) {
            const removedLength = change.rangeLength;
            const addedLength = change.text.length;
            keystrokesInChange += Math.max(removedLength, addedLength);
        }

        this.keystrokes += keystrokesInChange;
        this.lastActivityTime = Date.now();

        const activityEvent: ActivityEvent = {
            type: 'keystroke',
            timestamp: Date.now(),
            file: document.fileName
        };

        this.activityEvents.push(activityEvent);
        this.idleDetector.recordActivity(activityEvent);

        // Track file changes
        if (!this.filesChanged.has(document.fileName)) {
            this.filesChanged.add(document.fileName);
            this.activityBursts++;
        }

        // Keep only last hour of events
        const oneHourAgo = Date.now() - 3600000;
        this.activityEvents = this.activityEvents.filter(e => e.timestamp > oneHourAgo);
    }

    private handleEditorChange(editor: vscode.TextEditor): void {
        const document = editor.document;
        if (document.uri.scheme !== 'file') {
            return;
        }

        const activityEvent: ActivityEvent = {
            type: 'editor_change',
            timestamp: Date.now(),
            file: document.fileName
        };

        this.activityEvents.push(activityEvent);
        this.lastActivityTime = Date.now();
    }

    private updateMetrics(): void {
        const metrics = this.getMetrics();
        this.storageManager.saveMetrics(metrics);
    }

    getMetrics(): FlowMetrics {
        const now = Date.now();
        const sessionDuration = now - this.sessionStartTime;
        const idleTime = this.idleDetector.isIdle() ? this.idleDetector.getIdleTime() : 0;
        const activeTime = sessionDuration - idleTime;

        // Calculate keystrokes per minute
        const minutes = Math.max(1, sessionDuration / 60000);
        const keystrokesPerMinute = this.keystrokes / minutes;

        return {
            keystrokes: this.keystrokes,
            keystrokesPerMinute,
            activeTime,
            idleTime,
            sessionDuration,
            filesChanged: this.filesChanged.size,
            lastActivityTime: this.lastActivityTime,
            activityBursts: this.activityBursts
        };
    }

    getRecentActivity(_windowMinutes: number = 5): ActivityEvent[] {
        const cutoff = Date.now() - (_windowMinutes * 60000);
        return this.activityEvents.filter(e => e.timestamp > cutoff);
    }

    reset(): void {
        this.keystrokes = 0;
        this.filesChanged.clear();
        this.sessionStartTime = Date.now();
        this.lastActivityTime = Date.now();
        this.activityEvents = [];
        this.activityBursts = 0;
        this.idleDetector.reset();
    }
}


