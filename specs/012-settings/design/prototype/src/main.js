// Throwaway spike (012-settings T001, T009). It is not the product: it runs the two-ball wallpaper on vgpu
// at a quarter of the screen's size, and the theme change driven by registered colour properties, so the
// owner can judge the motion (spec Design). Physics are in physics.js, the picture in wallpaper.wgsl.
import { effect, frameLoop, init, surface } from 'vgpu';
import shader from './wallpaper.wgsl';
import * as physics from './physics.js';

const root = document.documentElement;
const $ = (selector) => document.querySelector(selector);
const SCALE = 4; // the canvas is a quarter of the screen in each dimension
const GLOW_PX = 900; // size.wallpaper-glow

const state = { switchOn: true, alwaysReduce: false, noGpu: false, failed: false };
const consts = { ...physics.DEFAULTS };
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => reducedQuery.matches || state.alwaysReduce;
const gpuAvailable = () => 'gpu' in navigator && !state.noGpu && !state.failed;
const canMove = () => !reduced() && gpuAvailable();
const moving = () => state.switchOn && canMove();

const body = physics.create({ width: innerWidth, height: innerHeight });
const pointers = new Map();
const metrics = { fps: 0, frameMs: 0, maxSumError: 0, maxSpeed: 0, frames: 0, init: null, firstFrameMs: null, colourReads: 0 };

// ---- Colours: read from the root, where the registered properties interpolate during a change ----
const colours = { a: [0.506, 0.549, 0.973, 0.38], b: [0.176, 0.831, 0.749, 0.2] };
let changing = false;
function parse(text) {
  const n = text.match(/-?\d*\.?\d+(?:e-?\d+)?/g)?.map(Number) ?? [];
  if (text.startsWith('color(')) return [n[0], n[1], n[2], n[3] ?? 1];
  return [n[0] / 255, n[1] / 255, n[2] / 255, n[3] ?? 1];
}
function readColours() {
  const style = getComputedStyle(root);
  colours.a = parse(style.getPropertyValue('--token-color-wallpaper-glow'));
  colours.b = parse(style.getPropertyValue('--token-color-wallpaper-glow-second'));
  metrics.colourReads += 1;
}
const watched = (event) => event.propertyName.startsWith('--token-color-wallpaper-glow');
root.addEventListener('transitionrun', (event) => { if (watched(event)) changing = true; });
root.addEventListener('transitionend', (event) => { if (watched(event)) { changing = false; readColours(); } });
root.addEventListener('transitioncancel', (event) => { if (watched(event)) { changing = false; readColours(); } });

// ---- The switch, the reduction and the two reasons (FR-039, FR-040) ----
function render() {
  if (reduced()) root.dataset.motion = 'reduce'; else delete root.dataset.motion;
  const live = moving();
  root.dataset.view = live ? 'moving' : 'still';
  const sw = $('#mw');
  sw.setAttribute('aria-checked', String(live));
  sw.setAttribute('aria-disabled', String(!canMove()));
  const reason = $('#mw-reason');
  reason.hidden = canMove();
  reason.textContent = reduced() ? 'Turned off because motion is reduced.' : "This browser can't draw the moving wallpaper.";
  if (live) ensureGpu(); else setTimeout(() => { if (!moving()) physics.reset(body); }, reduced() ? 0 : 600);
}
$('#mw').addEventListener('click', () => { if (canMove()) { state.switchOn = !state.switchOn; render(); } });
$('#reduce').addEventListener('change', (event) => { state.alwaysReduce = event.target.checked; render(); });
$('#nogpu').addEventListener('change', (event) => { state.noGpu = event.target.checked; render(); });
reducedQuery.addEventListener('change', render);

// ---- The theme (FR-015, FR-020) ----
const presets = [...document.querySelectorAll('[data-preset]')];
function choose(name) {
  root.dataset.palette = name;
  for (const button of presets) { const on = button.dataset.preset === name; button.setAttribute('aria-checked', String(on)); button.tabIndex = on ? 0 : -1; }
  if (!root.hasAttribute('data-ready')) readColours();
}
presets.forEach((button, index) => {
  button.tabIndex = index === 0 ? 0 : -1;
  button.addEventListener('click', () => choose(button.dataset.preset));
  button.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? presets.length - 1 : step === undefined ? -1 : (index + step + presets.length) % presets.length;
    if (target < 0) return;
    event.preventDefault();
    choose(presets[target].dataset.preset);
    presets[target].focus();
  });
});
$('#compare').addEventListener('pointerdown', () => root.setAttribute('data-compare', ''));
for (const type of ['pointerup', 'pointerleave', 'pointercancel']) $('#compare').addEventListener(type, () => root.removeAttribute('data-compare'));

