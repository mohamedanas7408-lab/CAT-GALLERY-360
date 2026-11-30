const $ = s => document.querySelector(s), LABELS = { stages:'Construction Stages', plans:'Plans & Drawings', elevations:'3D Elevations', interiors:'Interiors', finishes:'Finishes', completed:'Completed Projects' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
function fig(g, interactive = false) {
  const image = esc(g.image), title = esc(g.title);
  return `<figure data-src="${image}" data-t="${title}">
    <img loading="lazy" src="${image}" alt="${title}" draggable="false">
    <figcaption>${title}</figcaption>
    ${interactive ? `<button class="gallery-photo" type="button" aria-label="View full-size photo: ${title}"></button>` : ''}
  </figure>`;
}

function setupGallery(photos) {
  const filters = $('#filters');
  const carousel = $('#galleryCarousel');
  const stage = $('#gallerySlides');
  const controls = $('#galleryControls');
  const position = $('#galleryPosition');
  const autoplayButton = $('#galleryAutoplay');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const categories = Object.keys(LABELS).filter(category => photos.some(photo => photo.category === category));
  if (!categories.length) return;

  let category, slides, current;
  let touchStart, swiped = false;
  let advanceTimer, inView = false;
  let autoplay = !reducedMotion.matches;
  filters.innerHTML = categories.map(key => `<button type="button" data-c="${key}" aria-controls="gallerySlides">${LABELS[key]}</button>`).join('');

  function scheduleAdvance() {
    clearTimeout(advanceTimer);
    if (!autoplay || !inView || controls.hidden || document.hidden) return;
    advanceTimer = setTimeout(() => {
      if (touchStart || !lightbox.hidden || carousel.querySelector(':focus-visible:not(.gallery-autoplay)')) {
        scheduleAdvance();
        return;
      }
      showSlide(current + 1);
    }, 2000);
  }

  function setAutoplay(enabled) {
    autoplay = enabled;
    autoplayButton.textContent = enabled ? 'Pause' : 'Play';
    autoplayButton.setAttribute('aria-label', enabled ? 'Pause slideshow' : 'Play slideshow');
    position.setAttribute('aria-live', enabled ? 'off' : 'polite');
    scheduleAdvance();
  }

  function showSlide(index) {
    const focusedElement = document.activeElement;
    const focusSlide = stage.contains(focusedElement);
    const count = slides.length;
    current = (index + count) % count;
    if (focusSlide) focusedElement.blur();
    slides.forEach((slide, i) => {
      let offset = (i - current + count) % count;
      if (offset > count / 2) offset -= count;

      const active = offset === 0;
      slide.style.setProperty('--slide-offset', Math.max(-2, Math.min(2, offset)));
      slide.dataset.position = active ? 'active' : Math.abs(offset) === 1 ? 'side' : 'offscreen';
      slide.setAttribute('aria-hidden', String(!active));
      slide.querySelector('button').tabIndex = active ? 0 : -1;
      if (Math.abs(offset) <= 1) slide.querySelector('img').loading = 'eager';
    });
    position.textContent = `${current + 1} of ${count}`;
    if (focusSlide) slides[current].querySelector('button').focus({ preventScroll: true });
    scheduleAdvance();
  }

  function showCategory(key) {
    category = key;
    stage.innerHTML = photos.filter(photo => photo.category === key)
      .map(photo => `<div class="gallery-slide">${fig(photo, true)}</div>`).join('');
    slides = [...stage.children];
    filters.querySelectorAll('button').forEach(button => {
      const selected = button.dataset.c === key;
      button.classList.toggle('on', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    controls.hidden = slides.length < 2;
    showSlide(0);
  }

  filters.addEventListener('click', event => {
    const key = event.target.closest('button')?.dataset.c;
    if (key && key !== category) showCategory(key);
  });
  $('#galleryPrev').onclick = () => showSlide(current - 1);
  $('#galleryNext').onclick = () => showSlide(current + 1);
  autoplayButton.onclick = () => setAutoplay(!autoplay);
  reducedMotion.addEventListener('change', event => {
    if (event.matches) setAutoplay(false);
  });
  document.addEventListener('visibilitychange', scheduleAdvance);
  carousel.addEventListener('keydown', event => {
    if (slides.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    showSlide(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  stage.addEventListener('click', event => {
    if (swiped && event.detail > 0) {
      event.stopPropagation();
      return;
    }
    const slide = event.target.closest('.gallery-slide');
    if (slide?.dataset.position === 'side') {
      event.stopPropagation();
      showSlide(slides.indexOf(slide));
    }
  });
  stage.addEventListener('pointerdown', event => {
    swiped = false;
    if (event.isPrimary && event.pointerType === 'touch' && slides.length > 1) {
      touchStart = { x: event.clientX, y: event.clientY };
    }
  });
  stage.addEventListener('pointercancel', () => { touchStart = undefined; });
  stage.addEventListener('pointerup', event => {
    if (!touchStart || !event.isPrimary || event.pointerType !== 'touch') return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = undefined;
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
    swiped = true;
    showSlide(current + (dx < 0 ? 1 : -1));
  });

  showCategory(categories[0]);
  carousel.hidden = false;
  setAutoplay(autoplay);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    scheduleAdvance();
  }).observe(stage);
}

async function load() {
  try { const r = await fetch('/api/site'); if (r.ok) return r.json(); } catch {}
  return (await fetch('data.json')).json();            // static fallback when no server
}
load().then(d => {
  setupGallery(d.gallery);
  $('#poojaGrid').innerHTML = d.gallery.filter(g => g.category === 'pooja').map(g => fig(g)).join('');
  $('#pkgs').innerHTML = d.packages.map(p => `<article class="pkg"><img loading="lazy" src="${p.image}" alt="${esc(p.name)}"><div><h3>${esc(p.name)}</h3>
    <p class="rate">₹${p.rate_per_sqft}<small> / sq.ft</small></p><ul>${p.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
    <a class="btn" href="#contact" data-p="${esc(p.name)}">Enquire</a></div></article>`).join('');
  $('[name=package]').innerHTML += d.packages.map(p => `<option>${esc(p.name)}</option>`).join('');
  $('#pkgs').onclick = e => { if (e.target.dataset.p) $('[name=package]').value = e.target.dataset.p; };
  $('#acc').innerHTML = d.specs.map((s, i) => `<details${i ? '' : ' open'}><summary>${esc(s.section)}</summary><ul>${s.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('');
});

const lightbox = $('#lb');
let lightboxTrigger;
function closeLightbox() {
  lightbox.hidden = true;
  lightboxTrigger?.focus({ preventScroll: true });
  lightboxTrigger = undefined;
}
document.addEventListener('click', e => {
  const f = e.target.closest('figure'); if (!f) return;
  lightboxTrigger = f.querySelector('button');
  $('#lb img').src = f.dataset.src;
  $('#lb p').textContent = f.dataset.t;
  lightbox.hidden = false;
  $('#lb button').focus();
});
lightbox.onclick = closeLightbox;
document.addEventListener('keydown', e => {
  if (lightbox.hidden) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'Tab') e.preventDefault();
});
$('#menu').onclick = () => $('#nav').classList.toggle('open');
$('#nav').onclick = () => $('#nav').classList.remove('open');

$('#form').onsubmit = async e => {
  e.preventDefault();
  const m = $('#msg');
  const button = e.target.querySelector('button[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  m.textContent = 'Sending your enquiry…';
  try {
    const r = await fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
    if (!(r.headers.get('content-type') || '').includes('application/json')) {
      m.textContent = 'Online enquiries are unavailable on this address. Please call 97519 88881.';
      return;
    }
    const j = await r.json();
    const saved = r.ok && j.ok === true;
    m.textContent = saved
      ? j.emailSent
        ? 'Thank you! Your enquiry was sent successfully.'
        : 'Your enquiry was saved, but the email notification failed. Please call 97519 88881.'
      : (j.error || 'Something went wrong.');
    if (saved) e.target.reset();
  } catch { m.textContent = 'Server not reachable. Please call 97519 88881.'; }
  finally { button.disabled = false; }
};
