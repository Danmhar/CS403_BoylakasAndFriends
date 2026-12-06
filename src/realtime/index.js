'use strict';

const { WebSocketServer } = require('ws');
const { createHub } = require('./hub');

/**
  Adds a WebSocket endpoint (/ws) to the HTTP server. The channel is read-only:
  the server pushes live data and ignores anything a client sends, so changing
  the target still goes through the PIN-protected REST endpoint.
*/
function attachRealtime(httpServer, { bus, logger = console, path = '/ws', heartbeatMs = 25000, maxClients = 100 }) {
  const hub = createHub({ bus, logger, maxClients });
  const wss = new WebSocketServer({ server: httpServer, path, maxPayload: 1024 });

  wss.on('connection', (socket) => {
    if (!hub.add(socket)) {
      socket.close(1013, 'too many clients');
      return;
    }
    socket.isAlive = true;
    socket.on('pong', () => { socket.isAlive = true; });
    socket.on('message', () => { /* read-only channel */ });
    socket.on('error', (err) => logger.warn(`WebSocket: client error: ${err.message}`));
    socket.on('close', () => hub.remove(socket));
  });

  // Ping every client regularly. This keeps idle connections open behind Render's proxy
  // and removes clients that vanished without closing.
  const timer = setInterval(() => {
    wss.clients.forEach((socket) => {
      if (socket.isAlive === false) {
        socket.terminate();
        return;
      }
      socket.isAlive = false;
      socket.ping();
    });
  }, heartbeatMs);
  wss.on('close', () => clearInterval(timer));

  return { wss, hub };
}

module.exports = { attachRealtime };
