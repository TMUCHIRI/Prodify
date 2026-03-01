import * as vscode from 'vscode';

export class ErrorHandler {
    private static outputChannel: vscode.OutputChannel | undefined;

    static initialize(context: vscode.ExtensionContext): void {
        this.outputChannel = vscode.window.createOutputChannel('Prodify');
        context.subscriptions.push(this.outputChannel);
    }

    static logError(error: Error | string, context?: string): void {
        const message = error instanceof Error ? error.message : error;
        const timestamp = new Date().toISOString();
        const logMessage = `[${timestamp}] ${context ? `[${context}] ` : ''}${message}`;
        
        if (this.outputChannel) {
            this.outputChannel.appendLine(logMessage);
            if (error instanceof Error && error.stack) {
                this.outputChannel.appendLine(error.stack);
            }
        }
        
        console.error(logMessage, error);
    }

    static logInfo(message: string, context?: string): void {
        const timestamp = new Date().toISOString();
        const logMessage = `[${timestamp}] ${context ? `[${context}] ` : ''}${message}`;
        
        if (this.outputChannel) {
            this.outputChannel.appendLine(logMessage);
        }
        
        console.log(logMessage);
    }

    static showError(message: string, error?: Error): void {
        this.logError(error || message);
        vscode.window.showErrorMessage(`Prodify: ${message}`);
    }

    static showWarning(message: string): void {
        this.logInfo(`WARNING: ${message}`);
        vscode.window.showWarningMessage(`Prodify: ${message}`);
    }

    static showInfo(message: string): void {
        this.logInfo(message);
        vscode.window.showInformationMessage(`Prodify: ${message}`);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    static async handleApiError(error: unknown, operation: string): Promise<void> {
        // Safely coerce so we can inspect Axios response fields without throwing
        // secondary errors when `error` is not a standard Error object.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const err = error as Record<string, any>;

        if (err?.response) {
            const status = err.response.status as number;
            // data may be a string (e.g. HTML error page) — guard before property access
            const data = err.response.data;
            const apiMessage = (data !== null && typeof data === 'object')
                ? (data?.error?.message as string | undefined)
                : undefined;
            const message = apiMessage || (err as Error).message || String(error);

            if (status === 401) {
                this.showError(`Authentication failed for ${operation}. Please re-authenticate.`);
            } else if (status === 429) {
                const retryAfter = err.response.headers?.['retry-after'] || 60;
                this.showWarning(`Rate limit exceeded for ${operation}. Retry after ${retryAfter} seconds.`);
            } else if (status >= 500) {
                this.showError(`Spotify API error (${status}) for ${operation}. Please try again later.`);
            } else {
                this.showError(`Failed to ${operation}: ${message}`);
            }
        } else if (err?.request) {
            this.showError(`Network error during ${operation}. Check your internet connection.`);
        } else {
            const message = (err as Error)?.message || String(error);
            this.showError(`Error during ${operation}: ${message}`);
        }
    }
}


