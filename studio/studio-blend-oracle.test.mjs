// Floating-point scalar RGBA oracle, not a Canvas/browser pixel test.
// W3C compositing-1: source-over, separable blends, premultiplied storage.
let n=0;const check=(v,m)=>{if(!v)throw Error(m);n++};
const empty=[0,0,0,0],premul=([r,g,b,a],opacity=1)=>[r*a*opacity,g*a*opacity,b*a*opacity,a*opacity];
function composite(d,s,mode='normal'){
 const a=d[3],b=s[3],out=[0,0,0,b+a*(1-b)];
 for(let i=0;i<3;i++){
  const x=a?d[i]/a:0,y=b?s[i]/b:0;
  const B=mode==='multiply'?x*y:mode==='screen'?x+y-x*y:mode==='overlay'?(x<=.5?2*x*y:1-2*(1-x)*(1-y)):y;
  out[i]=(1-b)*d[i]+(1-a)*s[i]+a*b*B;
 }return out;
}
const full=(d,layers)=>layers.reduce((d,l)=>composite(d,l.p,l.mode),d);
function cache(layers){const out=[];let run=null;for(const l of layers){if(l.mode==='normal'){run=composite(run??empty,l.p);continue;}if(run){out.push({mode:'normal',p:run});run=null;}out.push(l);}if(run)out.push({mode:'normal',p:run});return out;}
let seed=982431;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const p=()=>premul([rand(),rand(),rand(),rand()],rand());
const diff=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));let max=0;
for(let k=0;k<1500;k++){
 const d=p(),layers=Array.from({length:12},()=>({p:p(),mode:['normal','normal','multiply','screen','overlay'][Math.floor(rand()*5)]}));
 const cached=cache(layers);for(const backdrop of [d,p(),empty]){const error=diff(full(backdrop,layers),full(backdrop,cached));max=Math.max(max,error);check(error<1e-12,'normal-run equivalence');}
}
const bg=premul([.2,.2,.2,1]),mul={p:premul([.5,.5,.5,1]),mode:'multiply'};
check(Math.abs(full(bg,[mul])[0]-.1)<1e-12,'known multiply');
check(Math.abs(composite(bg,full(empty,[mul]))[0]-.5)<1e-12,'incorrect whole flatten counterexample');
console.log(n+' float blend oracle assertions passed; max channel error '+max);
