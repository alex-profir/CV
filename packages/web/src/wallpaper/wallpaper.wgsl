// The moving wallpaper's two balls (012-settings contracts/wallpaper.md The
// shader, FR-032), drawn the way the still wallpaper's CSS draws its glows:
//   radial-gradient(<size.wallpaper-glow> at <p>, <glow>, transparent 62%)
// a circle of the glow's size whose colour reaches transparent at 62% of its
// radius (60% for the second), in premultiplied alpha, the first over the
// second. Where there is no glow the canvas is transparent, so the shell's
// own background shows through it.
//
// Under the dock, where the browser can't bend what is behind it, the glows
// are drawn bent as the dock's lens bends them (012-settings FR-083, 005
// FR-068, src/os/lens.ts): each point inside the dock's rounded rectangle
// takes the glows from further inside the nearer it is to an edge, red pushed
// furthest and blue least. A push of 0 draws the glows unbent.
struct Params {
  size: vec2f,
  a: vec2f,
  b: vec2f,
  radius: f32,
  pad: f32,
  ca: vec4f,
  cb: vec4f,
  // The dock's box: x, y, width, height.
  dock: vec4f,
  // Its corner radius, the bevel's depth, the push, the fringe.
  lens: vec4f,
}
@group(0) @binding(0) var<uniform> params: Params;

fn glow(p: vec2f, centre: vec2f, c: vec4f, stopAt: f32) -> vec4f {
  let t = clamp(distance(p, centre) / (params.radius * stopAt), 0.0, 1.0);
  let alpha = c.a * (1.0 - t);
  return vec4f(c.rgb * alpha, alpha);
}

fn glows(p: vec2f) -> vec4f {
  let first = glow(p, params.a, params.ca, 0.62);
  let second = glow(p, params.b, params.cb, 0.60);
  return first + second * (1.0 - first.a);
}

// The lens map's value at `p` less its neutral middle (lensMap in
// src/os/lens.ts, as feDisplacementMap reads it): where a push of 1 moves
// the point, toward the inside near the edges; none outside the dock.
fn bend(p: vec2f) -> vec2f {
  let extent = params.dock.zw * 0.5;
  let d = p - params.dock.xy - extent;
  if (any(abs(d) > extent)) {
    return vec2f(0.0);
  }
  let r = params.lens.x;
  let q = abs(d) - (extent - r);
  let o = max(q, vec2f(0.0));
  let reach = length(o);
  let depth = r - reach - min(max(q.x, q.y), 0.0);
  var n = vec2f(0.0);
  if (reach > 0.0) {
    n = o / reach * sign(d);
  } else if (q.x > q.y) {
    n = vec2f(sign(d.x), 0.0);
  } else {
    n = vec2f(0.0, sign(d.y));
  }
  let amount = pow(max(0.0, 1.0 - max(depth, 0.0) / params.lens.y), 2.0);
  return (128.0 - n * amount * 127.0) / 255.0 - 0.5;
}

@fragment fn fs_main(@builtin(position) position: vec4f) -> @location(0) vec4f {
  let p = position.xy;
  if (params.lens.z == 0.0) {
    return glows(p);
  }
  let push = bend(p) * params.lens.z;
  let red = glows(p + push * (1.0 + params.lens.w));
  let green = glows(p + push);
  let blue = glows(p + push * (1.0 - params.lens.w));
  return vec4f(red.r, green.g, blue.b, max(max(red.a, green.a), blue.a));
}
