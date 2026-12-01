'use strict';

const header = document.querySelector('.site-header');
const topLink = document.querySelector('.back-top');
const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.navigation');
const mobile = matchMedia('(max-width: 900px)');

function setMenu(open, restoreFocus = false) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? menu.dataset.close : menu.dataset.open);
  navigation.classList.toggle('is-open', open);
  if (restoreFocus) menu.focus();
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') setMenu(false, true);
});
document.addEventListener('click', event => {
  if (!header.contains(event.target) && menu.getAttribute('aria-expanded') === 'true') setMenu(false);
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
mobile.addEventListener('change', () => setMenu(false));

function updateScroll() {
  header.classList.toggle('scrolled', scrollY > 30);
  topLink.classList.toggle('is-visible', scrollY > 480);
}
updateScroll();
window.addEventListener('scroll', updateScroll, { passive: true });
topLink.addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('.brand').focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
});

const motion = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('appeared');
      reveal.unobserve(target);
    }
  }, { threshold: .13 });
  document.querySelectorAll('[data-reveal]').forEach(element => reveal.observe(element));
}

function withSwipe(element, move) {
  let start;
  element.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  element.addEventListener('touchcancel', () => { start = null; });
  element.addEventListener('touchend', event => {
    if (!start) return;
    const { clientX, clientY } = event.changedTouches[0];
    const distance = clientX - start.clientX;
    if (Math.abs(distance) > 45 && Math.abs(distance) > Math.abs(clientY - start.clientY) * 1.35) {
      move(distance < 0 ? 1 : -1);
    }
    start = null;
  }, { passive: true });
}

const hero = document.querySelector('[data-hero]');
if (hero) {
  const slides = JSON.parse(hero.querySelector('[data-hero-data]').textContent);
  const pictures = [...hero.querySelectorAll('.hero-picture')];
  const buttons = [...hero.querySelectorAll('[data-slide]')];
  const copy = hero.querySelector('[data-hero-copy]');
  const headline = hero.querySelector('[data-headline]');
  const accent = hero.querySelector('[data-accent]');
  const lead = hero.querySelector('[data-lead]');
  const primary = hero.querySelector('[data-primary]');
  const pauseButton = hero.querySelector('[data-pause-button]');
  const pauseIcon = pauseButton.querySelector('svg:first-child');
  const playIcon = pauseButton.querySelector('svg:last-child');
  let index = 0;
  let playing = !motion.matches;
  let timer;
  let onScreen = true;

  function preparePicture(position) {
    const picture = pictures[position];
    const deferred = picture.querySelector('template');
    if (deferred) deferred.replaceWith(deferred.content);
    return picture.querySelector('img');
  }

  let activeIndex = 0;
  let selectionId = 0;

  function select(next) {
    index = (next + slides.length) % slides.length;
    const position = index;
    const requestId = ++selectionId;
    const img = preparePicture(position);

    function activate() {
      if (requestId !== selectionId || position === activeIndex) return;
      activeIndex = position;
      const slide = slides[position];
      headline.textContent = slide.headline;
      accent.textContent = slide.accent;
      lead.textContent = slide.lead;
      primary.href = slide.href;
      primary.querySelector('span').textContent = slide.cta;
      pictures.forEach((picture, i) => picture.classList.toggle('is-active', position === i));
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(position === i)));
      copy.classList.remove('is-entering');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (requestId === selectionId) copy.classList.add('is-entering');
      }));
    }

    if (img.complete && img.naturalWidth > 0) activate();
    else img.decode().then(activate, () => {
      if (requestId === selectionId) index = activeIndex;
    });
  }

  function schedule() {
    clearInterval(timer);
    if (playing && onScreen && !document.hidden && (!hero.matches(':focus-within') || pauseButton === document.activeElement)) {
      timer = setInterval(() => select(index + 1), 7600);
    }
  }

  function play(active) {
    playing = active;
    pauseButton.setAttribute('aria-label', active ? hero.dataset.pause : hero.dataset.play);
    pauseIcon.toggleAttribute('hidden', !active);
    playIcon.toggleAttribute('hidden', active);
    schedule();
  }

  function selectManually(next) {
    select(next);
    play(false);
  }

  buttons.forEach((button, i) => button.addEventListener('click', () => selectManually(i)));
  hero.querySelector('.hero-steps').addEventListener('keydown', event => {
    const current = buttons.indexOf(event.target);
    if (current < 0) return;
    const choices = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: slides.length - 1 };
    if (!Object.hasOwn(choices, event.key)) return;
    event.preventDefault();
    selectManually(choices[event.key]);
    buttons[index].focus();
  });
  pauseButton.addEventListener('click', () => play(!playing));
  document.addEventListener('visibilitychange', schedule);
  hero.addEventListener('focusin', schedule);
  hero.addEventListener('focusout', () => requestAnimationFrame(schedule));
  motion.addEventListener('change', event => { if (event.matches) play(false); });
  withSwipe(hero, step => selectManually(index + step));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting && entry.intersectionRatio > .22;
      schedule();
    }, { threshold: .23 }).observe(hero);
  }
  play(playing);
}

const filters = [...document.querySelectorAll('[data-filter]')];
if (filters.length) {
  const cards = [...document.querySelectorAll('[data-category],[data-category-products]')];
  for (const filter of filters) {
    filter.addEventListener('click', () => {
      const selected = filter.dataset.filter;
      filters.forEach(button => button.setAttribute('aria-pressed', String(filter === button)));
      cards.forEach(card => {
        card.hidden = selected !== 'all' && (card.dataset.category || card.dataset.categoryProducts) !== selected;
      });
    });
  }
}

const gallery = document.querySelector('[data-gallery]');
if (gallery) {
  const cards = [...gallery.querySelectorAll('[data-gallery-card]')];
  const dots = [...gallery.querySelectorAll('[data-gallery-select]')];
  const announcement = gallery.querySelector('[data-gallery-announcement]');
  let index = 0;

  function show(next, announce = true) {
    index = (next + cards.length) % cards.length;
    cards.forEach((card, i) => {
      const offset = (i - index + cards.length) % cards.length;
      card.dataset.position = ['current', 'next', 'prev'][offset];
      card.inert = offset !== 0;
      dots[i].setAttribute('aria-pressed', String(offset === 0));
    });
    if (announce) announcement.textContent = `${index + 1} / ${cards.length} · ${dots[index].ariaLabel}`;
  }

  gallery.querySelector('[data-gallery-prev]').addEventListener('click', () => show(index - 1));
  gallery.querySelector('[data-gallery-next]').addEventListener('click', () => show(index + 1));
  dots.forEach((button, i) => button.addEventListener('click', () => show(i)));
  gallery.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    show(index + (event.key === 'ArrowLeft' ? -1 : 1));
    if (dots.includes(event.target) || event.target.closest('.gallery-card')) dots[index].focus();
  });
  withSwipe(gallery.querySelector('.gallery-stage'), step => show(index + step));
  show(0, false);
}
