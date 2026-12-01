'use strict';

const dialog = document.querySelector('[data-lightbox-dialog]');
if (dialog && typeof dialog.showModal === 'function') {
  const image = dialog.querySelector('img');
  const canvas = dialog.querySelector('.lightbox-canvas');
  const title = dialog.querySelector('h2');
  const level = dialog.querySelector('[data-zoom-level]');
  const close = dialog.querySelector('[data-close-lightbox]');
  const minus = dialog.querySelector('[data-zoom-out]');
  const plus = dialog.querySelector('[data-zoom-in]');
  const fullscreen = dialog.querySelector('[data-fullscreen]');
  let trigger;
  let zoom = 100;

  function updateZoom(value) {
    const ratio = image.naturalWidth / image.naturalHeight;
    const fitted = Math.min(canvas.clientWidth - 20, (canvas.clientHeight - 20) * ratio);
    zoom = Math.max(100, Math.min(400, value));
    canvas.toggleAttribute('data-zoomed', zoom > 100);
    if (Number.isFinite(fitted)) canvas.style.setProperty('--lightbox-width', (fitted * zoom / 100) + 'px');
    level.value = zoom + '%';
    minus.disabled = zoom === 100;
    plus.disabled = zoom === 400;
  }

  function dismiss() {
    if (document.fullscreenElement === dialog) document.exitFullscreen().catch(() => {});
    dialog.close();
  }

  document.querySelectorAll('[data-lightbox]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      title.textContent = link.dataset.lightbox;
      image.alt = link.dataset.lightbox;
      image.src = link.href;
      dialog.showModal();
      updateZoom(100);
      close.focus();
    });
  });
  image.addEventListener('load', () => updateZoom(zoom));
  close.addEventListener('click', dismiss);
  minus.addEventListener('click', () => updateZoom(zoom - 25));
  plus.addEventListener('click', () => updateZoom(zoom + 25));
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === dialog) await document.exitFullscreen();
      else if (dialog.requestFullscreen) await dialog.requestFullscreen();
      else dialog.classList.toggle('lightbox-full');
    } catch {
      dialog.classList.toggle('lightbox-full');
    }
    updateZoom(zoom);
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === '+' || event.key === '=' || event.key === '-') {
      event.preventDefault();
      updateZoom(zoom + (event.key === '-' ? -25 : 25));
    }
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
  dialog.addEventListener('close', () => {
    image.removeAttribute('src');
    canvas.scrollTo(0,0);
    dialog.classList.remove('lightbox-full');
    if (trigger) trigger.focus();
  });
  window.addEventListener('resize', () => { if (dialog.open) updateZoom(zoom); });
}

document.querySelectorAll('[data-drawing-selection]').forEach(selection => {
  const tabs = [...selection.querySelectorAll('[role=tab]')];
  if (!tabs.length) return;
  function select(index, focus = false) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    });
    if (focus) tabs[index].focus();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', event => {
      const next = {
        ArrowLeft: (i + tabs.length - 1) % tabs.length,
        ArrowRight: (i + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      if (!Object.hasOwn(next, event.key)) return;
      event.preventDefault();
      select(next[event.key], true);
    });
  });
  select(0);
});
