import * as vscode from 'vscode';
import { FlowState, FlowStateChangeEvent } from '../types/FlowState';
import { FlowMetrics } from '../types/FlowMetrics';
import { ActivityTracker } from './ActivityTracker';
import { SettingsManager } from './SettingsManager';
import { EventEmitter } from 'vscode';

export class FlowAnalyzer {
    private context: vscode.ExtensionContext;
    private activityTracker: ActivityTracker;
    private settingsManager: SettingsManager;
    private currentState: FlowState = FlowState.IDLE;
    private analysisInterval: NodeJS.Timeout | undefined;
    private readonly onFlowStateChangeEmitter = new EventEmitter<FlowStateChangeEvent>();

    public readonly onFlowStateChange = this.onFlowStateChangeEmitter.event;

    constructor(context: vscode.ExtensionContext, activityTracker: ActivityTracker) {
        this.context = context;
        this.activityTracker = activityTracker;
        this.settingsManager = new SettingsManager(context);
    }

    start(): void {
        // Analyze flow state every 30 seconds
        this.analysisInterval = setInterval(() => {
            this.analyzeFlowState();
        }, 30000);

        // Initial analysis
        this.analyzeFlowState();
    }

    stop(): void {
        if (this.analysisInterval) {
            clearInterval(this.analysisInterval);
        }
    }

    private analyzeFlowState(): void {
        const metrics = this.activityTracker.getMetrics();
        const newState = this.classifyFlowState(metrics);
        
        if (newState !== this.currentState) {
            const previousState = this.currentState;
            this.currentState = newState;

            const event: FlowStateChangeEvent = {
                state: newState,
                previousState,
                timestamp: Date.now(),
                metrics
            };

            this.onFlowStateChangeEmitter.fire(event);
        }
    }

    private classifyFlowState(metrics: FlowMetrics): FlowState {
        const deepFocusThreshold = this.settingsManager.getDeepFocusKeystrokesPerMin();
        const activeThreshold = this.settingsManager.getActiveKeystrokesPerMin();
        const idleTimeout = this.settingsManager.getIdleTimeout();

        // Check if idle
        const timeSinceLastActivity = Date.now() - metrics.lastActivityTime;
        if (timeSinceLastActivity >= idleTimeout * 1000) {
            return FlowState.IDLE;
        }

        // Check for deep focus
        if (metrics.keystrokesPerMinute >= deepFocusThreshold) {
            // Additional check: sustained activity with minimal idle time
            const idleRatio = metrics.idleTime / metrics.sessionDuration;
            if (idleRatio < 0.1 && metrics.activityBursts > 0) {
                return FlowState.DEEP_FOCUS;
            }
        }

        // Check for active state
        if (metrics.keystrokesPerMinute >= activeThreshold) {
            return FlowState.ACTIVE;
        }

        // Transitioning state (low activity but not idle)
        if (metrics.keystrokesPerMinute > 0 && metrics.keystrokesPerMinute < activeThreshold) {
            return FlowState.TRANSITIONING;
        }

        return FlowState.IDLE;
    }

    getCurrentState(): FlowState {
        return this.currentState;
    }

    getCurrentMetrics(): FlowMetrics {
        return this.activityTracker.getMetrics();
    }
}




