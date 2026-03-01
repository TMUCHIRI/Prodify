import * as vscode from 'vscode';
import { FlowAnalyzer } from '../services/FlowAnalyzer';
import { ActivityTracker } from '../services/ActivityTracker';
import { FlowState, FlowStateChangeEvent } from '../types/FlowState';
import { FlowMetrics } from '../types/FlowMetrics';
import { ExtensionContext } from '../__tests__/mocks/vscode';

// SettingsManager defaults (from workspace.getConfiguration mock that returns `defaultValue`)
//   deepFocusKeystrokesPerMin = 60
//   activeKeystrokesPerMin    = 20
//   idleTimeout               = 300 (seconds)

const BASE_METRICS: FlowMetrics = {
    keystrokes: 0,
    keystrokesPerMinute: 0,
    activeTime: 60000,
    idleTime: 0,
    sessionDuration: 60000,
    filesChanged: 0,
    lastActivityTime: Date.now(),
    activityBursts: 0
};

function metricsWithKpm(kpm: number, idleRatio = 0, bursts = 1): FlowMetrics {
    const now = Date.now();
    const sessionDuration = 60000;
    const idleTime = sessionDuration * idleRatio;
    return {
        ...BASE_METRICS,
        keystrokesPerMinute: kpm,
        keystrokes: Math.round(kpm),
        idleTime,
        activeTime: sessionDuration - idleTime,
        sessionDuration,
        lastActivityTime: now,
        activityBursts: bursts
    };
}

function idleMetrics(): FlowMetrics {
    // lastActivityTime far in the past so idle check triggers (300 s default)
    return {
        ...BASE_METRICS,
        lastActivityTime: Date.now() - 400_000
    };
}

