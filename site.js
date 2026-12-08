// Enable scroll reveals only with JS
document.documentElement.classList.add('js');
const reveals = document.querySelectorAll('.reveal');
if (reveals.length) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  reveals.forEach((el) => io.observe(el));
}

// Nav: the logo joins the bar once the hero print has scrolled away
const nav = document.querySelector('.nav');
const hero = document.querySelector('.hero');
if (nav) {
  let ticking = false;
  const sync = () => {
    nav.classList.toggle('is-raised', window.scrollY > 60);
    nav.classList.toggle('at-top', !!hero && window.scrollY < hero.offsetHeight * 0.45);
    ticking = false;
  };
  sync();
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(sync); ticking = true; }
  }, { passive: true });
}

// Phone menu: a drawer from the right. Closes on the overlay, a link, the Close button or Escape.
const toggle = document.querySelector('.nav-toggle');
const drawer = document.querySelector('.drawer');
if (toggle && drawer) {
  const root = document.documentElement;
  const overlay = document.querySelector('.drawer-overlay');
  const closeBtn = drawer.querySelector('.drawer-close');
  drawer.inert = true;
  const setOpen = (open, refocus = true) => {
    root.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    drawer.inert = !open;
    if (open) closeBtn.focus(); else if (refocus) toggle.focus();
  };
  toggle.addEventListener('click', () => setOpen(true));
  closeBtn.addEventListener('click', () => setOpen(false));
  if (overlay) overlay.addEventListener('click', () => setOpen(false));
  drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false, false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) setOpen(false); });
  window.matchMedia('(min-width: 60.01rem)').addEventListener('change', (e) => { if (e.matches && root.classList.contains('menu-open')) setOpen(false, false); });
}

// Questions: filter by subject and search
const faqItems = [...document.querySelectorAll('.faq-item')];
const faqFilters = [...document.querySelectorAll('[data-faq-filter]')];
const faqSearch = document.querySelector('#faq-search');
const faqEmpty = document.querySelector('.faq-empty');
if (faqItems.length && faqSearch) {
  let group = 'all';
  const apply = () => {
    const q = faqSearch.value.trim().toLowerCase();
    let shown = 0;
    faqItems.forEach((item) => {
      const ok = (group === 'all' || item.dataset.faq === group) && (!q || item.textContent.toLowerCase().includes(q));
      item.hidden = !ok;
      if (ok) shown += 1;
    });
    faqEmpty.hidden = shown > 0;
  };
  faqFilters.forEach((btn) => btn.addEventListener('click', () => {
    group = btn.dataset.faqFilter;
    faqFilters.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    apply();
  }));
  faqSearch.addEventListener('input', apply);
}

