// The solver starts with the actual stencil. Move each grain from a screen
// edge to its own home, then let the plate take over without a second pour.
uniform float arrivalProgress;
uniform vec2 arrivalCentre;
uniform vec2 arrivalHalf;
vec3 simulatedOrigin();
vec3 grainOrigin() {
  vec3 home = simulatedOrigin();
  if (arrivalProgress >= 1.) return home;

  float elapsed = arrivalProgress - .25 * grainForm.z;
  if (elapsed < 0.) return vec3(arrivalCentre + 3. * arrivalHalf, 0.);
  float t = min(1., elapsed / (.53 + .22 * grainForm.w));
  float remaining = (1. - t) * (1. - t) * (1. + 1.5 * t);

  // Cast a ray from the D to the visible frame. Vary its angle so grains
  // aimed at neighbouring points on a band fly in from different places.
  float angle = atan(home.y, home.x) + 1.5 * (fract(grainForm.y * 1.37) - .5);
  vec2 ray = vec2(cos(angle), sin(angle));
  vec2 limits = (arrivalHalf + sign(ray) * arrivalCentre) / max(abs(ray), vec2(.00001));
  vec2 delta = ray * min(limits.x, limits.y) - home.xy;
  float arc = 4. * remaining * (1. - remaining);
  float bend = (fract(grainForm.z * 13. + grainForm.w * 7.) - .35) * .32;
  vec2 travel = delta * remaining + vec2(delta.y, -delta.x) * (arc * bend);
  return home + vec3(travel, .002 * arc * grainForm.w);
}
vec3 simulatedOrigin() {
