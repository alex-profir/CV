// Mockup only. Builds the lens's displacement map at the dock's own size, so
// the bend is a true rounded-rectangle bevel, with a slight colour fringe.
(() => {
  const BEVEL = 26, RADIUS = 26, SCALE = 56;
  const map = (w, h) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const context = canvas.getContext('2d');
    const image = context.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - RADIUS), qy = Math.abs(py) - (h / 2 - RADIUS);
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy);
      const depth = -(len + Math.min(Math.max(qx, qy), 0) - RADIUS);
      let nx = 0, ny = 0;
      if (len > 0) { nx = (ox / len) * Math.sign(px); ny = (oy / len) * Math.sign(py); }
      else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
      const bend = Math.max(0, 1 - Math.max(depth, 0) / BEVEL) ** 2;
      const i = (y * w + x) * 4;
      image.data[i] = 128 - nx * bend * 127;
      image.data[i + 1] = 128 - ny * bend * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    return canvas.toDataURL();
  };
  const channel = (name, matrix, scale) =>
    `<feDisplacementMap in="SourceGraphic" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/>` +
    `<feColorMatrix type="matrix" values="${matrix}" result="${name}"/>`;
  let holder, size = '';
  const draw = () => {
    const dock = document.querySelector('.desktop .dock');
    if (!dock) return;
    const w = dock.offsetWidth, h = dock.offsetHeight;
    if (!w || size === `${w}x${h}`) return;
    size = `${w}x${h}`;
    holder?.remove();
    holder = document.createElement('div');
    holder.innerHTML = `<svg width="0" height="0" style="position:absolute"><filter id="mock-lens" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feImage href="${map(w, h)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>
      ${channel('r', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', SCALE * 1.12)}
      ${channel('g', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', SCALE)}
      ${channel('b', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', SCALE * 0.88)}
      <feBlend in="r" in2="g" mode="screen"/><feBlend in2="b" mode="screen"/></filter></svg>`;
    document.body.append(holder);
  };
  setInterval(draw, 500);
  const bar = Object.assign(document.createElement('div'), { className: 'mock-switch' });
  bar.innerHTML = '<span style="align-self:center;padding:0 4px">Dock</span><button data-v="old">Today</button><button data-v="new">New glass</button>';
  const show = (v) => {
    document.documentElement.classList.toggle('new-glass', v === 'new');
    for (const b of bar.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.v === v);
  };
  bar.onclick = (e) => e.target.dataset.v && show(e.target.dataset.v);
  addEventListener('load', () => { document.body.append(bar); show('new'); });
})();
