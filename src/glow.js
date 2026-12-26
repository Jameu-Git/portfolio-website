/* A soft light that follows the mouse. Touch screens have no cursor, so they skip it.
   It is drawn once, with fine grain. A plain CSS gradient this faint shows rings,
   because the screen has too few dark shades to fade through. The drawing becomes part of the page background:
   a separate layer would lie over the words and dull them, or behind them and make their edges less sharp. */
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const size = 1232;                // across, in pixels. The .glow rule in style.css uses it too
  const strength = .12;             // brightness, from 0 to 1
  const dim = .05;                  // how much dimmer the middle is, easing out halfway to the edge
  const colour = getComputedStyle(document.documentElement).getPropertyValue('--glow').trim().split(/\s+/).map(Number);

  const fade = r => r >= 1 ? 0 : 1 - r * r * (3 - 2 * r); // 1 in the middle, 0 at the edge
  const glow = document.createElement('canvas');
  const pixels = Math.round(size * Math.min(devicePixelRatio || 1, 2)), middle = (pixels - 1) / 2;
  glow.width = glow.height = pixels;
  const pen = glow.getContext('2d', { willReadFrequently: true }), image = pen.createImageData(pixels, pixels), data = image.data;
  for (let y = 0, i = 0; y < pixels; y++) for (let x = 0; x < pixels; x++, i += 4) {
    const r = Math.hypot(x - middle, y - middle) / middle;
    if (r >= 1) continue;
    const light = strength * 255 * fade(r) * (1 - dim * fade(r * 2));
    data[i] = colour[0];
    data[i + 1] = colour[1];
    data[i + 2] = colour[2];
    data[i + 3] = light + (Math.random() - Math.random()) * Math.min(1, light);
  }
  pen.putImageData(image, 0, 0);
  glow.toBlob(file => {
    const page = document.body, lit = [page, ...document.querySelectorAll('thead th')];
    page.style.setProperty('--beam', `url(${URL.createObjectURL(file)})`);
    page.classList.add('glow');
    // The background moves with the page, so each piece is placed again on every scroll. Fixing it to the screen would
    // save that, but on high-resolution screens the browser would then draw the words less sharply.
    let x = 0, y = 0;
    const place = () => {
      for (const surface of lit) {
        const { left, top } = surface.getBoundingClientRect();
        surface.style.backgroundPosition = `0 0, ${x - size / 2 - left}px ${y - size / 2 - top}px`;
      }
    };
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      x = e.clientX; y = e.clientY; place();
      page.classList.add('on');
    }, { passive: true });
    addEventListener('scroll', place, { passive: true });
  });
}
