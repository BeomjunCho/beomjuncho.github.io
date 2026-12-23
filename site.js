{
  document.documentElement.classList.add('js');

  // YouTube video IDs. Paste the part after "watch?v=" (unlisted videos work too).
  // With an ID, the frame becomes a play button that opens a large player, and its YouTube link shows.
  // Without one, the frame keeps its still (or a placeholder) with "Video coming soon", and the link stays hidden.
  const VIDEOS = {
    bodycam: 'OatZGNegVo0',
    convergence: 'X-BM6q93GEs',
    yashika: 'WGdpYryIj4E',
    vo: '2EoqZA6DSM8',
    mortalshell: 'kS5PiamQHcE'
  };

  // Direct links used on the resume: beomjuncho.github.io/#mortal-shell opens that video's player.
  const LINKS = {
    'mortal-shell': 'mortalshell',
    'voice-over': 'vo',
    'military-fps': 'bodycam',
    'convergence': 'convergence',
    'yashika': 'yashika'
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
    if (!dialog.open) dialog.showModal();
  };
  if (dialog) {
    dialog.querySelector('.player-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      frame.replaceChildren();
      if (LINKS[location.hash.slice(1)]) history.replaceState(null, '', location.pathname + location.search);
    });
  }

  // Looping rows: a second copy of every card, so the faded neighbours on both sides always have a card to show.
  // Copies are made before any listener is attached, so they work like the originals.
  for (const track of document.querySelectorAll('.loop .cards, .loop .jobs')) {
    track.append(...[...track.children].map(card => card.cloneNode(true)));
    for (const img of track.querySelectorAll('img')) { img.loading = 'eager'; img.decoding = 'sync'; }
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

  const openLinked = () => {
    const key = LINKS[location.hash.slice(1)];
    if (!key || !VIDEOS[key] || !dialog || !dialog.showModal) return;
    const box = document.querySelector(`#work .video[data-video="${key}"]`);
    document.querySelector('#work').scrollIntoView({ behavior: 'instant' });
    openPlayer(VIDEOS[key], (box && box.dataset.title) || 'Video');
  };
  addEventListener('hashchange', openLinked);
  openLinked();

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

  // Selected Work and Games: < >, a swipe or a click on a faded neighbour moves one card, and the row never ends.
  // Track order at rest: left neighbour, the --n cards in full view, right neighbour, then the rest out of sight.
  // The card that leaves one end is moved to the other end. Everything outside the full view is inert.
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = { opacity: 0.75, scale: '0.95' }, full = { opacity: 1, scale: '1' };   // small matches [inert] in style.css
  for (const slider of document.querySelectorAll('.slider.loop')) {
    const view = slider.querySelector('.cards-view');
    const track = view.firstElementChild;
    const count = () => parseInt(getComputedStyle(slider).getPropertyValue('--n'), 10) || 1;
    const step = () => track.children[1].offsetLeft - track.children[0].offsetLeft;
    let settle = null;
    const update = () => {
      const n = count(), first = track.children[1];
      [...track.children].forEach((card, i) => { card.inert = i < 1 || i > n; });
      slider.style.setProperty('--arrow-y', Math.round(view.offsetTop + first.offsetTop + first.offsetHeight / 2) + 'px');
    };
    const move = dir => {
      if (settle) settle();   // a quick second click completes the running step first
      const w = step(), n = count();
      if (dir < 0) track.prepend(track.lastElementChild);
      const ease = { duration: reduce ? 0 : 560, easing: 'cubic-bezier(.22, .8, .2, 1)', fill: 'forwards' };
      const from = { transform: 'none' }, to = { transform: `translateX(${-w}px)` };
      const slide = track.animate(dir > 0 ? [from, to] : [to, from], ease);
      const left = track.children[1], right = track.children[n + 1];
      const fades = [left.animate(dir > 0 ? [full, small] : [small, full], ease), right.animate(dir > 0 ? [small, full] : [full, small], ease)];
      settle = () => {
        settle = null;
        slide.onfinish = null;
        if (dir > 0) track.append(track.firstElementChild);
        update();
        slide.cancel();
        for (const f of fades) f.cancel();
      };
      slide.onfinish = settle;
    };
    track.prepend(track.lastElementChild);   // the last card waits on the left, so the first one opens in full view
    for (const [name, dir] of [['.prev', -1], ['.next', 1]]) {
      const btn = slider.querySelector(name);
      btn.addEventListener('click', () => {
        move(dir);
        if (!reduce) btn.animate([{ boxShadow: '0 0 0 0 rgba(240, 169, 59, 0.55)' }, { boxShadow: '0 0 0 20px rgba(240, 169, 59, 0)' }], { duration: 550, easing: 'ease-out' });
      });
    }
    // Inert cards let the click through to the view, so a click beside the full cards picks that side.
    view.addEventListener('click', e => {
      if (e.target !== view && e.target !== track) return;
      const l = track.children[1].getBoundingClientRect(), r = track.children[count()].getBoundingClientRect();
      if (e.clientX < l.left) move(-1);
      else if (e.clientX > r.right) move(1);
    });
    let start = null;
    view.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
    view.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX, dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
    }, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(() => { if (!settle) update(); }).observe(view);
    addEventListener('load', () => { if (!settle) update(); });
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
