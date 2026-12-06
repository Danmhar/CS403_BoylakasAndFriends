'use strict';

const OPEN = 1;                       // WebSocket readyState "OPEN"

/** Domain event on the bus -> message type sent to the dashboards. */
const FORWARDED = {
  'reading-received': 'reading',
  'event-recorded': 'event',
  'device-status': 'status',
  'target-changed': 'target'
};

/**
  Keeps the connected dashboards and pushes every domain event to them as
  {"type": "...", "data": {...}}. It never imports the WebSocket library, so it
  can be tested with fake sockets.
*/
function createHub({ bus, logger = console, maxClients = 100 }) {
  const sockets = new Set();

  function broadcast(type, data) {
    const payload = JSON.stringify({ type, data });
    sockets.forEach((socket) => {
      if (socket.readyState !== OPEN) return;
      try {
        socket.send(payload);
      } catch (err) {
        logger.warn(`WebSocket: send failed: ${err.message}`);
      }
    });
  }

  Object.entries(FORWARDED).forEach(([busEvent, type]) => {
    bus.on(busEvent, (data) => broadcast(type, data));
  });

  return {
    /** Returns false when the hub is full. */
    add(socket) {
      if (sockets.size >= maxClients) return false;
      sockets.add(socket);
      return true;
    },
    remove(socket) { sockets.delete(socket); },
    size: () => sockets.size,
    broadcast
  };
}

module.exports = { createHub };
