// Home page only: hero number count-up, Starship film moment, video control.
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = t => 1 - Math.pow(1 - t, 3);

  // ── Hero numbers count up once, after the headline has risen in ──
  const nums = document.querySelectorAll('.hx-stats [data-count]');
  if (!reduce) {
    // most numbers count up from 0; the FRC ranking counts down from 3,290 to 146
    const from = el => +(el.dataset.from || 0);
    nums.forEach(el => { el.textContent = from(el).toLocaleString('en-US'); });
    setTimeout(() => {
      const start = performance.now(), dur = 1400;
      (function tick(now) {
        const k = ease(Math.min(1, (now - start) / dur));
        nums.forEach(el => {
          const f = from(el), to = +el.dataset.count;
          el.textContent = Math.round(f + (to - f) * k).toLocaleString('en-US');
        });
        if (k < 1) requestAnimationFrame(tick);
      })(start);
    }, 900);
  }

  // ── Starship: the frame opens to full screen while you scroll its section ──
  const film = document.querySelector('.film');
  if (!film) return;
  const frame = film.querySelector('.film-frame');
  const video = film.querySelector('video');
  const pauseBtn = film.querySelector('.film-pause');

  function layout() {
    if (reduce) { film.classList.add('is-open'); return; }
    const r = film.getBoundingClientRect();
    const travel = film.offsetHeight - innerHeight;           // scroll distance while pinned
    const p = Math.min(1, Math.max(0, -r.top / (travel * 0.75))); // fully open at 75% of the way
    const k = ease(p);
    const phone = innerWidth <= 640;
    const gut = innerWidth <= 520 ? 19 : innerWidth <= 860 ? 24 : 56;
    const top = (phone ? 34 : 38) * innerHeight / 100;
    const bottom = (phone ? 5 : 6) * innerHeight / 100;
    const rad = (phone ? 16 : 20) * (1 - k);
    frame.style.clipPath =
      `inset(${top * (1 - k)}px ${gut * (1 - k)}px ${bottom * (1 - k)}px ${gut * (1 - k)}px round ${rad}px)`;
    film.classList.toggle('is-open', k > 0.82);
    film.classList.toggle('head-light', k > 0.5);
  }
  let queued = false;
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; layout(); }); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  layout();

  // Wide screens get the 1080p cut (cut from the 4K original); phones keep the lighter 720p file
  if (innerWidth > 700 && video.dataset.hd) video.src = video.dataset.hd;

  // ── Video: load and play only near the screen; the button pauses it for good ──
  let userPaused = false, started = false;
  const sync = () => {
    film.classList.toggle('paused', video.paused);
    pauseBtn.setAttribute('aria-label', video.paused ? 'Play video' : 'Pause video');
  };
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  pauseBtn.addEventListener('click', () => {
    if (video.paused) { userPaused = false; video.play().catch(() => {}); }
    else { userPaused = true; video.pause(); }
  });
  if (reduce) { userPaused = true; sync(); }

  // Seek bar + time: drag to scrub back through the launch
  const seek = film.querySelector('.film-seek');
  const time = film.querySelector('.film-time');
  const fmt = t => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  let scrubbing = false, wasPlaying = false;
  const syncBar = () => {
    if (!video.duration) return;
    if (!scrubbing) {
      const f = video.currentTime / video.duration;
      seek.value = Math.round(f * 1000);
      seek.style.setProperty('--p', (f * 100).toFixed(2) + '%');
    }
    time.textContent = fmt(video.currentTime) + ' / ' + fmt(video.duration);
  };
  video.addEventListener('timeupdate', syncBar);
  video.addEventListener('loadedmetadata', syncBar);
  seek.addEventListener('input', () => {
    if (!scrubbing) { scrubbing = true; wasPlaying = !video.paused; video.pause(); }
    if (video.preload !== 'auto') { video.preload = 'auto'; started = true; }
    const f = seek.value / 1000;
    seek.style.setProperty('--p', (f * 100).toFixed(2) + '%');
    if (video.duration) video.currentTime = f * video.duration;
    syncBar();
  });
  // Phones (no hover): a tap on the video shows the player for a few seconds
  let hideTimer;
  frame.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    frame.classList.add('show-controls');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => frame.classList.remove('show-controls'), 3500);
  });
  seek.addEventListener('change', () => {
    scrubbing = false;
    if (wasPlaying) video.play().catch(() => {});
  });
  new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        if (!started) { started = true; video.preload = 'auto'; }
        if (!userPaused) video.play().catch(() => {});
      } else if (!video.paused) video.pause();
    });
  }, { rootMargin: '150px 0px' }).observe(frame);
  sync();
})();
