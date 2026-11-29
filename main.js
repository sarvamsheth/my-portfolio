
// ── Scroll reveal (runs on whichever page is loaded) ────────────────────────
function triggerReveals() {
  // Standard reveal for generic elements
  const revObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        revObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.07 });

  document.querySelectorAll('.reveal:not(.visible)')
    .forEach(el => revObs.observe(el));

  // Project items — slide left/right halves in from sides
  const projObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('slide-in');
        projObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll(
    '.proj-slide-left:not(.slide-in), .proj-slide-right:not(.slide-in)'
  ).forEach(el => projObs.observe(el));

  // Skill boxes — staggered pop-in
  const skillObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const boxes = e.target.querySelectorAll('.skill-box:not(.pop-in)');
        boxes.forEach((box, i) => {
          setTimeout(() => box.classList.add('pop-in'), i * 70);
        });
        skillObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.skills-boxes')
    .forEach(el => skillObs.observe(el));
}

// ── Home hero intro — box rises in on page load ─────────────────────────────
function showHeroText() {
  const heroEl = document.getElementById('hero-sticky');
  if (heroEl) heroEl.classList.add('text-visible');
}

// ── Project modals (only relevant on projects.html) ─────────────────────────
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// A photo that flies from one spot on screen into the project's banner
function flyImage(src, from, fromRadius, target, done, duration) {
  const cover = document.createElement('div');
  cover.className = 'zoom-arrive';
  const start = { top: from.top + 'px', left: from.left + 'px', width: from.width + 'px', height: from.height + 'px', borderRadius: fromRadius };
  Object.assign(cover.style, start);
  const im = new Image();
  im.src = src;
  im.alt = '';
  cover.appendChild(im);
  document.body.appendChild(cover);

  const go = () => {
    // Land where the whole (uncropped) photo sits inside the banner
    const r = target.getBoundingClientRect();
    let end = { top: r.top, left: r.left, width: r.width, height: r.height }, radius = getComputedStyle(target).borderRadius;
    if (im.naturalWidth && im.naturalHeight) {
      const s = Math.min(r.width / im.naturalWidth, r.height / im.naturalHeight);
      const w = im.naturalWidth * s, h = im.naturalHeight * s;
      end = { top: r.top + (r.height - h) / 2, left: r.left + (r.width - w) / 2, width: w, height: h };
      const shown = target.querySelector('img');
      radius = shown ? getComputedStyle(shown).borderRadius : radius;
    }
    const move = cover.animate([start, {
      top: end.top + 'px', left: end.left + 'px', width: end.width + 'px', height: end.height + 'px',
      borderRadius: radius
    }], { duration: duration || 850, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' });
    move.onfinish = () => {
      if (done) done();
      cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' })
        .onfinish = () => cover.remove();
    };
  };
  (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => requestAnimationFrame(go));
  return cover;
}

// The photo for project `id` in the Projects list, if it's on screen
function listPhoto(id) {
  const link = document.querySelector('.proj-link[onclick*="\'' + id + '\'"]');
  const img = link && link.closest('.project-item') && link.closest('.project-item').querySelector('.proj-img-wrap img');
  if (!img) return null;
  const r = img.closest('.proj-img-wrap').getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight || !r.width) return null;
  return { img, rect: r, radius: getComputedStyle(img.closest('.proj-img-wrap')).borderRadius };
}

function openProject(id, opts) {
  const backdrop = document.getElementById('modal-backdrop');
  const modal = document.getElementById('modal-' + id);
  if (!backdrop || !modal) return;
  const hero = modal.querySelector('.pmod-hero-img');

  // Opened from the Projects list: the list photo flies up into the banner
  const source = !(opts && opts.noFly) && hero && !reduceMotion() ? listPhoto(id) : null;
  if (source) modal.classList.add('instant', 'flying', 'hero-hold');

  // Project page photos only download once that project is opened
  modal.querySelectorAll('img[data-src]').forEach(img => { img.src = img.dataset.src; img.removeAttribute('data-src'); });

  openProject.scrollY = window.scrollY;   // remember where the list was
  openProject.current = id;
  backdrop.classList.add('open');
  modal.classList.add('open');
  modal.scrollTop = 0;
  document.body.style.overflow = 'hidden';

  if (source) {
    modal.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease' });
    flyImage(source.img.currentSrc || source.img.src, source.rect, source.radius, hero,
      () => modal.classList.remove('hero-hold'));
    requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.remove('instant')));
  }
}

