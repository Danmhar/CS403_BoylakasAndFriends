import { DEVICE_ID } from './config.js';

/** Thin wrapper around fetch: returns parsed JSON or throws an Error with the server message. */
async function request(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || String(response.status));
  }
  return response.json();
}

const device = `deviceId=${encodeURIComponent(DEVICE_ID)}`;

export const getLatest = () => request(`/api/latest?${device}`);
export const getReadings = (limit) => request(`/api/readings?${device}&limit=${limit}`);
export const getEvents = (limit) => request(`/api/events?${device}&limit=${limit}`);

export const putTarget = (target, pin) =>
  request('/api/target', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-dashboard-pin': pin },
    body: JSON.stringify({ deviceId: DEVICE_ID, target })
  });
