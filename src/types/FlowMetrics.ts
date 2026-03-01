export interface FlowMetrics {
    keystrokes: number;
    keystrokesPerMinute: number;
    activeTime: number; // in milliseconds
    idleTime: number; // in milliseconds
    sessionDuration: number; // in milliseconds
    filesChanged: number;
    lastActivityTime: number; // timestamp
    activityBursts: number; // number of activity periods
}

export interface ActivityEvent {
    type: 'keystroke' | 'file_change' | 'editor_change';
    timestamp: number;
    file?: string;
}