function closeProject() {
  document.querySelectorAll('.proj-modal')
    .forEach(m => m.classList.remove('open', 'flying', 'hero-hold'));
  document.body.classList.remove('arrived');

  if (/^#p\d+$/.test(location.hash)) {
    history.replaceState(null, '', location.pathname + location.search);
  }

  const backdrop = document.getElementById('modal-backdrop');
  if (backdrop) backdrop.classList.remove('open');

  document.body.style.overflow = '';

  // Back to Projects: land on the project you were looking at, not the top of the list
  const id = openProject.current;
  openProject.current = null;
  const link = id && document.querySelector('.proj-link[onclick*="\'' + id + '\'"]');
  const item = link && link.closest('.project-item');
  if (item) {
    const r = item.getBoundingClientRect();
    const inView = r.top < innerHeight * 0.8 && r.bottom > innerHeight * 0.2;
    if (!inView) {
      window.scrollTo({ top: window.scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' });
    } else if (typeof openProject.scrollY === 'number' && Math.abs(window.scrollY - openProject.scrollY) > 2) {
      window.scrollTo({ top: openProject.scrollY, behavior: 'instant' });
    }
    // make sure it's shown even if it hadn't animated in yet
    item.querySelectorAll('.proj-slide-left, .proj-slide-right').forEach(el => el.classList.add('slide-in'));
  }
}

// Clicking a project's photo in the list opens it too
document.querySelectorAll('.project-item').forEach(item => {
  const link = item.querySelector('.proj-link');
  const wrap = item.querySelector('.proj-img-wrap');
  const m = link && (link.getAttribute('onclick') || '').match(/openProject\('(p\d+)'\)/);
  if (!m || !wrap) return;
  wrap.classList.add('clickable');
  wrap.addEventListener('click', () => openProject(m[1]));
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeProject(); toggleNav(false); }
});

// ── Phone menu (☰ button, shown on small screens only) ──────────────────────
function toggleNav(force) {
  const nav = document.querySelector('nav');
  const btn = document.querySelector('.nav-toggle');
  if (!nav || !btn) return;
  const open = typeof force === 'boolean' ? force : !nav.classList.contains('nav-open');
  nav.classList.toggle('nav-open', open);
  btn.setAttribute('aria-expanded', open);
  btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}

document.addEventListener('click', e => {
  const nav = document.querySelector('nav');
  if (nav && nav.classList.contains('nav-open') && !nav.contains(e.target)) toggleNav(false);
});

// ── Home project carousel ────────────────────────────────────────────────────
// Loops forever. Every few seconds it slides to the next project (centred), only
// while it's on screen and not hovered. Dots underneath pick a project; it can
// also be dragged, swiped, scrolled with a trackpad, or moved with the arrows.
function initCarousel() {
  const track = document.querySelector('.work-track');
  if (!track) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const originals = [...track.children];
  const n = originals.length;
  if (!n) return;

  // Two extra copies so the row can loop without ever reaching an end
  for (let k = 0; k < 2; k++) {
    originals.forEach(c => {
      const copy = c.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.tabIndex = -1;
      track.appendChild(copy);
    });
  }
  track.querySelectorAll('a, img').forEach(el => el.setAttribute('draggable', 'false'));

  const HOLD = 3500;                       // ms each project stays before sliding on
  let setW = 0, step = 0, pos = 0, lastSet = -1;
  let hovering = false, dragging = false, tween = null, lastMove = performance.now();

  function measure() {
    const kids = track.children;
    setW = kids[n].offsetLeft - kids[0].offsetLeft;
    step = kids[1].offsetLeft - kids[0].offsetLeft;
  }
  const centre = () => (track.clientWidth - track.children[0].offsetWidth) / 2;
  const indexAt = p => Math.round((p + centre() - setW) / step);   // any integer
  const targetFor = k => setW + k * step - centre();
  const mod = k => ((k % n) + n) % n;

  function wrap() {
    if (pos < setW * 0.5) pos += setW;
    else if (pos > setW * 1.5) pos -= setW;
  }
  function apply() {
    wrap();
    lastSet = Math.round(pos);
    track.scrollLeft = lastSet;
    syncDots();
  }
  // Slide to project k (the copy of it closest to where we are now)
  function goTo(k, dur) {
    let t = targetFor(k);
    t = [t, t + setW, t - setW].reduce((a, b) => Math.abs(b - pos) < Math.abs(a - pos) ? b : a);
    tween = { dist: t - pos, done: 0, t0: performance.now(), dur: reduce ? 1 : (dur || 750) };
    lastMove = performance.now();
  }

  // Dots under the row: one per project, the current one drawn as a pill
  const dots = document.createElement('div');
  dots.className = 'work-dots';
  dots.setAttribute('role', 'group');
  dots.setAttribute('aria-label', 'Choose a project');
  originals.forEach((card, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'work-dot';
    const name = card.querySelector('.work-name');
    b.setAttribute('aria-label', 'Show ' + (name ? name.textContent : 'project ' + (i + 1)));
    b.addEventListener('click', () => {
      const k = indexAt(pos);
      let d = mod(i - k);
      if (d > n / 2) d -= n;
      goTo(k + d);
    });
    dots.appendChild(b);
  });
  track.after(dots);
  let shown = -1;
  function syncDots() {
    const i = mod(indexAt(pos));
    if (i === shown) return;
    shown = i;
    [...dots.children].forEach((b, j) => {
      b.classList.toggle('active', j === i);
      if (j === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }

  measure();
  pos = targetFor(0);
  apply();

  // Someone scrolled it themselves (trackpad, swipe, keyboard focus): follow,
  // then settle on the nearest project once they stop
  let settle;
  track.addEventListener('scroll', () => {
    if (Math.abs(track.scrollLeft - lastSet) <= 2) return;
    pos = track.scrollLeft;
    tween = null;
    lastMove = performance.now();
    if (pos < setW * 0.5 || pos > setW * 1.5) apply();
    else { lastSet = track.scrollLeft; syncDots(); }
    clearTimeout(settle);
    settle = setTimeout(() => { if (!dragging) goTo(indexAt(pos), 450); }, 180);
  }, { passive: true });

  // Pause while the mouse is over it
  track.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hovering = true; });
  track.addEventListener('pointerleave', () => { hovering = false; lastMove = performance.now(); });

  // Drag with the mouse
  let startX = 0, startPos = 0, moved = false;
  track.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    dragging = true; moved = false; tween = null;
    startX = e.clientX; startPos = pos;
  });
  window.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 5) { moved = true; track.classList.add('dragging'); }
    if (moved) { pos = startPos - dx; apply(); }
  });
  window.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove('dragging');
    if (moved) {
      goTo(indexAt(pos), 450);           // settle on the nearest project
      // A drag shouldn't count as clicking the project underneath
      track.addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true, once: true });
      setTimeout(() => { moved = false; }, 0);
    }
  });

  // Arrow buttons: one project at a time
  document.querySelectorAll('.work-arrow').forEach(btn => btn.addEventListener('click', () => {
    goTo(indexAt(pos) + Number(btn.dataset.dir));
  }));

  // Only advance while the row is actually on screen
  let onScreen = false;
  new IntersectionObserver(es => {
    onScreen = es[0].isIntersecting;
    if (onScreen) lastMove = performance.now();   // give the first project its full turn
  }, { threshold: 0.35 }).observe(track);

  // Animation loop
  function frame(now) {
    if (tween) {
      const k = Math.min((now - tween.t0) / tween.dur, 1);
      const want = tween.dist * (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2); // ease in-out
      pos += want - tween.done;
      tween.done = want;
      apply();
      if (k >= 1) { tween = null; lastMove = now; }
    } else if (!reduce && onScreen && !hovering && !dragging && now - lastMove > HOLD) {
      goTo(indexAt(pos) + 1);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.addEventListener('resize', () => {
    const i = indexAt(pos);
    measure();
    pos = targetFor(mod(i));
    apply();
  });
}

// Clicking a project photo grows it to fill the screen, then opens that
// project (projects.html#p0 etc.), where the photo carries on into place.
// Where a project's photo sits on its project page (mirrors the .pmod-hero-img styles)
function bannerSpot(nw, nh) {
  const phone = innerWidth <= 600;
  const clamp = (lo, v, hi) => Math.max(lo, Math.min(v, hi));
  const boxW = phone ? innerWidth - 38.4 : Math.min(1180, innerWidth - 80);
  const boxH = phone ? clamp(190, innerHeight * 0.30, 300) : clamp(220, innerHeight * 0.44, 500);
  const boxTop = 60 + (phone ? 16 : 24);
  const s = Math.min(boxW / nw, boxH / nh);
  const w = nw * s, h = nh * s;
  return { top: boxTop + (boxH - h) / 2, left: (innerWidth - w) / 2, width: w, height: h };
}

// Clicking a home project photo grows it straight into the spot it takes on the
// project page; the rest of the home page fades away, then the project opens.
document.addEventListener('click', e => {
  const card = e.target.closest && e.target.closest('.work-card');
  if (!card || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const img = card.querySelector('img');
  if (!img || !img.naturalWidth || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  e.preventDefault();

  const spot = bannerSpot(img.naturalWidth, img.naturalHeight);
  try {
    sessionStorage.setItem('pf-zoom', img.getAttribute('src'));
    sessionStorage.setItem('pf-zoom-rect', JSON.stringify(spot));
  } catch (err) {}

  const r = card.querySelector('.work-img').getBoundingClientRect();
  const zoom = document.createElement('div');
  zoom.className = 'page-zoom';
  Object.assign(zoom.style, {
    top: r.top + 'px', left: r.left + 'px', width: r.width + 'px', height: r.height + 'px'
  });
  zoom.appendChild(img.cloneNode());
  document.body.appendChild(zoom);
  document.body.classList.add('leaving');

  requestAnimationFrame(() => requestAnimationFrame(() => {
    Object.assign(zoom.style, {
      top: spot.top + 'px', left: spot.left + 'px', width: spot.width + 'px', height: spot.height + 'px',
      borderRadius: '16px'
    });
  }));
  setTimeout(() => { location.href = card.href; }, 720);
});

// Coming back with the browser's Back button: clear the zoom overlay
window.addEventListener('pageshow', () => {
  document.querySelectorAll('.page-zoom').forEach(z => z.remove());
  document.body.classList.remove('leaving');
});

// Projects page opened from a home photo (projects.html#p2): the full-screen
// photo moves up into the project's banner, then the text animates in.
function openFromHash() {
  const root = document.documentElement;
  const m = location.hash.match(/^#(p\d+)$/);
  const modal = m && document.getElementById('modal-' + m[1]);
  let src = null;
  try { src = sessionStorage.getItem('pf-zoom'); sessionStorage.removeItem('pf-zoom'); } catch (e) {}

  const release = () => { root.classList.remove('arriving'); root.style.background = ''; };
  if (!modal) { release(); return; }

  modal.classList.add('instant');
  const hero = modal.querySelector('.pmod-hero-img');
  const animated = src && hero && !reduceMotion();

  if (animated) {
    document.body.classList.add('arrived');
    modal.classList.add('hero-hold');
  }
  openProject(m[1], { noFly: true });

  if (!animated) {
    release();
    requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.remove('instant')));
    return;
  }

  // Pick the photo up exactly where the home page left it, then settle it into the banner
  let from = null;
  try { from = JSON.parse(sessionStorage.getItem('pf-zoom-rect') || 'null'); sessionStorage.removeItem('pf-zoom-rect'); } catch (e) {}
  const fromRadius = from ? '16px' : '0px';
  if (!from) from = { top: 0, left: 0, width: innerWidth, height: innerHeight };
  flyImage(src, from, fromRadius, hero,
    () => modal.classList.remove('hero-hold', 'instant'), 450);
  release();
}

// ── Mouse tracking for the soft background light, card tilt and spotlight ─────
(function () {
  const root = document.documentElement;
  const TILT = '.proj-img-wrap, .skill-box, .tl-img-item, .about-row-img, .contact-channel, .avail-card';
  document.addEventListener('pointermove', e => {
    root.style.setProperty('--mx', (e.clientX / innerWidth).toFixed(3));
    root.style.setProperty('--my', (e.clientY / innerHeight).toFixed(3));
    const el = e.target.closest && e.target.closest(TILT);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--px', (x * 100).toFixed(1) + '%');
    el.style.setProperty('--py', (y * 100).toFixed(1) + '%');
    // (3D tilt removed: cards now lift 2px instead; --rx/--ry stay at 0deg)
  }, { passive: true });
  document.addEventListener('pointerout', e => {
    const el = e.target.closest && e.target.closest(TILT);
    if (el && !el.contains(e.relatedTarget)) {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    }
  });
})();

// ── Experience video: show it once the file loads, otherwise keep the placeholder ──
document.querySelectorAll('.tl-video video').forEach(v => {
  const box = v.closest('.tl-video');

  // Only download and play the video once it's near the screen (keeps the page fast)
  if (v.hasAttribute('data-autoplay') && 'IntersectionObserver' in window) {
    let started = false;
    new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting && !started) { started = true; v.preload = 'auto'; v.play().catch(() => {}); }
        else if (!e.isIntersecting && started && !v.paused) v.pause();
        else if (e.isIntersecting && started && v.paused && !box.classList.contains('user-paused')) v.play().catch(() => {});
      });
    }, { rootMargin: '200px 0px' }).observe(v);
  }
  const show = () => box.classList.add('has-video');
  if (v.readyState >= 2) show();
  else v.addEventListener('loadeddata', show, { once: true });

  // Mini player: play/pause, drag to scrub, time
  const btn = box.querySelector('.vp-play');
  const seek = box.querySelector('.vp-seek');
  const time = box.querySelector('.vp-time');
  if (!btn || !seek) return;
  const fmt = t => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  let scrubbing = false, wasPlaying = false;

  const syncButton = () => {
    box.classList.toggle('paused', v.paused);
    btn.setAttribute('aria-label', v.paused ? 'Play video' : 'Pause video');
  };
  const syncBar = () => {
    if (!scrubbing && v.duration) {
      const f = v.currentTime / v.duration;
      seek.value = Math.round(f * 1000);
      seek.style.setProperty('--p', (f * 100).toFixed(2) + '%');
    }
    time.textContent = fmt(v.currentTime);
  };
  const tick = () => { syncBar(); if (!v.paused) requestAnimationFrame(tick); };

  btn.addEventListener('click', e => { e.stopPropagation(); if (v.paused) { box.classList.remove('user-paused'); v.play(); } else { box.classList.add('user-paused'); v.pause(); } });
  v.addEventListener('play', () => { syncButton(); requestAnimationFrame(tick); });
  v.addEventListener('pause', () => { syncButton(); syncBar(); });
  v.addEventListener('timeupdate', syncBar);
  v.addEventListener('loadedmetadata', syncBar);

  seek.addEventListener('input', () => {
    if (!scrubbing) { scrubbing = true; wasPlaying = !v.paused; v.pause(); }
    const f = seek.value / 1000;
    seek.style.setProperty('--p', (f * 100).toFixed(2) + '%');
    if (v.duration) v.currentTime = f * v.duration;
    time.textContent = fmt(v.currentTime);
  });
  seek.addEventListener('change', () => {
    scrubbing = false;
    if (wasPlaying) v.play();
  });

  // Phones/tablets (no hover): a tap shows the player for a few seconds
  let hideTimer;
  box.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    box.classList.add('show-controls');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => box.classList.remove('show-controls'), 3500);
  });

  syncButton();
});

