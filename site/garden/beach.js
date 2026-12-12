;(() => {
  const room = document.getElementById('wang');
  const dialog = room.querySelector('dialog');
  const zoom = dialog.querySelector('img');
  const original = dialog.querySelector('[aria-pressed]');
  const download = dialog.querySelector('a');
  function resize(full) {
    original.setAttribute('aria-pressed', String(full));
    original.textContent = full ? '适应屏幕' : '原尺寸';
    zoom.classList.toggle('actual', full);
    const frame = zoom.parentElement;
    frame.scrollTo((frame.scrollWidth-frame.clientWidth)/2, 0);
  }
  for (const card of room.querySelectorAll('figure')) {
    const img = card.querySelector('img');
    const link = card.querySelector('a');
    link.href = img.src;
    card.querySelector('button').onclick = () => {
      zoom.src = download.href = img.src;
      download.download = link.download;
      zoom.alt = dialog.querySelector('b').textContent = img.alt;
      dialog.showModal();
      resize(false);
    };
  }
  original.onclick = zoom.onclick = () => resize(!zoom.classList.contains('actual'));
  dialog.querySelector('button[aria-label]').onclick = () => dialog.close();
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close() });
  dialog.addEventListener('close', () => {
    zoom.removeAttribute('src');
    download.removeAttribute('href');
  });
})();
