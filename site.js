{
  document.documentElement.classList.add('js');

  // YouTube video IDs. Paste the part after "watch?v=" (unlisted videos work too).
  // An empty ID shows "Video coming soon" and hides that card's YouTube link.
  const VIDEOS = {
    bodycam: '',
    convergence: '',
    yashika: ''
  };

  for (const box of document.querySelectorAll('.video[data-video]')) {
    const id = VIDEOS[box.dataset.video];
    if (!id) {
      box.classList.add('empty');
      box.innerHTML = '<span class="play" aria-hidden="true"></span><span class="soon">Video coming soon</span>';
      continue;
    }
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id);
    f.title = box.dataset.title || 'Video';
    f.loading = 'lazy';
    f.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.allowFullscreen = true;
    box.textContent = '';
    box.appendChild(f);
  }

  for (const link of document.querySelectorAll('.yt-link[data-video]')) {
    const id = VIDEOS[link.dataset.video];
    if (id) link.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(id);
    else link.hidden = true;
  }

  // Hide the resume buttons until resume.pdf is uploaded next to index.html.
  fetch('resume.pdf', { method: 'HEAD' }).then(r => {
    if (!r.ok) for (const a of document.querySelectorAll('a[href="resume.pdf"]')) a.hidden = true;
  }).catch(() => {});

  // Professional work carousels: native scrollers with dot buttons and arrow keys.
  // A showcase with one panel per slide swaps the panel; a watch button follows the slide's link.
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  for (const box of document.querySelectorAll('.showcase')) {
    const track = box.querySelector('.carousel');
    const slides = [...track.children];
    const dots = box.querySelector('.dots');
    const credit = box.querySelector('.slide-credit');
    const watch = box.querySelector('.watch');
    const panels = [...box.querySelectorAll('.panel')];
    const name = s => s.dataset.name || s.textContent.trim();
    const buttons = slides.map((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show ' + (i + 1) + ' of ' + slides.length + ': ' + name(s));
      b.appendChild(document.createElement('span'));
      b.addEventListener('click', () => go(i));
      dots.appendChild(b);
      return b;
    });
    let current = 0;
    const mark = i => {
      current = i;
      buttons.forEach((b, n) => b.setAttribute('aria-current', n === i ? 'true' : 'false'));
      if (credit && slides[i].dataset.credit) credit.textContent = slides[i].dataset.credit;
      if (panels.length > 1) panels.forEach((p, n) => { p.classList.toggle('on', n === i); p.inert = n !== i; });
      else if (panels[0]) panels[0].classList.add('on');
      if (watch && slides[i].href) {
        const label = slides[i].dataset.watch || 'Watch';
        watch.href = slides[i].href;
        watch.firstChild.textContent = label + ' ';
        watch.setAttribute('aria-label', label + ': ' + name(slides[i]) + ' (opens in a new tab)');
      }
    };
    const go = i => {
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: reduce.matches ? 'auto' : 'smooth' });
      mark(i);
    };
    track.addEventListener('scroll', () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== current) mark(i);
    }, { passive: true });
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
    });
    mark(0);
  }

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

  // Ticker: the -50% loop needs two identical halves.
  const track = document.querySelector('.ticker-track');
  if (track) {
    // Repeat the list until one copy is wider than the screen, then double it.
    const unit = track.innerHTML;
    while (track.scrollWidth < Math.max(innerWidth, 1920)) track.innerHTML += unit;
    track.innerHTML += track.innerHTML;
  }

  // Soft spotlight that follows the pointer on cards.
  for (const el of document.querySelectorAll('.card, .showcase, .skill')) {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  }

  // Reveal sections as they scroll in.
  const items = document.querySelectorAll('.head, .card, .showcase, .skill, footer .bar');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      for (const en of entries) if (en.isIntersecting) {
        const el = en.target;
        el.classList.add('in');
        io.unobserve(el);
        // Hand transitions back to the element's own hover styles once it has arrived.
        setTimeout(() => { el.classList.remove('reveal', 'in'); el.style.transitionDelay = ''; }, 1000);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach((el, i) => { el.classList.add('reveal'); el.style.transitionDelay = (i % 3) * 80 + 'ms'; io.observe(el); });
  }
}
