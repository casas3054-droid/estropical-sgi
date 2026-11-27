// Recarga automática del navegador al cambiar archivos de presentación.
// Solo se activa con DEV_LIVE_RELOAD=true; no está habilitada en producción.
const fs = require('fs');
const path = require('path');

function enableLiveReload(app) {
  const observers = new Set();
  app.get('/__dev/events', (_req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    res.write(': conectado\n\n');
    observers.add(res);
    res.on('close', () => observers.delete(res));
  });
  const publicDir = path.resolve(__dirname, '..', 'vistas');
  let lastUpdate = 0;
  const watcher = fs.watch(publicDir, { recursive: true }, (_eventType, filename) => {
    if (!filename || filename.startsWith('.')) return;
    const now = Date.now();
    if (now - lastUpdate < 120) return;
    lastUpdate = now;
    for (const response of observers) response.write('event: reload\ndata: {}\n\n');
  });
  watcher.on('error', (error) => console.error('Error de recarga automática:', error.message));
  console.log('Recarga del navegador activa para cambios en /vistas.');
}
module.exports = { enableLiveReload };
