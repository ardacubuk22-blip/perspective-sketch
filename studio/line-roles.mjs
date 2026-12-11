// Attribution: ChatGPT (Technical Director), perspective-sketch-beta c37d224, copied unchanged.
// First Stroke RC2 candidate only. Screen roles are optical CSS-pixel targets.
// Do not use for physical object geometry or general document-space artist brushes.
export const LINE_ROLES = Object.freeze({
  grid: .65, construction: .85, horizon: 1.1, detail: 1.0,
  contour: 1.7, learnerPencil: 2.0, guidedInk: 3.0, feedback: 2.0
});
export const REFERENCE_CONTENT_WIDTH = 320;
export function screenStroke(role) {
  if (!Object.hasOwn(LINE_ROLES,role)) throw new RangeError('unknown line role');
  return {'stroke-width': LINE_ROLES[role], 'vector-effect':'non-scaling-stroke','data-line-role':role};
}
// Bake a screen role into document units for a reference composition, independent of phone.
export function documentStroke(role, viewBoxWidth=750, referenceWidth=REFERENCE_CONTENT_WIDTH) {
  if (!Number.isFinite(viewBoxWidth)||viewBoxWidth<=0||!Number.isFinite(referenceWidth)||referenceWidth<=0) throw new RangeError('invalid dimensions');
  return screenStroke(role)['stroke-width']*viewBoxWidth/referenceWidth;
}
// Optional simplified diagnostic for uniform 2D transforms. Not a pixel/raster measurement.
export function nominalScreenWidth(width, scale, nonScaling=false) {
  if (!Number.isFinite(width)||width<0||!Number.isFinite(scale)||scale<=0) throw new RangeError('invalid width or scale');
  return nonScaling?width:width*scale;
}