describe('FlowAnalyzer', () => {
    let mockContext: vscode.ExtensionContext;
    let activityTracker: ActivityTracker;
    let flowAnalyzer: FlowAnalyzer;

    beforeEach(() => {
        jest.useFakeTimers();
        mockContext = new ExtensionContext();
        activityTracker = new ActivityTracker(mockContext);
        flowAnalyzer = new FlowAnalyzer(mockContext, activityTracker);
    });

    afterEach(() => {
        flowAnalyzer.stop();
        activityTracker.stop();
        jest.useRealTimers();
    });

    // -----------------------------------------------------------------------
    // Initial state
    // -----------------------------------------------------------------------

    test('should initialize with IDLE state', () => {
        expect(flowAnalyzer.getCurrentState()).toBe(FlowState.IDLE);
    });

    // -----------------------------------------------------------------------
    // State classification
    // -----------------------------------------------------------------------

    test('classifies as DEEP_FOCUS when KPM >= 60 and idle ratio < 10%', () => {
        jest.spyOn(activityTracker, 'getMetrics').mockReturnValue(
            metricsWithKpm(80, 0.05, 2)
        );
        // Trigger an analysis cycle
        (flowAnalyzer as any).analyzeFlowState();

        expect(flowAnalyzer.getCurrentState()).toBe(FlowState.DEEP_FOCUS);
    });

    test('classifies as ACTIVE when KPM >= 20 but below deep-focus threshold', () => {
        jest.spyOn(activityTracker, 'getMetrics').mockReturnValue(
            metricsWithKpm(40)
        );
        (flowAnalyzer as any).analyzeFlowState();

        expect(flowAnalyzer.getCurrentState()).toBe(FlowState.ACTIVE);
    });

    test('classifies as ACTIVE (not DEEP_FOCUS) when KPM >= 60 but idle ratio >= 10%', () => {
        jest.spyOn(activityTracker, 'getMetrics').mockReturnValue(
            metricsWithKpm(70, 0.15, 1) // idle ratio above threshold
        );
        (flowAnalyzer as any).analyzeFlowState();

        expect(flowAnalyzer.getCurrentState()).toBe(FlowState.ACTIVE);
    });

    test('classifies as TRANSITIONING when KPM is between 0 and active threshold', () => {
        jest.spyOn(activityTracker, 'getMetrics').mockReturnValue(
            metricsWithKpm(10)
        );
        (flowAnalyzer as any).analyzeFlowState();

        expect(flowAnalyzer.getCurrentState()).toBe(FlowState.TRANSITIONING);
    });

    test('classifies as IDLE when last activity was beyond idle timeout', () => {
        jest.spyOn(activityTracker, 'getMetrics').mockReturnValue(idleMetrics());
        (flowAnalyzer as any).analyzeFlowState();

        expect(flowAnalyzer.getCurrentState()).toBe(FlowState.IDLE);
    });

    test('classifies as IDLE when KPM is exactly 0 and not timed-out', () => {
        jest.spyOn(activityTracker, 'getMetrics').mockReturnValue(
            metricsWithKpm(0)
        );
        (flowAnalyzer as any).analyzeFlowState();

        expect(flowAnalyzer.getCurrentState()).toBe(FlowState.IDLE);
    });

    // -----------------------------------------------------------------------
    // State-change events
    // -----------------------------------------------------------------------

    test('should emit a FlowStateChangeEvent when state transitions', () => {
        const emittedEvents: FlowStateChangeEvent[] = [];
        flowAnalyzer.onFlowStateChange(e => emittedEvents.push(e));

        jest.spyOn(activityTracker, 'getMetrics').mockReturnValue(
            metricsWithKpm(25)
        );
        // Transition: IDLE → ACTIVE
        (flowAnalyzer as any).analyzeFlowState();

        expect(emittedEvents).toHaveLength(1);
        expect(emittedEvents[0].state).toBe(FlowState.ACTIVE);
        expect(emittedEvents[0].previousState).toBe(FlowState.IDLE);
        expect(emittedEvents[0].timestamp).toBeGreaterThan(0);
    });

    test('should not emit an event when state does not change', () => {
        const emittedEvents: FlowStateChangeEvent[] = [];
        flowAnalyzer.onFlowStateChange(e => emittedEvents.push(e));

        // Metrics that keep the state as IDLE (initial state)
        jest.spyOn(activityTracker, 'getMetrics').mockReturnValue(idleMetrics());
        (flowAnalyzer as any).analyzeFlowState();

        expect(emittedEvents).toHaveLength(0);
    });

    test('emits multiple events for each transition', () => {
        const states: FlowState[] = [];
        flowAnalyzer.onFlowStateChange(e => states.push(e.state));

        const getMetricsMock = jest.spyOn(activityTracker, 'getMetrics');

        // IDLE → ACTIVE
        getMetricsMock.mockReturnValue(metricsWithKpm(25));
        (flowAnalyzer as any).analyzeFlowState();

        // ACTIVE → DEEP_FOCUS
        getMetricsMock.mockReturnValue(metricsWithKpm(70, 0.05, 2));
        (flowAnalyzer as any).analyzeFlowState();

        expect(states).toEqual([FlowState.ACTIVE, FlowState.DEEP_FOCUS]);
    });

    // -----------------------------------------------------------------------
    // Analysis interval (via fake timers)
    // -----------------------------------------------------------------------

    test('should run analysis automatically every 30 seconds after start()', () => {
        const analyzeFlowStateSpy = jest.spyOn(
            flowAnalyzer as any,
            'analyzeFlowState'
        );

        flowAnalyzer.start();
        // Initial call on start
        expect(analyzeFlowStateSpy).toHaveBeenCalledTimes(1);

        jest.advanceTimersByTime(30000);
        expect(analyzeFlowStateSpy).toHaveBeenCalledTimes(2);

        jest.advanceTimersByTime(30000);
        expect(analyzeFlowStateSpy).toHaveBeenCalledTimes(3);
    });

    test('stop() cancels the analysis interval', () => {
        const analyzeFlowStateSpy = jest.spyOn(
            flowAnalyzer as any,
            'analyzeFlowState'
        );
        flowAnalyzer.start();
        flowAnalyzer.stop();

        jest.advanceTimersByTime(120000);
        // Only the initial call on start() — no more after stop
        expect(analyzeFlowStateSpy).toHaveBeenCalledTimes(1);
    });

    // -----------------------------------------------------------------------
    // getCurrentMetrics delegation
    // -----------------------------------------------------------------------

    test('getCurrentMetrics should delegate to ActivityTracker', () => {
        const expectedMetrics = metricsWithKpm(30);
        jest.spyOn(activityTracker, 'getMetrics').mockReturnValue(expectedMetrics);

        expect(flowAnalyzer.getCurrentMetrics()).toEqual(expectedMetrics);
    });
});