// ---- The pointers (FR-034): a mouse counts whenever it moves, touch and pen only while down ----
const track = (event) => {
  if (event.pointerType !== 'mouse' && event.buttons === 0) return;
  pointers.set(event.pointerId, { id: event.pointerId, x: event.clientX, y: event.clientY });
};
addEventListener('pointermove', track, { passive: true });
addEventListener('pointerdown', track, { passive: true });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (event) => pointers.delete(event.pointerId), { passive: true });
document.documentElement.addEventListener('pointerleave', () => pointers.clear(), { passive: true });

// ---- The tuning panel ----
const RANGES = { speed: [0.05, 0.25], keepOut: [0.1, 0.3], drift: [0.005, 0.05], restitution: [0.5, 0.7], tau: [1.2, 2.5], reach: [0.2, 0.5], push: [0.05, 0.25], lag: [0.25, 0.6], margin: [0.02, 0.12] };
for (const [key, [min, max]] of Object.entries(RANGES)) {
  const id = `tune-${key}`;
  $('#tuning').insertAdjacentHTML('beforeend', `<label for="${id}">${key}</label><input id="${id}" type="range" min="${min}" max="${max}" step="0.005" value="${consts[key]}"><output id="${id}-out">${consts[key]}</output>`);
  $(`#${id}`).addEventListener('input', (event) => { consts[key] = Number(event.target.value); $(`#${id}-out`).textContent = consts[key].toFixed(3); });
}

// ---- The GPU ----
let started = null;
function ensureGpu() {
  started ??= start().catch((error) => { console.error(error); state.failed = true; render(); });
  return started;
}
async function start() {
  const t0 = performance.now();
  const gpu = await init();
  const canvas = $('#canvas');
  const fit = () => { canvas.style.width = `${innerWidth / SCALE}px`; canvas.style.height = `${innerHeight / SCALE}px`; canvas.style.transform = `scale(${SCALE})`; };
  fit();
  const target = surface(gpu, canvas, { dpr: [1, 1], alphaMode: 'premultiplied' });
  const glow = effect(gpu, shader, { set: { params: { size: target.size, a: [0, 0], b: [0, 0], radius: GLOW_PX / SCALE, pad: 0, ca: colours.a, cb: colours.b } } });
  metrics.init = performance.now() - t0;
  addEventListener('resize', () => { fit(); physics.resize(body, { width: innerWidth, height: innerHeight }); });
  readColours();
  let last = performance.now();
  frameLoop(gpu, (frame) => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    if (!moving() && root.dataset.view === 'still') return;
    if (changing) readColours();
    physics.step(body, { pointers: [...pointers.values()] }, dt, consts);
    const { a, b } = physics.balls(body);
    const k = target.size[0] / innerWidth;
    glow.set({ params: { size: target.size, a: [a.x * k, a.y * k], b: [b.x * k, b.y * k], radius: GLOW_PX * k, ca: colours.a, cb: colours.b } });
    frame.pass(target, glow);
    // What SC-005 asks: the offsets from the centre sum to zero, and the speed stays under the cap.
    const S = Math.min(innerWidth, innerHeight);
    metrics.maxSumError = Math.max(metrics.maxSumError, Math.hypot(a.x + b.x - innerWidth, a.y + b.y - innerHeight));
    metrics.maxSpeed = Math.max(metrics.maxSpeed, Math.hypot(body.v.x, body.v.y) / S);
    metrics.frames += 1;
    if (metrics.firstFrameMs === null) metrics.firstFrameMs = performance.now() - t0;
    const cost = performance.now() - now;
    metrics.frameMs += (cost - metrics.frameMs) * 0.05;
    if (dt > 0) metrics.fps += (1 / dt - metrics.fps) * 0.05;
  });
}

// ---- Readout ----
setInterval(() => {
  const S = Math.min(innerWidth, innerHeight);
  const { a, b } = physics.balls(body);
  $('#readout').textContent = [
    `WebGPU: ${'gpu' in navigator ? 'yes' : 'no'}${state.failed ? ' (failed)' : ''}   view: ${root.dataset.view}   theme: ${root.dataset.palette}`,
    `fps ${metrics.fps.toFixed(0)}   js per frame ${metrics.frameMs.toFixed(2)} ms   frames ${metrics.frames}   init ${metrics.init?.toFixed(0) ?? '-'} ms`,
    `a (${(a.x / innerWidth * 100).toFixed(0)}%, ${(a.y / innerHeight * 100).toFixed(0)}%)  b (${(b.x / innerWidth * 100).toFixed(0)}%, ${(b.y / innerHeight * 100).toFixed(0)}%)  speed ${(Math.hypot(body.v.x, body.v.y) / S).toFixed(3)} S/s (max ${metrics.maxSpeed.toFixed(3)})`,
    `offsets sum error, worst so far: ${metrics.maxSumError.toFixed(4)} px (limit 1)`,
  ].join('\n');
}, 250);

readColours();
choose('graphite');
render();
requestAnimationFrame(() => requestAnimationFrame(() => root.setAttribute('data-ready', '')));
Object.assign(window, { __proto: { body, state, metrics, consts, colours, physics, choose, readColours } });
