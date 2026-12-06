/** All DOM updates live here, so the other modules never touch the page directly. */

const $ = (id) => document.getElementById(id);
const formatNumber = (v, unit) => (v === null || v === undefined ? '--' : `${Number(v).toFixed(1)} ${unit}`);

export const elements = {
  chart: $('chart'),
  btnMinus: $('btnMinus'),
  btnPlus: $('btnPlus')
};

export function renderStatus(status) {
  $('temp').textContent = formatNumber(status.temp, '°C');
  $('hum').textContent = status.hum === null ? '--' : `${Math.round(status.hum)} %`;

  const fan = $('fan');
  fan.textContent = status.fan ? 'ON' : 'OFF';
  fan.className = `value ${status.fan ? 'on' : 'off'}`;

  $('targetCard').textContent = formatNumber(status.target, '°C');
  $('targetValue').textContent = formatNumber(status.target, '°C');

  $('statusDot').className = `dot${status.online ? ' online' : ''}`;
  $('statusText').textContent = status.online
    ? 'Device online'
    : `Device offline${status.lastSeen ? ` (last seen ${new Date(status.lastSeen).toLocaleString()})` : ''}`;
}

export function renderLive(isLive) {
  const badge = $('liveBadge');
  badge.textContent = isLive ? 'Live updates: on' : 'Live updates: off (polling)';
  badge.className = `badge${isLive ? ' live' : ''}`;
}

export function renderBackendDown() {
  $('statusDot').className = 'dot';
  $('statusText').textContent = 'Backend unreachable (it may be waking up, try again in a minute)';
}

export function renderEvents(events) {
  const body = $('events');
  body.textContent = '';
  if (events.length === 0) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = 5;
    cell.textContent = 'No events yet';
    return;
  }
  events.forEach((e) => {
    const row = body.insertRow();
    [
      new Date(e.createdAt).toLocaleString(),
      e.type,
      formatNumber(e.temp, '°C'),
      e.hum === null ? '--' : `${Math.round(e.hum)} %`,
      formatNumber(e.target, '°C')
    ].forEach((text) => { row.insertCell().textContent = text; });
  });
}
