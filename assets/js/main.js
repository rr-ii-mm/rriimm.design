// Image sliders: one frame per work; click the right half for the next image, left half for the previous.
// Hovering the frame shows "current / total" next to the cursor.
document.querySelectorAll('[data-slider]').forEach((slider) => {
  const imgs = [...slider.querySelectorAll('.slider__img')];
  let index = 0;

  const count = document.createElement('span');
  count.className = 'slider__count';
  count.setAttribute('aria-live', 'polite');
  slider.append(count);

  const render = () => { count.textContent = `${index + 1} / ${imgs.length}`; };
  render();

  // frame takes the proportions of the first image
  const first = imgs[0];
  const setRatio = () => {
    if (first.naturalWidth) slider.style.aspectRatio = `${first.naturalWidth} / ${first.naturalHeight}`;
  };
  first.complete ? setRatio() : first.addEventListener('load', setRatio, { once: true });

  const show = (next) => {
    imgs[index].classList.remove('is-active');
    index = (next + imgs.length) % imgs.length;
    imgs[index].classList.add('is-active');
    render();
  };

  slider.querySelector('.slider__nav--next').addEventListener('click', () => show(index + 1));
  slider.querySelector('.slider__nav--prev').addEventListener('click', () => show(index - 1));

  // counter follows the pointer
  slider.addEventListener('pointermove', (e) => {
    const r = slider.getBoundingClientRect();
    count.style.left = `${e.clientX - r.left}px`;
    count.style.top = `${e.clientY - r.top}px`;
  });
});

// Mobile tabs: show one column at a time.
const tabs = [...document.querySelectorAll('.tabs__btn')];
tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      document.getElementById(t.dataset.tab).classList.toggle('is-active', on);
    });
    window.scrollTo(0, 0);
  });
});

// Kor / Eng: switches the profile text, project descriptions and credit names together.
// The page starts in English (class="lang-en" on <html>).
const setLang = (lang) => {
  const root = document.documentElement;
  root.classList.remove('lang-ko', 'lang-en');
  root.classList.add(`lang-${lang}`);
  document.querySelectorAll('[data-set-lang]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.setLang === lang));
  });
};
setLang(document.documentElement.classList.contains('lang-ko') ? 'ko' : 'en');
document.querySelectorAll('[data-set-lang]').forEach((btn) => {
  btn.addEventListener('click', () => setLang(btn.dataset.setLang));
});

// Desktop: drag a column divider to resize the two columns beside it.
// Widths are remembered in localStorage; double-click a divider to reset them.
(() => {
  const page = document.querySelector('.page');
  const cols = [...page.querySelectorAll(':scope > .col')];
  const handles = [...page.querySelectorAll('[data-resizer]')];
  const MIN = 320;                    // narrowest a column may get (px)
  const KEY = 'rriimm-col-widths';
  let fr = [1, 1, 1];

  const apply = () => {
    fr.forEach((v, i) => page.style.setProperty(`--c${i + 1}`, `${v}fr`));
    place();
  };

  // put each handle on the left edge of the column after it
  const place = () => {
    const left = page.getBoundingClientRect().left;
    handles.forEach((h, i) => {
      h.style.left = `${cols[i + 1].getBoundingClientRect().left - left}px`;
    });
  };

  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved) && saved.length === 3 && saved.every((n) => n > 0)) fr = saved;
  } catch (e) { /* ignore */ }
  apply();

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(fr)); } catch (e) { /* ignore */ } };

  // move the boundary between column i and i+1 by dx pixels
  const resize = (i, startPx, dx) => {
    const pair = startPx[i] + startPx[i + 1];
    const a = Math.min(Math.max(startPx[i] + dx, MIN), pair - MIN);
    const total = startPx.reduce((s, v) => s + v, 0);
    const px = [...startPx];
    px[i] = a;
    px[i + 1] = pair - a;
    fr = px.map((v) => (v / total) * 3);
    apply();
  };

  handles.forEach((h, i) => {
    h.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      h.setPointerCapture(e.pointerId);
      const startX = e.clientX;
      const startPx = cols.map((c) => c.getBoundingClientRect().width);
      h.classList.add('is-dragging');
      document.body.classList.add('is-resizing');

      const move = (ev) => resize(i, startPx, ev.clientX - startX);
      const up = () => {
        h.classList.remove('is-dragging');
        document.body.classList.remove('is-resizing');
        h.removeEventListener('pointermove', move);
        save();
      };
      h.addEventListener('pointermove', move);
      h.addEventListener('pointerup', up, { once: true });
      h.addEventListener('pointercancel', up, { once: true });
    });

    // keyboard: arrow keys move the divider
    h.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const startPx = cols.map((c) => c.getBoundingClientRect().width);
      resize(i, startPx, e.key === 'ArrowLeft' ? -24 : 24);
      save();
    });

    h.addEventListener('dblclick', () => {
      fr = [1, 1, 1];
      apply();
      save();
    });
  });

  window.addEventListener('resize', place);
  document.fonts && document.fonts.ready.then(place);
})();
