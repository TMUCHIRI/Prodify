import * as React from 'react';

interface SettingsProps {
    onBack: () => void;
    onExport: () => void;
    onClear: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ onBack, onExport, onClear }) => {
    return (
        <div style={{ padding: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ margin: 0 }}>Settings</h2>
                <button onClick={onBack} style={{ padding: '5px 10px' }}>
                    Back
                </button>
            </div>

            <div style={{ marginBottom: '20px' }}>
                <h3 style={{ marginBottom: '10px' }}>Privacy</h3>
                <p style={{ fontSize: '12px', color: 'var(--vscode-descriptionForeground)' }}>
                    Control your data and privacy settings. You can enable/disable tracking in VS Code settings.
                </p>
            </div>

            <div style={{ marginBottom: '20px' }}>
                <h3 style={{ marginBottom: '10px' }}>Data Management</h3>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={onExport} style={{ padding: '8px 16px' }}>
                        Export Data
                    </button>
                    <button onClick={onClear} style={{ padding: '8px 16px', backgroundColor: 'var(--vscode-button-secondaryBackground)', color: 'var(--vscode-button-secondaryForeground)' }}>
                        Clear Data
                    </button>
                </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
                <h3 style={{ marginBottom: '10px' }}>Configuration</h3>
                <p style={{ fontSize: '12px', color: 'var(--vscode-descriptionForeground)' }}>
                    To configure Prodify settings, open VS Code Settings and search for "Prodify".
                </p>
                <button
                    onClick={() => {
                        // This will be handled by the extension
                        (window as any).vscode.postMessage({ command: 'openSettings' });
                    }}
                    style={{ marginTop: '10px', padding: '8px 16px' }}
                >
                    Open VS Code Settings
                </button>
            </div>
        </div>
    );
};




