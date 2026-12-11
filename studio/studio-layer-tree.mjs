// R&D only. Pure validation and traversal; no storage, no renderer, no migration.
export const GROUP_BLEND_MODES=Object.freeze(['normal','multiply','screen','overlay']);
export const TREE_LIMITS=Object.freeze({paint:12,groups:8,depth:4,strokes:2000,points:100000,bytes:3000000});
const ownKeys=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const meta=['type','id','name','visible','locked','opacity','blendMode'];
const fail=reason=>({ok:false,reason});
export function inspectLayerTree(root,selectedLayerId,{nextLayerId,nextGroupId}={}){
 if(!ownKeys(root,['children'])||!Array.isArray(root.children))return fail('invalid-root');
 const ids=new Set(),refs=new WeakSet(),paint=[],groups=[];let strokeCount=0,pointCount=0;
 function visit(node,depth,ancestors,visible,locked){
  if(!node||typeof node!=='object'||refs.has(node)||depth>TREE_LIMITS.depth)return 'cycle-shared-or-depth';
  refs.add(node);
  const group=node.type==='group',leaf=node.type==='paint';
  if(!group&&!leaf||!ownKeys(node,[...meta,group?'children':'strokes']))return 'unknown-node-or-field';
  if(typeof node.id!=='string'||!(group?/^group-[1-9][0-9]{0,8}$/:/^layer-[1-9][0-9]{0,8}$/).test(node.id)||ids.has(node.id))return 'invalid-id';
  ids.add(node.id);
  if(typeof node.name!=='string'||!node.name.trim()||node.name.length>64||typeof node.visible!=='boolean'||typeof node.locked!=='boolean'||!Number.isFinite(node.opacity)||node.opacity<0||node.opacity>1||!GROUP_BLEND_MODES.includes(node.blendMode))return 'invalid-metadata';
  const effectiveVisible=visible&&node.visible,effectiveLocked=locked||node.locked;
  if(group){
   if(groups.length>=TREE_LIMITS.groups||!Array.isArray(node.children))return 'invalid-group-limit';
   groups.push(node.id);
   for(const child of node.children){const reason=visit(child,depth+1,[...ancestors,node.id],effectiveVisible,effectiveLocked);if(reason)return reason;}
  }else{
   if(paint.length>=TREE_LIMITS.paint||!Array.isArray(node.strokes))return 'invalid-paint-limit';
   strokeCount+=node.strokes.length;if(strokeCount>TREE_LIMITS.strokes)return 'stroke-limit';
   for(const s of node.strokes){if(!s||!Array.isArray(s.raw)||!Array.isArray(s.points))return 'invalid-stroke-payload';pointCount+=s.raw.length+s.points.length;if(pointCount>TREE_LIMITS.points)return 'point-limit';}
   paint.push({id:node.id,ancestors:[...ancestors],effectiveVisible,effectiveLocked,editable:effectiveVisible&&!effectiveLocked});
  }
  return null;
 }
 for(const n of root.children){const why=visit(n,1,[],true,false);if(why)return fail(why);}
 if(!paint.length||!paint.some(p=>p.id===selectedLayerId))return fail('invalid-selection');
 const maxId=(items,prefix)=>Math.max(0,...items.map(x=>Number(x.slice(prefix.length))));
 if(!Number.isInteger(nextLayerId)||nextLayerId<=maxId(paint.map(p=>p.id),'layer-')||nextLayerId>1000000000||!Number.isInteger(nextGroupId)||nextGroupId<=maxId(groups,'group-')||nextGroupId>1000000000)return fail('invalid-next-id');
 // The caller must separately validate stroke contents, geometry and full serialized byte budget.
 return {ok:true,paint,groups,strokeCount,pointCount};
}
