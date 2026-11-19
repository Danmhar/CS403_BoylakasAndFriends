import * as api from './api.js';
import { drawChart } from './chart.js';
import * as view from './view.js';
import {
  LATEST_REFRESH_MS, HISTORY_REFRESH_MS, CHART_POINTS, EVENT_ROWS,
  TARGET_STEP_C, TARGET_MIN_C, TARGET_MAX_C
} from './config.js';

let currentTarget = null;

async function refreshStatus() {
  try {
    const status = await api.getLatest();
    currentTarget = status.target;
    view.renderStatus(status);
  } catch (err) {
    view.renderBackendDown();
  }
}

async function refreshChart() {
  try {
    drawChart(view.elements.chart, await api.getReadings(CHART_POINTS));
  } catch (err) { /* keep the previous chart */ }
}

async function refreshEvents() {
  try {
    view.renderEvents(await api.getEvents(EVENT_ROWS));
  } catch (err) { /* keep the previous table */ }
}

function askForPin() {
  return sessionStorage.getItem('pin') || window.prompt('Enter the dashboard PIN');
}

async function changeTarget(step) {
  if (currentTarget === null) return;
  const pin = askForPin();
  if (!pin) return;

  const next = Math.min(TARGET_MAX_C, Math.max(TARGET_MIN_C, currentTarget + step));
  try {
    await api.putTarget(next, pin);
    sessionStorage.setItem('pin', pin);
    await Promise.all([refreshStatus(), refreshEvents()]);
  } catch (err) {
    sessionStorage.removeItem('pin');
    window.alert(`Could not update the target: ${err.message}`);
  }
}

function start() {
  view.elements.btnMinus.addEventListener('click', () => changeTarget(-TARGET_STEP_C));
  view.elements.btnPlus.addEventListener('click', () => changeTarget(TARGET_STEP_C));
  window.addEventListener('resize', refreshChart);

  refreshStatus();
  refreshChart();
  refreshEvents();
  setInterval(refreshStatus, LATEST_REFRESH_MS);
  setInterval(() => { refreshChart(); refreshEvents(); }, HISTORY_REFRESH_MS);
}

start();
