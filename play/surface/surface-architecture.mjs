// Architecture edits operate on the real document, not the camera or a raster image.
const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), mul=(a,b)=>a.map((x,i)=>x*b[i]), scale=(a,k)=>a.map(x=>x*k), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), unit=a=>scale(a,1/Math.hypot(...a));
const round=x=>Math.round(x*1e6)/1e6;
export const towerGroup=p=>/^(Base ·|Terrace$)/.test(p.name)?'base':/^(Tower ·|Ledge|Under the ledge)/.test(p.name)?'tower':/^Bells ·/.test(p.name)?'bells':/^(Roof ·|Under the roof|Weather vane)/.test(p.name)?'roof':null;
export function supported(doc) {
  return !!doc?.tpl && doc.planes.length>0 && doc.planes.every(p=>['root','card','axis'].includes(p.kind)&&!p.cityM&&!p.ref&&[p.O,p.U,p.V].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)));
}
function world(p,q){return add(p.O,add(scale(unit(p.U),q[0]),scale(unit(p.V),q[1])));}
function bounds(planes) {
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const p of planes) for(const s of p.strokes) if(s.L) for(const q of s.p){const v=world(p,q); for(let i=0;i<3;i++){min[i]=Math.min(min[i],v[i]);max[i]=Math.max(max[i],v[i]);}}
  return min.every(Number.isFinite)?{min,max}:null;
}
export function sections(doc) {
  if(!supported(doc)) return [];
  const all=bounds(doc.planes); if(!all)return [];
  const out=[{id:'all',name:'Entire building',...all}];
  if(doc.tpl.id!=='tower'||doc.planes.some(p=>!towerGroup(p)))return out;
  const at=n=>doc.planes.find(p=>p.name===n)?.O[1];
  const base=at('Base · Front'), tower=at('Tower · Front'), ledge=at('Ledge · Front'), bells=at('Bells · Front'), roof=at('Roof · Front');
  const top=bounds(doc.planes.filter(p=>/^Roof ·/.test(p.name)))?.max[1];
  const ys=[base,tower,ledge,bells,roof,top]; if(!ys.every(Number.isFinite)||ys.some((y,i)=>i&&y<=ys[i-1]))return out;
  for(const [id,name,lo,hi] of [['base','Base',base,tower],['tower','Tower floors',tower,ledge],['bells','Bell chamber',bells,roof],['roof','Roof',roof,top]]){
    const b=bounds(doc.planes.filter(p=>towerGroup(p)===id && !/^Weather vane|Ledge|Under the ledge/.test(p.name))); if(!b)continue;
    b.min[1]=lo;b.max[1]=hi;out.push({id,name,...b});
  }
  return out;
}
// Per-plane affine transforms keep painted and drawn lines on the surface.
// The entire stack above a height edit translates; top trim and roofs stay attached.
export function architecturePlan(doc,id,axis,factor) {
  const section=sections(doc).find(s=>s.id===id); if(!section||![0,1,2].includes(axis)||!Number.isFinite(factor))return null;
  factor=Math.min(2,Math.max(.5,factor));
  const {min,max}=section, size=max[axis]-min[axis]; if(size<.005)return null;
  if(id==='roof'&&axis!==1){const bells=sections(doc).find(s=>s.id==='bells');if(bells)factor=Math.max(factor,(bells.max[axis]-bells.min[axis])/size);}
  const delta=size*(factor-1), middle=(min[axis]+max[axis])/2;
  const order=['base','tower','bells','roof'];
  const items=doc.planes.map(p=>{
    const s=[1,1,1],t=[0,0,0],g=towerGroup(p);
    if(id==='all'){s[axis]=factor;t[axis]=(1-factor)*(axis===1?min[axis]:middle);}
    else if(axis===1){
      const higher=order.indexOf(g)>order.indexOf(id);
      const cap=(id==='base'&&p.name==='Terrace')||(id==='tower'&&/^(Ledge|Under the ledge)/.test(p.name))||(id==='roof'&&/^Weather vane/.test(p.name));
      if(higher||cap)t[1]=delta;
      else if(g===id){s[1]=factor;t[1]=(1-factor)*min[1];}
    }else{
      // Widening the bell chamber also widens the roof so both remain joined.
      const match=g===id||(id==='bells'&&g==='roof');
      if(match){s[axis]=factor;t[axis]=(1-factor)*middle;}
    }
    return {id:p.id,s,t};
  });
  return {section,axis,factor,items};
}
export function applyArchitecture(doc,plan) {
  if(!plan)return false;
  const by=new Map(plan.items.map(p=>[p.id,p]));
  const next=doc.planes.map(p=>{
    const {s,t}=by.get(p.id); if(s.every(x=>x===1)&&t.every(x=>x===0))return p;
    const u=mul(unit(p.U),s),v=mul(unit(p.V),s),U=unit(u),V=unit(sub(v,scale(U,dot(v,U))));
    const map=(x,y)=>[dot(u,U)*x+dot(v,U)*y,dot(u,V)*x+dot(v,V)*y].map(round);
    const corners=[map(p.ext[0],p.ext[2]),map(p.ext[0],p.ext[3]),map(p.ext[1],p.ext[2]),map(p.ext[1],p.ext[3])];
    const ext=[Math.min(...corners.map(q=>q[0])),Math.max(...corners.map(q=>q[0])),Math.min(...corners.map(q=>q[1])),Math.max(...corners.map(q=>q[1]))];
    return {...p,O:add(mul(p.O,s),t).map(round),U:U.map(round),V:V.map(round),ext,strokes:p.strokes.map(st=>({...st,p:st.p.map(q=>[...map(q[0],q[1]),...q.slice(2)])}))};
  });
  doc.planes=next;
  doc.tpl.arch={...(doc.tpl.arch||{}),[plan.section.id+':'+plan.axis]:true};
  return true;
}