// ── Init ─────────────────────────────────────────────────────────────────────
openFromHash();
initCarousel();

setTimeout(() => {
  document.querySelectorAll('.page')
    .forEach(p => p.classList.add('page-entering'));

  triggerReveals();
  setTimeout(showHeroText, 350);

  // Show scroll hint after hero image loads (home page only)
  const hint = document.getElementById('hero-scroll-hint');

  if (hint) {
    setTimeout(() => {
      hint.classList.add('hint-show');
    }, 1600);
  }
}, 50);

// ── Experience timeline: the line fills as you scroll through it, and each
//    role's dot lights up (with one ping) as the line reaches it ──
(function () {
  const tl = document.querySelector('.timeline');
  if (!tl) return;
  const bar = document.createElement('div');
  bar.className = 'tl-progress';
  tl.prepend(bar);
  const items = [...tl.querySelectorAll('.timeline-item')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function update() {
    const r = tl.getBoundingClientRect();
    const fill = reduce ? r.height : Math.max(0, Math.min(r.height, innerHeight * 0.6 - r.top));
    bar.style.height = fill + 'px';
    items.forEach(it => {
      const dotY = it.getBoundingClientRect().top - r.top + 12;
      it.classList.toggle('lit', fill >= dotY);
    });
  }
  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  }, { passive: true });
  addEventListener('resize', update);
  update();
})();