// A brief written on one page is carried to the request form on another
const handoff = {
  key: 'hoc-brief',
  set(value) { const v = JSON.stringify(value); try { sessionStorage.setItem(this.key, v); } catch (e) {} window.name = this.key + ':' + v; },
  take() {
    let v = null;
    try { v = sessionStorage.getItem(this.key); sessionStorage.removeItem(this.key); } catch (e) {}
    if (window.name.indexOf(this.key + ':') === 0) { if (!v) v = window.name.slice(this.key.length + 1); window.name = ''; }
    try { return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
};
const carried = document.querySelector('#details') ? handoff.take() : null;
if (carried) {
  const details = document.querySelector('#details');
  const project = document.querySelector('#project');
  details.value = carried.brief;
  if (project && carried.project) project.value = carried.project;
}

// Quote builder: the choices become a brief and fill the request form
const qb = document.querySelector('#quote-builder');
if (qb) {
  const labels = { 'qb-what': 'Build', 'qb-size': 'Size', 'qb-wood': 'Wood', 'qb-finish': 'Finish', 'qb-where': 'Going to', 'qb-when': 'Timing' };
  const linesEl = document.querySelector('#qb-lines');
  const emptyEl = document.querySelector('#qb-empty');
  const picks = () => Object.keys(labels).map((name) => [labels[name], qb.querySelector('input[name="' + name + '"]:checked')]).filter(([, input]) => input);
  qb.addEventListener('change', () => {
    const chosen = picks();
    linesEl.replaceChildren(...chosen.map(([label, input]) => {
      const li = document.createElement('li');
      const key = document.createElement('span');
      key.textContent = label;
      li.append(key, document.createTextNode(input.value));
      return li;
    }));
    emptyEl.hidden = chosen.length > 0;
  });
  document.querySelector('#qb-apply').addEventListener('click', () => {
    const chosen = picks();
    const details = document.querySelector('#details');
    const project = document.querySelector('#project');
    if (chosen.length && details) {
      const brief = chosen.map(([label, input]) => label + ': ' + input.value).join('\n');
      details.value = details.value.trim() ? details.value.trim() + '\n\n' + brief : brief;
    }
    const what = qb.querySelector('input[name="qb-what"]:checked');
    if (what && project) project.value = what.dataset.project;
    document.querySelector('#consult').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const first = document.querySelector('#name');
    if (first) first.focus({ preventScroll: true });
  });
}

// Cat quiz: one question at a time, scored into a build to start from
const cq = document.querySelector('#cq');
if (cq) {
  const builds = {
    tree: ['A floor-to-ceiling cat tree', 'img/cat-tree-tall.jpg', 'Height, scratching and a lookout in one piece of furniture.'],
    wall: ['A climbing wall', 'img/cat-wall.jpg', 'Shelves, bridges and steps that turn a bare wall into their territory.'],
    house: ['A cat house', 'img/cat-house.jpg', 'A quiet, enclosed place of their own that sits in the room like furniture.'],
    litter: ['A litter enclosure', 'img/cat-litter.jpg', 'The box disappears into a cabinet that matches your room.'],
    catio: ['A catio', 'img/catio.jpg', 'Fresh air, birds and sun, with no risk of them wandering off.'],
    perch: ['Perches and wall shelves', 'img/cat-perch.jpg', 'The best seats in the house, placed where your cats already want to be.']
  };
  const stepEls = [...cq.querySelectorAll('.quiz-step')];
  const result = cq.querySelector('#cq-result');
  const next = cq.querySelector('#cq-next');
  const back = cq.querySelector('#cq-back');
  const progress = cq.querySelector('#cq-progress');
  const bar = cq.querySelector('#cq-bar');
  const names = cq.querySelector('#cq-names');
  let at = 0;
  let brief = '';
  const checked = () => [...cq.querySelectorAll('input:checked')];
  const show = (move) => {
    const done = at >= stepEls.length;
    stepEls.forEach((el, i) => { el.hidden = i !== at; });
    result.hidden = !done;
    back.hidden = at === 0;
    back.textContent = done ? 'Start over' : 'Back';
    next.textContent = done ? 'Send this to Tom' : at === stepEls.length - 1 ? 'See my build' : 'Next';
    progress.textContent = done ? 'Where we would start' : 'Question ' + (at + 1) + ' of ' + stepEls.length;
    bar.style.transform = 'scaleX(' + Math.min(at, stepEls.length) / stepEls.length + ')';
    if (!move) return;
    const target = done ? cq.querySelector('#cq-pick') : stepEls[at].querySelector('input');
    if (target) target.focus({ preventScroll: true });
  };
  const score = () => {
    const totals = {};
    const features = [];
    checked().forEach((input) => {
      (input.dataset.score || '').split(',').filter(Boolean).forEach((pair) => {
        const [key, pts] = pair.split(':');
        totals[key] = (totals[key] || 0) + Number(pts);
      });
      if (input.dataset.feature && !features.includes(input.dataset.feature)) features.push(input.dataset.feature);
    });
    const key = Object.keys(builds).reduce((best, k) => ((totals[k] || 0) > (totals[best] || 0) ? k : best), 'tree');
    const [title, src, why] = builds[key];
    const who = names.value.trim();
    cq.querySelector('#cq-pick').textContent = who ? title + ' for ' + who : title;
    cq.querySelector('#cq-why').textContent = why;
    const img = cq.querySelector('#cq-img');
    img.src = src;
    img.alt = title + ', a design concept';
    cq.querySelector('#cq-features').replaceChildren(...features.slice(0, 4).map((text) => {
      const li = document.createElement('li');
      li.textContent = text;
      return li;
    }));
    const lines = stepEls.map((el) => {
      const picks = [...el.querySelectorAll('input:checked')].map((input) => input.value);
      return picks.length ? el.dataset.label + ': ' + picks.join(', ') : '';
    }).filter(Boolean);
    if (who) lines.push('Names: ' + who);
    lines.push('Suggested start: ' + title);
    if (features.length) lines.push('Built in: ' + features.slice(0, 4).join('; '));
    brief = 'Cat quiz\n' + lines.join('\n');
  };
  const advance = () => {
    if (at >= stepEls.length) {
      const details = document.querySelector('#details');
      const project = document.querySelector('#project');
      if (!details) { handoff.set({ brief: brief, project: 'cat' }); window.location.href = 'inquiries.html#consult'; return; }
      details.value = details.value.trim() ? details.value.trim() + '\n\n' + brief : brief;
      if (project) project.value = 'cat';
      document.querySelector('#consult').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      const first = document.querySelector('#name');
      if (first) first.focus({ preventScroll: true });
      return;
    }
    at += 1;
    if (at >= stepEls.length) score();
    show(true);
  };
  next.addEventListener('click', advance);
  names.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); advance(); } });
  back.addEventListener('click', () => {
    if (at >= stepEls.length) { checked().forEach((input) => { input.checked = false; }); names.value = ''; at = 0; } else { at -= 1; }
    show(true);
  });
  show(false);
}

