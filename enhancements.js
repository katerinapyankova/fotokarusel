(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const track = document.getElementById('slide-track');
  if (!track) return;

  const gallery = document.querySelector('.carousel-gallery');
  const cards = [...track.querySelectorAll('.slide-card')];
  const dots = [...document.querySelectorAll('.slide-dot')];
  const prev = document.getElementById('gallery-prev');
  const next = document.getElementById('gallery-next');
  const counter = document.getElementById('gallery-current');
  const lightbox = document.getElementById('lightbox');
  const lightboxImage = document.getElementById('lightbox-image');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxDownload = document.getElementById('lightbox-download');
  const lightboxClose = lightbox.querySelector('.lightbox-close');
  let current = 0;
  let activeGalleryIndex = null;
  let scrollFrame = null;

  // Subtle entrance, with a no-JS-safe baseline and reduced-motion support.
  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    const heroCopy = document.querySelector('.hero-copy');
    const heroVisual = document.querySelector('.hero-visual');
    heroCopy.classList.add('hero-enter');
    heroVisual.classList.add('hero-enter');
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
    document.querySelectorAll('.lesson-section').forEach(section => {
      section.classList.add('reveal');
      revealObserver.observe(section);
    });
  }

  // Lightweight pointer glow. Coordinates are local to each card.
  if (window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.tool-card,.route-card').forEach(card => {
      card.addEventListener('pointermove', event => {
        const box = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${event.clientX - box.left}px`);
        card.style.setProperty('--my', `${event.clientY - box.top}px`);
      }, { passive: true });
    });
  }

  // Small, bounded hero tilt; no continuous mousemove animation outside the hero.
  const hero = document.querySelector('.hero');
  const tiltTarget = document.querySelector('[data-tilt] .hero-image-shell');
  if (hero && tiltTarget && window.matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', event => {
      if (reducedMotion.matches) return;
      const box = hero.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      tiltTarget.style.setProperty('--ry', `${x * 4}deg`);
      tiltTarget.style.setProperty('--rx', `${y * -3}deg`);
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      tiltTarget.style.setProperty('--ry', '0deg');
      tiltTarget.style.setProperty('--rx', '0deg');
    });
  }

  function goToSlide(index, smooth = true) {
    const requested = Math.max(0, Math.min(cards.length - 1, index));
    const target = cards[requested];
    const firstLeft = cards[0].getBoundingClientRect().left;
    const targetLeft = target.getBoundingClientRect().left;
    // Use the current rendered position: smooth scroll must not read a stale index.
    track.scrollTo({
      left: track.scrollLeft + targetLeft - firstLeft,
      behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant'
    });
    updateGalleryControls(requested);
  }

  function updateGalleryControls(index) {
    current = index;
    counter.textContent = String(index + 1).padStart(2, '0');
    prev.disabled = index === 0;
    next.disabled = index === cards.length - 1;
    dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
      if (i === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  function closestVisibleCard() {
    // At the physical end the last card cannot align left; mark it active instead.
    if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) {
      for (let index = cards.length - 1; index >= 0; index -= 1) {
        if (!cards[index].hidden) { updateGalleryControls(index); return; }
      }
    }
    const trackLeft = track.getBoundingClientRect().left;
    let nearest = 0;
    let distance = Infinity;
    cards.forEach((card, index) => {
      if (card.hidden) return;
      const delta = Math.abs(card.getBoundingClientRect().left - trackLeft);
      if (delta < distance) { nearest = index; distance = delta; }
    });
    updateGalleryControls(nearest);
  }

  track.addEventListener('scroll', () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      closestVisibleCard();
      scrollFrame = null;
    });
  }, { passive: true });
  prev.addEventListener('click', () => goToSlide(current - 1));
  next.addEventListener('click', () => goToSlide(current + 1));
  dots.forEach(dot => dot.addEventListener('click', () => goToSlide(Number(dot.dataset.slideTo) - 1)));
  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') { event.preventDefault(); goToSlide(current + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); goToSlide(current - 1); }
  });
  updateGalleryControls(0);

  // Arrow-key and on-screen navigation within an open slide lightbox.
  const nav = document.createElement('div');
  nav.className = 'lightbox-nav';
  nav.hidden = true;
  nav.innerHTML = '<button class="round-button" type="button" aria-label="Предыдущий слайд">←</button><button class="round-button" type="button" aria-label="Следующий слайд">→</button>';
  lightbox.appendChild(nav);
  const [lightboxPrev, lightboxNext] = [...nav.querySelectorAll('button')];

  function readyGalleryTriggers() {
    return cards.filter(card => !card.classList.contains('is-pending'))
      .map(card => card.querySelector('[data-gallery-index]'));
  }
  function showGallerySlide(trigger) {
    activeGalleryIndex = Number(trigger.dataset.galleryIndex);
    lightboxImage.src = trigger.dataset.lightbox;
    lightboxImage.alt = trigger.dataset.alt;
    lightboxCaption.textContent = trigger.dataset.alt;
    lightboxDownload.href = trigger.dataset.download || trigger.dataset.lightbox;
    const ready = readyGalleryTriggers();
    const readyPosition = ready.indexOf(trigger);
    lightboxPrev.disabled = readyPosition <= 0;
    lightboxNext.disabled = readyPosition === ready.length - 1;
    if (!lightbox.open) {
      lightbox.showModal();
      lightboxClose.focus({ preventScroll: true });
    }
  }
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-gallery-index]');
    if (trigger && !trigger.disabled) showGallerySlide(trigger);
  });
  function moveLightbox(delta) {
    if (activeGalleryIndex === null) return;
    const ready = readyGalleryTriggers();
    const position = ready.findIndex(trigger => Number(trigger.dataset.galleryIndex) === activeGalleryIndex);
    const target = ready[position + delta];
    if (target) showGallerySlide(target);
  }
  lightboxPrev.addEventListener('click', () => moveLightbox(-1));
  lightboxNext.addEventListener('click', () => moveLightbox(1));
  document.addEventListener('keydown', event => {
    if (!lightbox.open || activeGalleryIndex === null) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); moveLightbox(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); moveLightbox(1); }
  });
  lightbox.addEventListener('close', () => {
    nav.hidden = true;
    activeGalleryIndex = null;
  });
  const dialogObserver = new MutationObserver(() => {
    nav.hidden = !lightbox.open || activeGalleryIndex === null;
  });
  dialogObserver.observe(lightbox, { attributes: true, attributeFilter: ['open'] });

  // Optional final assets: use slide-03.webp/png/jpg ... slide-08.webp/png/jpg.
  // JPEG variants are checked too. A successful load upgrades the slot automatically.
  let readyCount = cards.filter(card => card.classList.contains('is-ready')).length;
  function refreshReadyCount() {
    const status = document.getElementById('gallery-status');
    status.innerHTML = `<strong>${readyCount}</strong> из 8 слайдов готовы`;
    if (readyCount === cards.length) gallery.classList.add('gallery-all-ready');
  }
  refreshReadyCount();

  cards.filter(card => card.classList.contains('is-pending')).forEach(card => {
    const image = card.querySelector('img[data-slide-src]');
    const base = image.dataset.slideSrc.replace(/\.webp$/, '');
    const candidates = ['.webp', '.png', '.jpg', '.jpeg'].map(ext => base + ext);
    function trySource(position) {
      if (position === candidates.length) {
        // Expected until the author supplies the final bitmap; keep the empty slot.
        card.querySelector('.slide-state').textContent = 'Ожидает файл';
        return;
      }
      const source = candidates[position];
      const probe = new Image();
      probe.onload = () => {
        if (!probe.naturalWidth || !probe.naturalHeight) return;
        const button = card.querySelector('.slide-preview');
        const index = Number(card.dataset.slide);
        const extension = source.split('.').pop().toUpperCase().replace('JPEG', 'JPG');
        image.src = source;
        image.alt = `Слайд ${index} карусели`;
        button.dataset.lightbox = source;
        button.dataset.download = source;
        button.disabled = false;
        card.classList.remove('is-pending');
        card.classList.add('is-ready');
        card.querySelector('.slide-state').textContent = 'Готов';
        const download = card.querySelector('.slide-download');
        download.href = source;
        download.download = source.split('/').pop();
        download.innerHTML = `Скачать ${extension} <span aria-hidden="true">↓</span>`;
        download.hidden = false;
        readyCount += 1;
        refreshReadyCount();
      };
      probe.onerror = () => trySource(position + 1);
      probe.src = source;
    }
    trySource(0);
  });
})();
