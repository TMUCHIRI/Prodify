import * as React from 'react';
import { FlowState } from '../../types/FlowState';
import { FlowMetrics } from '../../types/FlowMetrics';

interface FlowIndicatorProps {
    flowState: FlowState;
    metrics: FlowMetrics | null;
}

export const FlowIndicator: React.FC<FlowIndicatorProps> = ({ flowState, metrics }) => {
    const getStateColor = (state: FlowState): string => {
        switch (state) {
            case FlowState.DEEP_FOCUS:
                return '#4CAF50'; // Green
            case FlowState.ACTIVE:
                return '#2196F3'; // Blue
            case FlowState.IDLE:
                return '#FF9800'; // Orange
            case FlowState.TRANSITIONING:
                return '#9E9E9E'; // Gray
            default:
                return '#757575';
        }
    };

    const getStateLabel = (state: FlowState): string => {
        switch (state) {
            case FlowState.DEEP_FOCUS:
                return 'Deep Focus';
            case FlowState.ACTIVE:
                return 'Active';
            case FlowState.IDLE:
                return 'Idle';
            case FlowState.TRANSITIONING:
                return 'Transitioning';
            default:
                return 'Unknown';
        }
    };

    const color = getStateColor(flowState);
    const label = getStateLabel(flowState);

    // Calculate focus percentage (based on active time vs total time)
    let focusPercentage = 0;
    if (metrics) {
        const totalTime = metrics.sessionDuration;
        if (totalTime > 0) {
            focusPercentage = (metrics.activeTime / totalTime) * 100;
        }
    }

    return (
        <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                <div
                    style={{
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        backgroundColor: color,
                        marginRight: '8px'
                    }}
                />
                <span style={{ fontWeight: 'bold', fontSize: '16px' }}>{label}</span>
            </div>

            {metrics && (
                <div style={{ fontSize: '12px', color: 'var(--vscode-descriptionForeground)' }}>
                    <div>Keystrokes: {metrics.keystrokes.toLocaleString()}</div>
                    <div>Keystrokes/min: {Math.round(metrics.keystrokesPerMinute)}</div>
                    <div>Files changed: {metrics.filesChanged}</div>
                    <div style={{ marginTop: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <span>Focus Level</span>
                            <span>{Math.round(focusPercentage)}%</span>
                        </div>
                        <div
                            style={{
                                width: '100%',
                                height: '8px',
                                backgroundColor: 'var(--vscode-progressBar-background)',
                                borderRadius: '4px',
                                overflow: 'hidden'
                            }}
                        >
                            <div
                                style={{
                                    width: `${focusPercentage}%`,
                                    height: '100%',
                                    backgroundColor: color,
                                    transition: 'width 0.3s ease'
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};




