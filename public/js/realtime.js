import { nextReconnectDelay, parseMessage } from './state.js';

/**
  Opens the WebSocket to the backend and keeps it open: if the connection drops
  (for example the free Render service went to sleep) it reconnects with a growing delay.
*/
export function connectRealtime({ onMessage, onOpen, onClose }) {
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
  const url = `${protocol}://${window.location.host}/ws`;
  let socket = null;
  let attempt = 0;
  let timer = null;
  let stopped = false;

  function open() {
    socket = new WebSocket(url);
    socket.addEventListener('open', () => {
      attempt = 0;
      onOpen();
    });
    socket.addEventListener('message', (event) => {
      const message = parseMessage(event.data);
      if (message) onMessage(message);
    });
    socket.addEventListener('close', () => {
      onClose();
      if (!stopped) timer = setTimeout(open, nextReconnectDelay(attempt++));
    });
    socket.addEventListener('error', () => socket.close());
  }

  open();
  return {
    close() {
      stopped = true;
      clearTimeout(timer);
      if (socket) socket.close();
    }
  };
}
