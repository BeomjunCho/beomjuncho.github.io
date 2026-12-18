{
  // YouTube video IDs. Paste the part after "watch?v=" (unlisted videos work too).
  // With an ID, the project shows the player and its YouTube link.
  // Without one, it keeps its still (or a plain "Video in progress" frame) and hides the link.
  const VIDEOS = {
    bodycam: '',
    convergence: '',
    yashika: ''
  };

  for (const box of document.querySelectorAll('.video[data-video]')) {
    const id = VIDEOS[box.dataset.video];
    if (!id) {
      if (!box.querySelector('img')) box.textContent = 'Video in progress';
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
    const note = box.parentElement.querySelector('.media-note');
    if (note) note.hidden = true;
  }

  for (const link of document.querySelectorAll('.yt-link[data-video]')) {
    const id = VIDEOS[link.dataset.video];
    if (id) link.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(id);
    else link.hidden = true;
  }

  // Resume links stay hidden until resume.pdf sits next to index.html.
  fetch('resume.pdf', { method: 'HEAD' }).then(r => {
    if (r.ok) return;
    for (const a of document.querySelectorAll('a[href="resume.pdf"]')) a.hidden = true;
    for (const row of document.querySelectorAll('.resume-row')) row.hidden = true;
  }).catch(() => {});
}
