(() => {
  const gallery = document.querySelector('.studies');
  if (!gallery) return;
  const studies = gallery.querySelectorAll('.study');
  const filters = document.querySelectorAll('[data-filter]');
  const layouts = document.querySelectorAll('[data-view]');
  const count = document.getElementById('work-count');
  const film = document.getElementById('field-film');
  const video = film.querySelector('video');

  function display(group, layout) {
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === group));
    for (const button of layouts) button.setAttribute('aria-pressed', String(button.dataset.view === layout));
    gallery.dataset.layout = layout;
    let total = 0;
    for (const study of studies) {
      study.hidden = !!group && group !== study.dataset.group;
      if (!study.hidden) total++;
    }
    count.textContent = total + (total === 1 ? ' project' : ' projects') + ' in ' + (group || 'all categories');
  }

  // Retain the selected view when returning from a project without changing its URL.
  function choose(group, layout) {
    display(group, layout);
    history.replaceState({...history.state, projectGallery: {group, layout}}, '');
  }
  const saved = history.state?.projectGallery;
  const group = Array.from(filters).find(b => b.dataset.filter === saved?.group)?.dataset.filter || '';
  display(group, saved?.layout === 'list' ? 'list' : 'grid');
  for (const button of filters) {
    button.onclick = () => choose(button.dataset.filter, gallery.dataset.layout);
  }
  for (const button of layouts) {
    button.onclick = () => choose(document.querySelector('[data-filter][aria-pressed=true]').dataset.filter, button.dataset.view);
  }

  for (const button of gallery.querySelectorAll('[data-preview]')) {
    const preview = document.getElementById(button.getAttribute('aria-controls'));
    button.onclick = () => preview.showModal();
  }
  for (const dialog of document.querySelectorAll('.build-preview, #field-film')) {
    dialog.querySelector('header button').onclick = () => dialog.close();
    dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
  }

  const play = seconds => {
    video.currentTime = seconds;
    // Native controls remain accessible if the browser declines playback.
    video.play().catch(() => video.focus());
  };
  gallery.querySelector('.watch').onclick = () => {
    film.showModal();
    play(0);
  };
  film.onclose = () => video.pause();
  for (const button of film.querySelectorAll('[data-start]')) {
    button.onclick = () => play(Number(button.dataset.start));
  }
})();
