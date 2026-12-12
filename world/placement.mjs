/** Drop only onto a live, allowed plot in this placement map. */
export function bindPlotDrag({handle,ghost,map,accept,onDrop,hint}) {
 let drag=null,lit=null;
 const target=(x,y)=>{
  const cell=document.elementFromPoint(x,y)?.closest('[data-plot]');
  if(!cell||!map.contains(cell))return null;
  return accept(Number(cell.dataset.plot))?cell:null;
 };
 function mark(cell){if(lit===cell)return;lit?.removeAttribute('data-drop-target');lit=cell;lit?.setAttribute('data-drop-target','');}
 function clear(){drag=null;ghost.hidden=true;mark(null);}
 handle.addEventListener('pointerdown',e=>{
  if(drag||e.button!==0||!e.isPrimary)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  handle.setPointerCapture(e.pointerId);
 });
 handle.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
  drag.moved=true;
  ghost.style.transform='translate('+(e.clientX-34)+'px,'+(e.clientY-34)+'px)';
  ghost.hidden=false;mark(target(e.clientX,e.clientY));
 });
 handle.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return;
  const moved=drag.moved, cell=moved?target(e.clientX,e.clientY):null;
  clear();
  if(cell)onDrop(Number(cell.dataset.plot));
  else if(moved)hint('Drop on an available plot, or tap a plot to place.');
 });
 for(const type of ['pointercancel','lostpointercapture'])handle.addEventListener(type,e=>{if(drag?.id===e.pointerId)clear();});
}
