// Both the overhead view and the lamp depth passes use this same origin.
// The solver continues to move each grain while its launch is in progress.
attribute vec2 markPoint;
uniform vec2 menuCameraCentre;
uniform vec2 menuCameraHalf;
uniform vec4 menuMark;
uniform vec2 menuPhase;
vec3 simulatedOrigin();
vec3 grainOrigin() {
  vec3 target = simulatedOrigin();
  float phase = menuPhase.x;
  if (phase >= 1.) return target;

  // Keep offscreen sand on the plate. A small margin lets the outer
  // grains drift through the crop while the frequency changes.
  vec2 distanceFromCentre = abs((target.xy - menuCameraCentre) / menuCameraHalf);
  if (max(distanceFromCentre.x, distanceFromCentre.y) > 1.12) return target;
  vec2 start = menuCameraCentre + menuCameraHalf * (menuMark.xy + markPoint * menuMark.zw);
  float delay = .13 * grainForm.z;
  float releaseAt = menuPhase.y > .5 ? .415 + delay : .065 + delay * .5;
  float t = smoothstep(releaseAt, .82 + delay, phase);
  vec2 delta = target.xy - start;
  float arc = t * (1. - t);
  vec2 bend = vec2(delta.y, -delta.x) * (grainForm.w - .45) * 1.84;
  return vec3(start + delta * t + bend * arc, target.z * t + .003 * grainForm.z * arc);
}
vec3 simulatedOrigin() {
