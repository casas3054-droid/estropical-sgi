// Recarga automática de HTML, CSS y JS en modo de desarrollo local.
if (['localhost', '127.0.0.1'].includes(location.hostname)) {
  let previouslyConnected = false;
  const events = new EventSource('/__dev/events');
  events.addEventListener('open', () => {
    // Si Node se reinició, recuperar la sesión y la pantalla actual mediante reload.
    if (previouslyConnected) location.reload();
    previouslyConnected = true;
  });
  events.addEventListener('reload', () => location.reload());
}
