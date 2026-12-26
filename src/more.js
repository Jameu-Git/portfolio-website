/* The entrance of the link under the projects. The arrow crosses and uncovers the words, two lines close the outline,
   and the letters take the accent color. style.css holds the movement; this file decides when it plays, once per page load.
   The page works without this file: the link is then simply there. */
(function more() {
  const box = document.querySelector('.more');
  if (!box || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const link = box.querySelector('a'), words = link.querySelector('.words'), arrow = link.querySelector('.icon');
  const text = words.textContent;

  // The arrow starts where the first letter is.
  const measure = () => box.style.setProperty('--run', `${-words.getBoundingClientRect().width - parseFloat(getComputedStyle(arrow).marginLeft)}px`);
  // Words too long for one line are left alone, because the arrow could not cross them.
  if (arrow.getBoundingClientRect().top - words.getBoundingClientRect().top > 20) return;
  link.setAttribute('aria-label', text);
  words.replaceChildren(...[...text].map((letter, i, all) => {
    const span = document.createElement('span');
    span.textContent = letter;
    span.style.setProperty('--at', i / all.length);
    return span;
  }));

  let still = 0, started = false;
  const play = async () => {
    if (started) return;
    started = true;
    clearTimeout(still);
    removeEventListener('scroll', check);
    box.classList.remove('wait');
    measure();
    box.classList.add('play');
    await Promise.allSettled(link.getAnimations({ subtree: true }).map(a => a.finished));
    box.classList.remove('play');
    words.textContent = text;
    link.removeAttribute('aria-label');
  };

  // It waits until the page stands still, so nothing else is moving. Someone who never stops sees it in the middle of the screen.
  function check() {
    const { top, height } = link.getBoundingClientRect(), at = (top + height / 2) / innerHeight; // 0 is the top of the screen, 1 the bottom
    clearTimeout(still);
    if (at < 0 || at > 1) return;
    if (at > .15 && at <= .5) play();
    else still = setTimeout(play, at <= .85 ? 140 : 700); // near the bottom edge, give the reader time to scroll on
  }
  measure();
  document.fonts.ready.then(measure);
  box.classList.add('wait');
  addEventListener('scroll', check, { passive: true });
  link.addEventListener('focus', play);
  check();
})();
