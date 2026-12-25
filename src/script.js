/* Redraws the portrait as you scroll: as dots, outlines, sound waves, code and numbers.
   The page works without this file; it only adds the drawings and the section marker. */
(function portrait() {
  const palette = () => {
    const style = getComputedStyle(document.documentElement), get = name => style.getPropertyValue(name).trim();
    return {
      tones: get('--tones').split(/\s+/), // photo tones, shadow to highlight
      outline: [get('--bright'), get('--accent')],
      wall: get('--wall'),
      cells: [get('--ground'), get('--bright')], // darkest and lightest number cell
      digits: get('--accent'),
      wipe: get('--accent')
    };
  };
  let colours = palette();
  const captions = {
    about: 'How people see me',
    experience: 'How a printer sees me',
    projects: 'How an edge detector sees me',
    research: 'How a noise canceller hears me',
    education: 'How my text editor sees me',
    contact: 'How a neural network sees me'
  };

  const W = 500, H = 600;
  const photo = document.getElementById('photo');
  const canvas = document.getElementById('drawing');
  const caption = document.getElementById('cap');
  const links = [...document.querySelectorAll('.nav a')];
  const sections = links.map(a => document.querySelector(a.hash));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const screen = canvas && canvas.getContext('2d');
  const picture = document.createElement('canvas'); // the photo in its frame, with the light behind it
  const source = document.createElement('canvas');  // the same on the page colour, to read brightness from
  picture.width = source.width = W;
  picture.height = source.height = H;

  let frames = {};   // the finished drawings, by section
  let shown = 'about';
  let animation = 0;

  /* ---------- helpers ---------- */
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const css = (c, alpha = 1) => `rgba(${c.map(Math.round)}, ${alpha})`;

  /* one cell of a grid, on whole pixels so that see-through neighbours never overlap */
  function cell(x, i, j, w, h) {
    const left = Math.round(i * w), top = Math.round(j * h);
    x.fillRect(left, top, Math.round((i + 1) * w) - left, Math.round((j + 1) * h) - top);
  }

  /* brightness of the photo on a w by h grid, stretched to the full 0..1 range */
  function brightness(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high';
    x.drawImage(source, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    const out = new Float32Array(w * h);
    let low = 1, high = 0;
    for (let i = 0; i < out.length; i++) {
      out[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255;
      low = Math.min(low, out[i]);
      high = Math.max(high, out[i]);
    }
    return out.map(v => (v - low) / (high - low || 1));
  }

  /* the light behind a photo with a see-through background, the same shape as .soft::before in style.css */
  function wallLight() {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d'), image = x.createImageData(W, H), d = image.data, [red, green, blue] = rgb(colours.wall);
    const rise = (from, over) => { const t = Math.min(1, from / over); return t * t * (3 - 2 * t); };
    for (let j = 0, k = 0; j < H; j++) {
      for (let i = 0; i < W; i++, k += 4) {
        const u = i / W, v = j / H, far = ((u - .54) / .266) ** 2 + ((v - .372) / .222) ** 2;
        d[k] = red;
        d[k + 1] = green;
        d[k + 2] = blue;
        d[k + 3] = 255 * Math.exp(-far / 2) * rise(u, .226) * rise(1 - u, .226) * rise(v, .111);
      }
    }
    x.putImageData(image, 0, 0);
    return c;
  }

  /* ---------- the drawings ---------- */
  /* all of them keep a see-through background, so the page and the cursor light show behind */
  function asPhoto(x) {
    x.drawImage(picture, 0, 0);
  }

  /* halftone: bigger dots where the photo is brighter */
  function asDots(x) {
    const cols = 50, rows = 60, size = W / cols;
    const light = brightness(cols, rows), tones = colours.tones.map(rgb);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const v = light[j * cols + i], t = Math.min(.999, v) * 3, k = Math.floor(t);
      x.fillStyle = css(mix(tones[k], tones[k + 1], t - k));
      x.beginPath();
      x.arc((i + .5) * size, (j + .5) * size, size * (.16 + v * .4), 0, Math.PI * 2);
      x.fill();
    }
  }

  /* the characters are this script's own source code */
  function asCode(x) {
    const cols = 62, rows = 44, cw = W / cols, ch = H / rows;
    const light = brightness(cols, rows), tones = colours.tones.map(rgb);
    const text = portrait.toString().replace(/\s+/g, '');
    x.font = `700 ${ch * 1.04}px "JetBrains Mono", monospace`;
    x.textBaseline = 'top';
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const n = j * cols + i;
      const t = Math.min(1, Math.max(0, (light[n] - .1) / .8)) * 2.999;
      const step = Math.floor(t), f = t - step;
      const tone = mix(tones[step], tones[step + 1], f * f * (3 - 2 * f));
      x.fillStyle = css(tone, .32);
      cell(x, i, j, cw, ch);
      x.fillStyle = css(tone);
      x.fillText(text[n % text.length], i * cw, j * ch);
    }
  }

  /* a Sobel filter: bright where the photo changes quickly */
  function asOutline(x) {
    const w = W / 2, h = H / 2, light = brightness(w, h);
    const [cool, warm] = colours.outline.map(rgb);
    const at = (i, j) => light[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
    const image = new ImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const gx = at(i + 1, j - 1) + 2 * at(i + 1, j) + at(i + 1, j + 1) - at(i - 1, j - 1) - 2 * at(i - 1, j) - at(i - 1, j + 1);
      const gy = at(i - 1, j + 1) + 2 * at(i, j + 1) + at(i + 1, j + 1) - at(i - 1, j - 1) - 2 * at(i, j - 1) - at(i + 1, j - 1);
      const strength = Math.min(1, Math.max(0, Math.hypot(gx, gy) * 1.5 - .1));
      image.data.set([...(gx > 0 ? warm : cool), strength * 255], (j * w + i) * 4);
    }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d').putImageData(image, 0, 0);
    x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, 0, W, H);
  }

  /* rows of sound: the brighter the photo, the louder the wave */
  function asWaves(x) {
    const rows = 50, step = 2, gap = H / rows, cols = W / step;
    const light = brightness(cols, rows), tones = colours.tones.map(rgb);
    x.lineWidth = 2.4;
    x.lineCap = 'round';
    for (let j = 0; j < rows; j++) {
      let px = 0, py = (j + .5) * gap;
      for (let i = 0; i < cols; i++) {
        const v = light[j * cols + i], t = Math.min(.999, v) * 3, k = Math.floor(t);
        const nx = (i + 1) * step, ny = (j + .5) * gap + Math.sin(nx * .62 + j * 1.9) * v * gap * .62;
        x.strokeStyle = css(mix(tones[k], tones[k + 1], t - k));
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(nx, ny);
        x.stroke();
        px = nx;
        py = ny;
      }
    }
  }

  /* the grid of brightness values a model is given */
  function asNumbers(x) {
    const cols = 15, rows = 18, cw = W / cols, ch = H / rows;
    const light = brightness(cols, rows), pale = rgb(colours.cells[1]);
    x.font = `500 ${cw * .44}px "Instrument Sans", sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const v = light[j * cols + i];
      x.fillStyle = css(pale, v);
      cell(x, i, j, cw, ch);
      x.fillStyle = v > .5 ? colours.cells[0] : colours.digits;
      x.fillText(Math.round(v * 255), (i + .5) * cw, (j + .54) * ch);
    }
  }

  function prepare() {
    const iw = photo.naturalWidth || W, ih = photo.naturalHeight || H;
    const scale = Math.max(W / iw, H / ih) * (parseFloat(photo.dataset.zoom) || 1);
    const w = W / scale, h = H / scale;
    const x = picture.getContext('2d'), under = source.getContext('2d');
    x.clearRect(0, 0, W, H);
    x.imageSmoothingQuality = 'high';
    x.drawImage(wallLight(), 0, 0);
    x.drawImage(photo, (iw - w) / 2, (ih - h) * .42, w, h, 0, 0, W, H);
    under.fillStyle = colours.cells[0];
    under.fillRect(0, 0, W, H);
    under.drawImage(picture, 0, 0);
    const drawings = { about: asPhoto, experience: asDots, projects: asOutline, research: asWaves, education: asCode, contact: asNumbers };
    for (const id in drawings) {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      drawings[id](c.getContext('2d'));
      frames[id] = c;
    }
    cancelAnimationFrame(animation);
    reveal(shown, H);
    canvas.parentNode.classList.add('drawn'); // from here on the canvas shows the photo too
  }

  /* shows a drawing from the top down to the given row */
  function reveal(id, rows) {
    screen.clearRect(0, 0, W, rows);
    screen.drawImage(frames[id], 0, 0, W, rows, 0, 0, W, rows);
  }

  function show(id) {
    if (id === shown || !frames[id]) return;
    shown = id;
    caption.textContent = captions[id];
    cancelAnimationFrame(animation);
    if (calm.matches || document.hidden) {
      reveal(id, H);
      return;
    }
    const start = performance.now();
    animation = requestAnimationFrame(function step(now) {
      const done = Math.min(1, Math.max(0, (now - start) / 650)), y = Math.round(H * done);
      if (y) reveal(id, y);
      if (done < 1) {
        screen.fillStyle = colours.wipe;
        screen.fillRect(0, y, W, 4);
        animation = requestAnimationFrame(step);
      }
    });
  }

  /* ---------- follow the reader ---------- */
  let current = 0;
  function follow() {
    let index = 0;
    if (scrollY > 60) {
      const tops = sections.map(s => s.getBoundingClientRect().top);
      tops.forEach((top, i) => { if (top < innerHeight * .36) index = i; });
      /* a menu click parks its section here; it wins even if the next one is already in view */
      const landing = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const parked = tops.findIndex(top => Math.abs(top - landing) < 24);
      if (parked > 0) index = parked;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) index = sections.length - 1;
    }
    if (index === current) return;
    current = index;
    links.forEach((a, i) => i === index ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    show(sections[index].id);
  }

  addEventListener('scroll', follow, { passive: true });
  addEventListener('resize', follow);
  if (!photo) return; // no photo yet: the section marker is all there is to do

  document.querySelector('.pic').addEventListener('click', () => {
    const ids = Object.keys(captions);
    show(ids[(ids.indexOf(shown) + 1) % ids.length]);
  });

  /* if anything about the drawing fails, the plain photo simply stays */
  async function start() {
    try {
      await photo.decode();
      await Promise.race([document.fonts.load('700 14px "JetBrains Mono"'), new Promise(r => setTimeout(r, 2500))]);
      prepare();
      follow();
      show(sections[current].id);
    } catch (error) {
      console.warn('Portrait drawings are off:', error.message);
    }
  }
  start();
})();
