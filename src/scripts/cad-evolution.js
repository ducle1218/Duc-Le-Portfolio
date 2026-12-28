/* User-initiated playback only. Case-study markup is inserted by showProjectDetail. */
(() => {
  const assetRoot = 'src/assets/video/cad-evolution/';
  const players = new Set();
  const pauseAll = () => players.forEach(video => video.pause());

  function syncPlayers() {
    for (const video of players) {
      if (!video.isConnected) {
        video.pause();
        players.delete(video);
      }
    }
    document.querySelectorAll('.cad-evolution-film video').forEach(video => {
      if (!players.has(video)) {
        players.add(video);
        video.addEventListener('error', () => {
          const message = video.closest('.cad-evolution-film')?.querySelector('.cad-evolution-error');
          if (message) message.hidden = false;
        });
        // Native controls remain usable, but a hidden panel must never keep playing.
        video.addEventListener('play', () => {
          if (document.hidden || !video.getClientRects().length) video.pause();
        });
      }
      if (document.hidden || !video.getClientRects().length) video.pause();
    });
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-evolution-clip], [data-evolution-mode]');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    const root = button.closest('[data-cad-evolution]');
    if (!root) return;
    const part = button.hasAttribute('data-evolution-clip')
      ? button : root.querySelector('[data-evolution-clip][aria-pressed="true"]');
    const mode = button.dataset.evolutionMode || root.querySelector('[data-evolution-mode][aria-pressed="true"]')?.dataset.evolutionMode;
    const print = mode === 'print' && !!part.dataset.printDate;
    const clip = part.dataset.evolutionClip + (print ? '-print' : '');
    const title = part.querySelector('strong').textContent;
    const label = print ? part.dataset.printDate : 'CAD history';
    const video = root.querySelector('video');
    video.pause();
    video.poster = assetRoot + clip + '.webp';
    video.src = assetRoot + clip + '.mp4';
    video.setAttribute('aria-label', title + (print ? ' print timelapse' : '') + ' — ' + label);
    video.load();
    root.querySelectorAll('[data-evolution-clip]').forEach(item => {
      item.setAttribute('aria-pressed', String(item === part));
    });
    root.querySelectorAll('[data-evolution-mode]').forEach(item => {
      const isPrint = item.dataset.evolutionMode === 'print';
      item.disabled = isPrint && !part.dataset.printDate;
      item.setAttribute('aria-pressed', String(isPrint === print));
    });
    root.querySelector('[data-evolution-title]').textContent = title + ' · ' + label;
    const context = root.querySelector('.cad-evolution-context');
    context.textContent = print ? part.dataset.printNote : part.dataset.cadNote;
    const download = root.querySelector('[data-evolution-download]');
    download.href = assetRoot + clip + '.mp4';
    download.download = 'quadruped-' + clip + '.mp4';
    root.querySelector('.cad-evolution-error').hidden = true;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseAll();
  });
  window.addEventListener('pagehide', pauseAll);

  function init() {
    const body = document.getElementById('project-detail-body');
    const pane = document.getElementById('tab-project-detail-content');
    if (!body || !pane) return;
    new MutationObserver(syncPlayers).observe(body, {childList: true, subtree: true});
    new MutationObserver(syncPlayers).observe(pane, {attributes: true, attributeFilter: ['class', 'hidden', 'style']});
    syncPlayers();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();
