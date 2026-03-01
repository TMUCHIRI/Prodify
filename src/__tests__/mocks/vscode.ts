// Mock VS Code API for testing
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const workspace = {
    getConfiguration: jest.fn(() => ({
        get: jest.fn((key: string, defaultValue?: unknown) => defaultValue),
        update: jest.fn()
    })),
    onDidChangeTextDocument: jest.fn(),
    onDidChangeConfiguration: jest.fn(),
    fs: {
        writeFile: jest.fn()
    }
};

export const window = {
    createStatusBarItem: jest.fn(() => ({
        show: jest.fn(),
        dispose: jest.fn()
    })),
    showInformationMessage: jest.fn(),
    showErrorMessage: jest.fn(),
    showWarningMessage: jest.fn(),
    showSaveDialog: jest.fn(),
    createOutputChannel: jest.fn(() => ({
        appendLine: jest.fn(),
        show: jest.fn(),
        dispose: jest.fn()
    })),
    onDidChangeActiveTextEditor: jest.fn()
};

export const commands = {
    registerCommand: jest.fn(),
    executeCommand: jest.fn()
};

export const env = {
    openExternal: jest.fn()
};

export const Uri = {
    parse: jest.fn((uri: string) => ({ toString: () => uri })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    joinPath: jest.fn((...parts: any[]) => ({ toString: () => parts.join('/') })),
    file: jest.fn((path: string) => ({ toString: () => path }))
};

export const ExtensionContext = jest.fn().mockImplementation(() => ({
    workspaceState: {
        get: jest.fn(),
        update: jest.fn(),
        keys: jest.fn(() => [])
    },
    globalState: {
        get: jest.fn(),
        update: jest.fn(),
        keys: jest.fn(() => [])
    },
    secrets: {
        get: jest.fn(),
        store: jest.fn(),
        delete: jest.fn()
    },
    subscriptions: []
}));

export const StatusBarAlignment = {
    Right: 1,
    Left: 2
};

export const ConfigurationTarget = {
    Global: 1,
    Workspace: 2
};

export const CancellationToken = {
    isCancellationRequested: false
};

export const WebviewViewResolveContext = {};

/**
 * Minimal EventEmitter mock that matches the VS Code EventEmitter<T> API:
 *   new EventEmitter<T>()  →  { event, fire(data), dispose() }
 * where `event` is a subscription function (listener) => Disposable.
 */
export class EventEmitter<T> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private listeners: Array<(data: T) => any> = [];

    readonly event = (listener: (data: T) => unknown): { dispose: () => void } => {
        this.listeners.push(listener);
        return {
            dispose: () => {
                this.listeners = this.listeners.filter(l => l !== listener);
            }
        };
    };

    fire(data: T): void {
        this.listeners.forEach(l => l(data));
    }

    dispose(): void {
        this.listeners = [];
    }
}

export default {
    workspace,
    window,
    commands,
    env,
    Uri,
    ExtensionContext,
    StatusBarAlignment,
    ConfigurationTarget,
    CancellationToken,
    WebviewViewResolveContext,
    EventEmitter
};
