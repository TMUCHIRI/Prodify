import { ActivityEvent } from '../types/FlowMetrics';

export class IdleDetector {
    private idleTimeout: number; // in milliseconds
    private lastActivityTime: number;
    private idleTimer: NodeJS.Timeout | undefined;
    private onIdleCallback: (() => void) | undefined;
    private onActiveCallback: (() => void) | undefined;

    constructor(idleTimeoutSeconds: number = 300) {
        this.idleTimeout = idleTimeoutSeconds * 1000;
        this.lastActivityTime = Date.now();
    }

    setOnIdleCallback(callback: () => void): void {
        this.onIdleCallback = callback;
    }

    setOnActiveCallback(callback: () => void): void {
        this.onActiveCallback = callback;
    }

    recordActivity(event: ActivityEvent): void {
        const wasIdle = this.isIdle();
        this.lastActivityTime = event.timestamp;

        // Clear existing timer
        if (this.idleTimer) {
            clearTimeout(this.idleTimer);
        }

        // If was idle and now active, trigger active callback
        if (wasIdle && this.onActiveCallback) {
            this.onActiveCallback();
        }

        // Set new idle timer
        this.idleTimer = setTimeout(() => {
            if (this.onIdleCallback) {
                this.onIdleCallback();
            }
        }, this.idleTimeout);
    }

    isIdle(): boolean {
        const timeSinceLastActivity = Date.now() - this.lastActivityTime;
        return timeSinceLastActivity >= this.idleTimeout;
    }

    getIdleTime(): number {
        if (!this.isIdle()) {
            return 0;
        }
        return Date.now() - this.lastActivityTime;
    }

    getTimeSinceLastActivity(): number {
        return Date.now() - this.lastActivityTime;
    }

    updateIdleTimeout(seconds: number): void {
        this.idleTimeout = seconds * 1000;
    }

    reset(): void {
        this.lastActivityTime = Date.now();
        if (this.idleTimer) {
            clearTimeout(this.idleTimer);
        }
    }

    dispose(): void {
        if (this.idleTimer) {
            clearTimeout(this.idleTimer);
        }
    }
}




