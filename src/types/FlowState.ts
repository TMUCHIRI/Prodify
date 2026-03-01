import { FlowMetrics } from './FlowMetrics';

export enum FlowState {
    DEEP_FOCUS = 'DEEP_FOCUS',
    ACTIVE = 'ACTIVE',
    IDLE = 'IDLE',
    TRANSITIONING = 'TRANSITIONING'
}

export interface FlowStateChangeEvent {
    state: FlowState;
    previousState: FlowState;
    timestamp: number;
    metrics: FlowMetrics;
}

