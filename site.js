{
  document.documentElement.classList.add('js');

  // YouTube video IDs. Paste the part after "watch?v=" (unlisted videos work too).
  // With an ID, the frame becomes a play button that opens a large player, and its YouTube link shows.
  // Without one, the frame keeps its still (or a placeholder) with "Video coming soon", and the link stays hidden.
  const VIDEOS = {
    bodycam: 'OatZGNegVo0',
    rifle_breakdown: '',   // Rifle MetaSound breakdown (narrated), linked under the Military FPS card
    convergence: 'X-BM6q93GEs',
    yashika: 'WGdpYryIj4E',
    vo: '2EoqZA6DSM8'
  };

  // Large player: the iframe is created on open and removed on close, so nothing plays in the background.
  const dialog = document.querySelector('.player');
  const frame = dialog && dialog.querySelector('.player-frame');
  const openPlayer = (id, title) => {
    if (!dialog || !dialog.showModal) {
      window.open('https://www.youtube.com/watch?v=' + encodeURIComponent(id), '_blank', 'noopener');
      return;
    }
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0';
    f.title = title;
    f.allow = 'autoplay; accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.allowFullscreen = true;
    frame.replaceChildren(f);
    dialog.querySelector('.player-title').textContent = title;
    dialog.showModal();
  };
  if (dialog) {
    dialog.querySelector('.player-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => frame.replaceChildren());
  }

  for (const box of document.querySelectorAll('.video[data-video]')) {
    const id = VIDEOS[box.dataset.video];
    const title = box.dataset.title || 'Video';
    const still = box.querySelector('img');
    if (!id) {
      if (!still) box.classList.add('empty');
      const soon = document.createElement('span');
      soon.className = 'soon';
      soon.textContent = 'Video coming soon';
      box.appendChild(soon);
      continue;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'open';
    btn.setAttribute('aria-label', 'Play video: ' + title);
    const img = still || Object.assign(document.createElement('img'), {
      src: 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/hqdefault.jpg', alt: '', loading: 'lazy'
    });
    img.alt = '';
    const play = document.createElement('span');
    play.className = 'play';
    play.setAttribute('aria-hidden', 'true');
    btn.append(img, play);
    btn.addEventListener('click', () => openPlayer(id, title));
    box.replaceChildren(btn);
  }

  const hint = document.querySelector('.play-hint');
  if (hint && Object.values(VIDEOS).some(Boolean)) hint.hidden = false;

  for (const link of document.querySelectorAll('.yt-link[data-video]')) {
    const id = VIDEOS[link.dataset.video];
    if (id) link.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(id);
    else link.hidden = true;
  }

  // Resume links stay hidden until resume.pdf sits next to index.html.
  fetch('resume.pdf', { method: 'HEAD' }).then(r => {
    if (!r.ok) for (const a of document.querySelectorAll('a[href="resume.pdf"]')) a.hidden = true;
  }).catch(() => {});

  // Header turns into a glass bar once the page scrolls.
  const top = document.querySelector('.top');
  const onScroll = () => top.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Hero waveform: bars with a speech-like envelope and staggered timing.
  const wave = document.querySelector('.wave');
  if (wave) {
    const n = innerWidth < 600 ? 48 : 96;
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1);
      const env = 0.25 + 0.75 * Math.abs(Math.sin(x * Math.PI * 3.2) * Math.sin(x * Math.PI));
      const bar = document.createElement('i');
      bar.style.setProperty('--h', Math.round(18 + env * 82 * (0.7 + 0.3 * Math.sin(i * 1.7))) + '%');
      bar.style.setProperty('--d', (-(i * 0.13) % 1.6).toFixed(2) + 's');
      wave.appendChild(bar);
    }
  }

  // Games slider: < > move one card at a time; buttons dim at either end and sit level with the key art.
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const slider of document.querySelectorAll('.slider:not(.loop)')) {
    const track = slider.querySelector('.jobs');
    const prev = slider.querySelector('.slide-btn.prev');
    const next = slider.querySelector('.slide-btn.next');
    const step = () => {
      const card = track.firstElementChild;
      return card.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max - 2;
      const art = track.querySelector('.art');
      if (art) {
        const a = art.getBoundingClientRect(), s = slider.getBoundingClientRect();
        slider.style.setProperty('--arrow-y', Math.round(a.top - s.top + a.height / 2) + 'px');
      }
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
    track.addEventListener('scroll', update, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(track);
    addEventListener('load', update);
    update();
  }

  // Selected Work carousel: < > or a swipe moves one card, and it loops. The card that leaves one end is moved
  // to the other end of the track, so there are no duplicates. Cards outside the view are inert.
  for (const slider of document.querySelectorAll('.slider.loop')) {
    const view = slider.querySelector('.cards-view');
    const track = slider.querySelector('.cards');
    const gap = () => parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = () => track.firstElementChild.getBoundingClientRect().width + gap();
    let settle = null;
    const update = () => {
      const shown = Math.max(1, Math.round((view.clientWidth + gap()) / step()));
      [...track.children].forEach((card, i) => { card.inert = i >= shown; });
      const v = track.querySelector('.video').getBoundingClientRect();
      slider.style.setProperty('--arrow-y', Math.round(track.getBoundingClientRect().top - slider.getBoundingClientRect().top + v.height / 2) + 'px');
    };
    const move = dir => {
      if (settle) settle();   // a quick second click completes the running step first
      const w = step();
      if (dir < 0) track.prepend(track.lastElementChild);
      const slide = track.animate(
        dir > 0 ? [{ transform: 'none' }, { transform: `translateX(${-w}px)` }] : [{ transform: `translateX(${-w}px)` }, { transform: 'none' }],
        { duration: reduce ? 0 : 420, easing: 'cubic-bezier(.3, .7, .2, 1)', fill: 'forwards' });
      settle = () => {
        settle = null;
        slide.onfinish = null;
        if (dir > 0) track.append(track.firstElementChild);
        slide.cancel();
        update();
      };
      slide.onfinish = settle;
    };
    slider.querySelector('.prev').addEventListener('click', () => move(-1));
    slider.querySelector('.next').addEventListener('click', () => move(1));
    let start = null;
    view.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
    view.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX, dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
    }, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(() => { if (!settle) update(); }).observe(view);
    addEventListener('load', update);
    update();
  }

  // Soft spotlight that follows the pointer on cards.
  for (const el of document.querySelectorAll('.card, .job, .studio, .skill')) {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  }

  // Light fade-in for the work cards only.
  const items = document.querySelectorAll('.card:not([inert])');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(entries => {
      for (const en of entries) if (en.isIntersecting) {
        const el = en.target;
        el.classList.add('in');
        io.unobserve(el);
        // Hand transitions back to the card's own hover styles once it has arrived.
        setTimeout(() => { el.classList.remove('reveal', 'in'); el.style.transitionDelay = ''; }, 800);
      }
    }, { rootMargin: '0px 0px -6% 0px' });
    items.forEach((el, i) => { el.classList.add('reveal'); el.style.transitionDelay = i * 70 + 'ms'; io.observe(el); });
  }
}