// Looping video: stops off screen and under reduced motion, and carries a pause control
document.querySelectorAll('[data-loop-toggle]').forEach((btn) => {
  const video = btn.parentElement.querySelector('video');
  if (!video) return;
  const s = { seen: false, held: matchMedia('(prefers-reduced-motion: reduce)').matches };
  const run = () => {
    if (s.seen && !s.held) video.play().catch(() => {}); else video.pause();
    btn.textContent = s.held ? 'Play video' : 'Pause video';
  };
  btn.addEventListener('click', () => { s.held = !s.held; run(); });
  new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; run(); }).observe(video);
});

// Form handling
document.querySelectorAll('form[data-endpoint]').forEach((form) => {
  const help = form.querySelector('[aria-live]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const inputs = form.querySelectorAll('[required]');
    let valid = true;
    inputs.forEach((input) => {
      const ok = input.checkValidity();
      input.toggleAttribute('aria-invalid', !ok);
      if (!ok) valid = false;
    });
    if (!valid) { help.textContent = 'Please fill in the required fields.'; return; }
    if (!form.dataset.endpoint) { help.textContent = 'Form not connected yet. Call or email to book.'; return; }
    const btn = form.querySelector('button[type="submit"]');
    btn.setAttribute('aria-busy', 'true'); btn.disabled = true;
    fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form) })
      .then((r) => { help.textContent = r.ok ? 'Sent. Tom will reach out within one business day.' : 'That did not go through. Try again or call directly.'; })
      .catch(() => { help.textContent = 'That did not go through. Try again or call directly.'; })
      .finally(() => { btn.removeAttribute('aria-busy'); btn.disabled = false; });
  });
});


// The cut: draw the red shaving out when it comes into view
const shavings = document.querySelectorAll('.flourish');
if (shavings.length) {
  const cut = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); cut.unobserve(entry.target); }
    });
  }, { threshold: 0.4 });
  shavings.forEach((el) => cut.observe(el));
}

// Hero film: the still shows first; the loop is fetched after the page has loaded, and not at all on reduced motion or data saver
const film = document.querySelector('.hero-video');
if (film && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData)) {
  const startFilm = () => {
    film.src = window.matchMedia('(max-width: 40rem)').matches ? film.dataset.srcSmall : film.dataset.src;
    film.addEventListener('playing', () => film.classList.add('is-playing'), { once: true });
    film.play().catch(() => {});
  };
  if (document.readyState === 'complete') startFilm(); else window.addEventListener('load', startFilm, { once: true });
}

// The seam: the shaving on each section break is cut as the break scrolls into view
const seams = document.querySelectorAll('.band');
if (seams.length) {
  const seam = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('cut'); seam.unobserve(entry.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  seams.forEach((el) => seam.observe(el));
}
