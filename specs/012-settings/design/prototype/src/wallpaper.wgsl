// Two glows, drawn the way the still wallpaper's CSS draws them:
//   radial-gradient(900px at <p>, <glow>, transparent 62%)
// a circle of 900 px whose colour reaches transparent at 62% of the radius (60% for the second),
// interpolated in premultiplied alpha, the first glow over the second.
struct Params {
  size: vec2f,
  a: vec2f,
  b: vec2f,
  radius: f32,
  pad: f32,
  ca: vec4f,
  cb: vec4f,
}
@group(0) @binding(0) var<uniform> params: Params;

fn glow(p: vec2f, centre: vec2f, c: vec4f, stopAt: f32) -> vec4f {
  let t = clamp(distance(p, centre) / (params.radius * stopAt), 0.0, 1.0);
  let alpha = c.a * (1.0 - t);
  return vec4f(c.rgb * alpha, alpha);
}

@fragment fn fs_main(@builtin(position) position: vec4f) -> @location(0) vec4f {
  let first = glow(position.xy, params.a, params.ca, 0.62);
  let second = glow(position.xy, params.b, params.cb, 0.60);
  return first + second * (1.0 - first.a);
}
