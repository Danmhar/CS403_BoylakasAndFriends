import * as api from './api.js';
import { drawChart } from './chart.js';
import { connectRealtime } from './realtime.js';
import * as state from './state.js';
import * as view from './view.js';
import {
  DEVICE_ID, LATEST_REFRESH_MS, HISTORY_REFRESH_MS, RECONCILE_MS, CHART_POINTS, EVENT_ROWS,
  TARGET_STEP_C, TARGET_MIN_C, TARGET_MAX_C
} from './config.js';

let status = state.emptyStatus(DEVICE_ID);
let readings = [];
let events = [];
let live = false;

// ---------- REST: first load, fallback polling and reconciliation ----------
async function refreshStatus() {
  try {
    status = await api.getLatest();
    view.renderStatus(status);
  } catch (err) {
    view.renderBackendDown();
  }
}

async function refreshChart() {
  try {
    readings = await api.getReadings(CHART_POINTS);
    drawChart(view.elements.chart, readings);
  } catch (err) { /* keep the previous chart */ }
}

async function refreshEvents() {
  try {
    events = await api.getEvents(EVENT_ROWS);
    view.renderEvents(events);
  } catch (err) { /* keep the previous table */ }
}

const refreshAll = () => Promise.all([refreshStatus(), refreshChart(), refreshEvents()]);

// ---------- WebSocket: live pushes from the backend ----------
function onMessage(message) {
  if (!state.isForDevice(message, DEVICE_ID)) return;
  const { type, data } = message;

  if (type === 'reading') {
    status = state.applyReading(status, data);
    view.renderStatus(status);
    readings = state.appendLimited(readings, {
      temp: data.temp, hum: data.hum, fan: data.fan, target: data.target, createdAt: data.createdAt
    }, CHART_POINTS);
    drawChart(view.elements.chart, readings);
  } else if (type === 'event') {
    events = state.prependLimited(events, {
      type: data.type, temp: data.temp, hum: data.hum, target: data.target, createdAt: data.createdAt
    }, EVENT_ROWS);
    view.renderEvents(events);
  } else if (type === 'status') {
    status = state.applyStatus(status, data);
    view.renderStatus(status);
  } else if (type === 'target') {
    status = state.applyTarget(status, data);
    view.renderStatus(status);
  }
}

function setLive(isLive) {
  live = isLive;
  view.renderLive(isLive);
}

// ---------- changing the target (REST, protected by the PIN) ----------
function askForPin() {
  return sessionStorage.getItem('pin') || window.prompt('Enter the dashboard PIN');
}

async function changeTarget(step) {
  if (status.target === null) return;
  const pin = askForPin();
  if (!pin) return;

  const next = Math.min(TARGET_MAX_C, Math.max(TARGET_MIN_C, status.target + step));
  try {
    await api.putTarget(next, pin);
    sessionStorage.setItem('pin', pin);
    if (!live) await Promise.all([refreshStatus(), refreshEvents()]);   // when live, the server pushes the change
  } catch (err) {
    sessionStorage.removeItem('pin');
    window.alert(`Could not update the target: ${err.message}`);
  }
}

function start() {
  view.elements.btnMinus.addEventListener('click', () => changeTarget(-TARGET_STEP_C));
  view.elements.btnPlus.addEventListener('click', () => changeTarget(TARGET_STEP_C));
  window.addEventListener('resize', () => drawChart(view.elements.chart, readings));

  view.renderLive(false);
  refreshAll();

  connectRealtime({
    onMessage,
    onOpen: () => { setLive(true); refreshAll(); },        // catch up on anything missed while disconnected
    onClose: () => setLive(false)
  });

  // Fallback polling while the WebSocket is down (same behaviour as before)
  setInterval(() => { if (!live) refreshStatus(); }, LATEST_REFRESH_MS);
  setInterval(() => { if (!live) { refreshChart(); refreshEvents(); } }, HISTORY_REFRESH_MS);
  // Slow safety net while live: also notices a device that went silent without a Last Will
  setInterval(() => { if (live) refreshAll(); }, RECONCILE_MS);
}

start();
