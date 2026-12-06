export const DEVICE_ID = 'esp32-01';

// While the WebSocket is down the dashboard polls the REST API like before.
export const LATEST_REFRESH_MS = 5000;
export const HISTORY_REFRESH_MS = 15000;
// While the WebSocket is up, this slow refresh only reconciles the data (and notices a silent device).
export const RECONCILE_MS = 30000;

export const CHART_POINTS = 120;
export const EVENT_ROWS = 30;

export const TARGET_STEP_C = 0.5;
export const TARGET_MIN_C = 10;
export const TARGET_MAX_C = 40;
