(() => {
  const categories = [
    ['Cement', 'UltraTech, JSW, Dalmia and Chettinad', [[11, 128, 152, 152, true], [200, 130, 152, 152, true], [386, 130, 152, 152, true], [571, 136, 152, 152, true]]],
    ['Steel', 'JSW Steel, KISCOL, PULKIT, Amman-TRY and Tata Tiscon', [[19, 377, 152, 152, true], [207, 379, 152, 152, true], [394, 379, 152, 152, true], [579, 385, 152, 152, true], [546, 1311, 207, 172]]],
    ['Building Materials', 'Aggregate, M-sand, chamber brick and gravel', [[30, 624, 152, 152, true], [219, 627, 152, 152, true], [423, 627, 152, 152, true], [632, 634, 152, 152, true]]],
    ['Electrical', 'Havells, Finolex, Kundan Cable and RR Kabel', [[21, 869, 152, 152, true], [210, 872, 152, 152, true], [415, 872, 152, 152, true], [623, 878, 152, 152, true]]],
    ['Plumbing', 'Finolex Pipes, Ashirvad Pipes, BAJA and Sintex Pure', [[22, 1106, 152, 152, true], [210, 1109, 152, 152, true], [416, 1109, 152, 152, true], [623, 1115, 152, 152, true]]],
    ['Paint', 'Asian Paints, Berger, Nerolac, AkzoNobel, Indigo, Jotun, Shalimar and Nippon Paint', [[790, 181, 504, 265], [79, 1280, 225, 221]]],
    ['Teak Wood', 'Carved teak door and teak window', [[897, 533, 144, 310], [1127, 533, 135, 190]]],
    ['Tiles', 'Kajaria, AGL, Johnson, RAK Ceramics, Somany, Hindware, Orientbell, NITCO, Simpolo and Qutone', [[808, 867, 498, 239]]],
    ['Doors & Windows', 'uPVC windows and PVC doors', [[850, 1238, 160, 169], [1074, 1239, 205, 249]]]
  ];
  const section = document.querySelector('#materials');
  const filters = section.querySelector('#materialCategories');
  const slide = section.querySelector('#materialSlide');
  const position = section.querySelector('#materialPosition');
  const play = section.querySelector('#materialPlay');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let playing = !motion.matches;
  let visible = false;
  let timer;
  let transition;

  function schedule() {
    clearTimeout(timer);
    if (!playing || !visible || document.hidden) return;
    timer = setTimeout(() => {
      if ((matchMedia('(hover: hover)').matches && slide.matches(':hover')) ||
          section.querySelector(':focus-visible:not(#materialPlay)') ||
          !document.querySelector('#lb').hidden) {
        schedule();
        return;
      }
      show(current + 1);
    }, 2000);
  }

  function show(index) {
    const direction = index < current ? -1 : 1;
    current = (index + categories.length) % categories.length;
    const [title, brands, crops] = categories[current];
    const images = crops.map(([x, y, width, height, circular]) => `
      <div class="material-crop${circular ? ' material-crop-round' : ''}" style="aspect-ratio:${width}/${height}; flex-grow:${width / height}; max-width:calc(var(--material-image-height) * ${width / height})">
        <img src="img/brand-materials.jpg" alt="" style="width:${130600 / width}%; left:${-100 * x / width}%; top:${-100 * y / height}%">
      </div>`).join('');
    slide.innerHTML = `<div class="material-content"><div><h3>${title}</h3><p>${brands}</p></div><div class="material-images">${images}</div></div>`;
    transition?.cancel();
    if (!motion.matches) {
      transition = slide.firstElementChild.animate(
        [{transform: `translateX(${direction * 100}%)`}, {transform: 'translateX(0)'}],
        {duration: 420, easing: 'ease-out'}
      );
    }
    position.textContent = `${current + 1} of ${categories.length}`;
    [...filters.children].forEach((button, i) => {
      button.classList.toggle('on', i === current);
      button.setAttribute('aria-pressed', String(i === current));
    });
    schedule();
  }

  function setPlaying(enabled) {
    playing = enabled;
    play.textContent = playing ? 'Pause' : 'Play';
    play.setAttribute('aria-label', playing ? 'Pause material slideshow' : 'Play material slideshow');
    position.setAttribute('aria-live', playing ? 'off' : 'polite');
    schedule();
  }

  categories.forEach(([title], index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.setAttribute('aria-controls', 'materialSlide');
    button.onclick = () => show(index);
    filters.append(button);
  });
  section.querySelector('#materialPrev').onclick = () => show(current - 1);
  section.querySelector('#materialNext').onclick = () => show(current + 1);
  play.onclick = () => setPlaying(!playing);
  motion.addEventListener('change', event => { if (event.matches) setPlaying(false); });
  document.addEventListener('visibilitychange', schedule);
  setPlaying(playing);
  show(0);
  section.hidden = false;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(slide);
})();
