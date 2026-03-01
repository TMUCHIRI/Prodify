import * as vscode from 'vscode';
import { ActivityTracker } from '../services/ActivityTracker';
import { ExtensionContext, workspace, window } from '../__tests__/mocks/vscode';

const mockDisposable = { dispose: jest.fn() };

describe('ActivityTracker', () => {
    let mockContext: vscode.ExtensionContext;
    let activityTracker: ActivityTracker;

    // Callbacks captured when ActivityTracker.start() registers VS Code listeners
    let onTextChangeCb: ((e: vscode.TextDocumentChangeEvent) => void) | undefined;
    let onEditorChangeCb: ((e: vscode.TextEditor | undefined) => void) | undefined;

    beforeEach(() => {
        jest.clearAllMocks();

        (workspace.onDidChangeTextDocument as jest.Mock).mockImplementation(
            (cb: (e: vscode.TextDocumentChangeEvent) => void) => {
                onTextChangeCb = cb;
                return mockDisposable;
            }
        );

        (window.onDidChangeActiveTextEditor as jest.Mock).mockImplementation(
            (cb: (e: vscode.TextEditor | undefined) => void) => {
                onEditorChangeCb = cb;
                return mockDisposable;
            }
        );

        mockContext = new ExtensionContext();
        activityTracker = new ActivityTracker(mockContext);
    });

    afterEach(() => {
        activityTracker.stop();
    });

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    function makeTextEvent(
        fileName: string,
        addedText: string,
        removedLength = 0
    ): vscode.TextDocumentChangeEvent {
        return {
            document: {
                uri: { scheme: 'file', toString: () => `file://${fileName}` },
                fileName
            },
            contentChanges: [
                { text: addedText, rangeLength: removedLength, range: {} as vscode.Range }
            ],
            reason: undefined
        } as unknown as vscode.TextDocumentChangeEvent;
    }

    function makeEditorEvent(fileName: string): vscode.TextEditor {
        return {
            document: {
                uri: { scheme: 'file', toString: () => `file://${fileName}` },
                fileName
            }
        } as unknown as vscode.TextEditor;
    }

    // -----------------------------------------------------------------------
    // Initialisation
    // -----------------------------------------------------------------------

    test('should initialize with zero metrics', () => {
        const metrics = activityTracker.getMetrics();
        expect(metrics.keystrokes).toBe(0);
        expect(metrics.filesChanged).toBe(0);
        expect(metrics.activityBursts).toBe(0);
    });

    // -----------------------------------------------------------------------
    // Keystroke counting
    // -----------------------------------------------------------------------

    test('should count added characters as keystrokes', () => {
        activityTracker.start();

        onTextChangeCb!(makeTextEvent('/file.ts', 'hello'));
        expect(activityTracker.getMetrics().keystrokes).toBe(5);
    });

    test('should count deletions using rangeLength when larger than added text', () => {
        activityTracker.start();

        // Delete 10 chars and type 3 — max(10, 3) = 10
        onTextChangeCb!(makeTextEvent('/file.ts', 'abc', 10));
        expect(activityTracker.getMetrics().keystrokes).toBe(10);
    });

    test('should accumulate keystrokes across multiple events', () => {
        activityTracker.start();

        onTextChangeCb!(makeTextEvent('/file.ts', 'hi'));      // 2
        onTextChangeCb!(makeTextEvent('/file.ts', 'world'));   // 5
        expect(activityTracker.getMetrics().keystrokes).toBe(7);
    });

    test('should ignore change events for non-file URI schemes', () => {
        activityTracker.start();

        const nonFileEvent = {
            document: {
                uri: { scheme: 'output' },
                fileName: 'output'
            },
            contentChanges: [{ text: 'abc', rangeLength: 0, range: {} }],
            reason: undefined
        } as unknown as vscode.TextDocumentChangeEvent;

        onTextChangeCb!(nonFileEvent);
        expect(activityTracker.getMetrics().keystrokes).toBe(0);
    });

    test('should ignore events with no content changes', () => {
        activityTracker.start();

        const emptyEvent = {
            document: { uri: { scheme: 'file' }, fileName: '/file.ts' },
            contentChanges: [],
            reason: undefined
        } as unknown as vscode.TextDocumentChangeEvent;

        onTextChangeCb!(emptyEvent);
        expect(activityTracker.getMetrics().keystrokes).toBe(0);
    });

    // -----------------------------------------------------------------------
    // File tracking
    // -----------------------------------------------------------------------

    test('should count unique files changed', () => {
        activityTracker.start();

        onTextChangeCb!(makeTextEvent('/a.ts', 'x'));
        onTextChangeCb!(makeTextEvent('/b.ts', 'y'));
        onTextChangeCb!(makeTextEvent('/a.ts', 'z')); // duplicate should not increase count

        expect(activityTracker.getMetrics().filesChanged).toBe(2);
    });

    test('should increment activityBursts once per unique file', () => {
        activityTracker.start();

        onTextChangeCb!(makeTextEvent('/x.ts', 'a'));
        onTextChangeCb!(makeTextEvent('/x.ts', 'b')); // same file – no extra burst
        onTextChangeCb!(makeTextEvent('/y.ts', 'c'));

        expect(activityTracker.getMetrics().activityBursts).toBe(2);
    });

    // -----------------------------------------------------------------------
    // Recent activity
    // -----------------------------------------------------------------------

    test('getRecentActivity should return events within the window', () => {
        activityTracker.start();
        onTextChangeCb!(makeTextEvent('/file.ts', 'hi'));
        onEditorChangeCb!(makeEditorEvent('/file.ts'));

        const recent = activityTracker.getRecentActivity(5);
        expect(recent.length).toBeGreaterThanOrEqual(1);
    });

    test('getRecentActivity should return empty after reset', () => {
        activityTracker.start();
        onTextChangeCb!(makeTextEvent('/file.ts', 'typing'));
        activityTracker.reset();

        expect(activityTracker.getRecentActivity(60)).toHaveLength(0);
    });

    // -----------------------------------------------------------------------
    // Reset
    // -----------------------------------------------------------------------

    test('reset should clear all counters', () => {
        activityTracker.start();
        onTextChangeCb!(makeTextEvent('/file.ts', 'hello world'));

        activityTracker.reset();
        const metrics = activityTracker.getMetrics();

        expect(metrics.keystrokes).toBe(0);
        expect(metrics.filesChanged).toBe(0);
        expect(metrics.activityBursts).toBe(0);
    });

    // -----------------------------------------------------------------------
    // Start idempotency
    // -----------------------------------------------------------------------

    test('calling start twice should only register listeners once', () => {
        activityTracker.start();
        activityTracker.start(); // second call is a no-op

        expect(workspace.onDidChangeTextDocument).toHaveBeenCalledTimes(1);
    });
});
