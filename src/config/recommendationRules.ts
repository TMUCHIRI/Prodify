import { FlowState } from '../types/FlowState';

export interface RecommendationConfig {
    targetEnergy: number;
    targetValence: number;
    targetTempo?: number;
    seedGenres?: string[];
    description: string;
}

export const FLOW_STATE_RECOMMENDATIONS: Record<FlowState, RecommendationConfig> = {
    [FlowState.DEEP_FOCUS]: {
        targetEnergy: 0.3,
        targetValence: 0.3,
        targetTempo: 80,
        seedGenres: ['ambient', 'chill', 'focus', 'instrumental'],
        description: 'Low-energy, ambient music for deep focus'
    },
    [FlowState.ACTIVE]: {
        targetEnergy: 0.6,
        targetValence: 0.7,
        targetTempo: 120,
        seedGenres: ['indie', 'pop', 'electronic'],
        description: 'Upbeat, moderate tempo music for active coding'
    },
    [FlowState.IDLE]: {
        targetEnergy: 0.8,
        targetValence: 0.8,
        targetTempo: 140,
        seedGenres: ['rock', 'pop', 'dance'],
        description: 'Energetic, motivational music to boost energy'
    },
    [FlowState.TRANSITIONING]: {
        targetEnergy: 0.5,
        targetValence: 0.5,
        targetTempo: 100,
        seedGenres: ['indie', 'alternative'],
        description: 'Balanced music for transitioning between tasks'
    }
};

export function getRecommendationConfig(flowState: FlowState): RecommendationConfig {
    return FLOW_STATE_RECOMMENDATIONS[flowState] || FLOW_STATE_RECOMMENDATIONS[FlowState.ACTIVE];
}


