// Use the same positions for the visible grains and both shadow passes.
attribute vec2 markPoint;
uniform vec2 arrivalCentre;
uniform vec2 arrivalHalf;
uniform vec4 arrivalMark;
uniform float arrivalProgress;
uniform float spreadProgress;
vec3 simulatedOrigin();
vec3 grainOrigin() {
  if (spreadProgress >= 1.) return simulatedOrigin();
  vec2 centre = arrivalCentre + arrivalHalf * arrivalMark.xy;
  vec2 home = centre + arrivalHalf * arrivalMark.zw * markPoint;
  float bend = (fract(grainForm.z * 13. + grainForm.w * 7.) - .35) * .32;

  if (arrivalProgress >= 1.) {
    if (spreadProgress <= 0.) return vec3(home, 0.);
    vec3 target = simulatedOrigin();
    float delay = .16 * grainForm.z;
    float t = smoothstep(delay, .84 + delay, spreadProgress);
    float arc = 4. * t * (1. - t);
    vec2 delta = target.xy - home;
    vec2 curve = vec2(delta.y, -delta.x) * (arc * bend);
    return vec3(home + delta * t + curve, target.z * t + .003 * arc * grainForm.w);
  }

  float elapsed = arrivalProgress - .25 * grainForm.z;
  if (elapsed < 0.) return vec3(arrivalCentre + 3. * arrivalHalf, 0.);
  float t = min(1., elapsed / (.53 + .22 * grainForm.w));
  float remaining = (1. - t) * (1. - t) * (1. + 1.5 * t);

  // Trace a ray from the mark to a viewport edge, then fly it backwards.
  vec2 offset = home - centre;
  float angle = atan(offset.y, offset.x) + 1.5 * (fract(grainForm.y * 1.37) - .5);
  vec2 ray = vec2(cos(angle), sin(angle));
  vec2 limits = (arrivalHalf + sign(ray) * (arrivalCentre - centre)) / max(abs(ray), vec2(.00001));
  vec2 delta = ray * min(limits.x, limits.y) - offset;
  float arc = 4. * remaining * (1. - remaining);
  vec2 travel = delta * remaining + vec2(delta.y, -delta.x) * (arc * bend);
  return vec3(home + travel, .002 * arc * grainForm.w);
}
vec3 simulatedOrigin() {
