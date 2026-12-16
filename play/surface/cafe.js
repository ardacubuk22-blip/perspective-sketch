// A native Surface drawing. Every mark is an editable brush stroke or fill.
// Wall coordinates use metres, +Y up, storefront facing +Z.
export function cafe() {
  let seed=175, pl;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const doc={next:1,active:1,name:'Café Moda',mode:'pro',brush:'pen',size:4,color:'#253432',opacity:100,guides:false,solidInk:true,planes:[]};
  const ink='#293839', dark='#183433', green='#155653', green2='#30776a', brass='#d7a352', ivory='#fff1ca', terra='#bf4933', red='#b43d2c', rose='#ee7b56', honey='#ffc46c', cream='#f2cea0', shade='#ce946e';
  const X=[1,0,0], Y=[0,1,0], Z=[0,0,-1];
  function plane(name,O,U=X,V=Y,group=2) {
    pl={id:doc.next++,kind:doc.planes.length?'card':'root',name,O,U,V,group,strokes:[],ext:[999,-999,999,-999]};
    doc.planes.push(pl);return pl;
  }
  function mark(t,c,p,w=.02){
    p=p.map(([x,y])=>[+x.toFixed(4)+0,+y.toFixed(4)+0,+w.toFixed(4)]);
    pl.strokes.push({t,c,o:100,p});
    const a=pl.ext;for(const [x,y] of p){a[0]=Math.min(a[0],x);a[1]=Math.max(a[1],x);a[2]=Math.min(a[2],y);a[3]=Math.max(a[3],y)}
  }
  function line(p,c=ink,w=.023){mark('line',c,p,w)}
  const seg=(a,b,x,y,c,w)=>line([[a,b],[x,y]],c,w);
  function poly(p,c,e=ink,w=.022){mark('fill',c,p);if(e)line([...p,p[0]],e,w)}
  const box=(x,y,w,h,c,e=ink,t)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c,e,t);
  const arc=(x,y,w,h,a=0,b=2*Math.PI,n=16)=>Array.from({length:n+1},(_,i)=>[x+w*Math.cos(a+(b-a)*i/n),y+h*Math.sin(a+(b-a)*i/n)]);
  const dot=(x,y,w,h,c,e=null)=>poly(arc(x,y,w,h,0,2*Math.PI,12).slice(0,-1),c,e);
  const letters={C:'9080200018082999',A:'09405099 2676',F:'090090 0474',E:'90000999 0474',M:'0900459099',O:'2070919829090120',D:'09007092977909'};
  function write(s,x,y,h,c,w){
    for(const ch of s){
      if(ch==='O')line(arc(x+.31*h,y+.5*h,h*.31,h*.5),c,w);
      else if(ch==='D')line([[x,y],[x,y+h],[x+h*.23,y+h],...arc(x+.23*h,y+.5*h,.4*h,h*.5,Math.PI/2,-Math.PI/2),[x,y]],c,w);
      else if(ch==='C')line(arc(x+.34*h,y+.5*h,h*.34,h*.5,.6,5.68),c,w);
      else if(ch==='A'){line([[x,y],[x+.31*h,y+h],[x+.62*h,y]],c,w);seg(x+.11*h,y+.35*h,x+.51*h,y+.35*h,c,w)}
      else if(letters[ch])for(const path of letters[ch].split(' '))line(path.match(/../g).map(v=>[x+v[0]*h*.07,y+(9-v[1])*h/9]),c,w);
      x+=h*(ch===' '? .54 :1.05)
    }
  }
  function leaves(x,y,w,h,n,flowers=false) {
    for(let i=0;i<n;i++){
      const a=rand()*6.28,r=Math.sqrt(rand()),u=x+w*r*Math.cos(a),v=y+h*r*Math.sin(a),k=.055+.056*rand();
      const color=['#20483a','#397053','#66874c','#93a34e','#bcc665'][Math.min(4,Math.max(0,Math.floor(1.6+Math.sin(a)*1.25+rand()*2)))];
      const d=rand()-.5;
      poly([[u-k,v-k*.4],[u+k*d,v+k],[u+k,v+k*.3],[u-k*d,v-k*.8]],color,null);
    }
    if(flowers)for(let i=0;i<Math.ceil(n/3);i++)dot(x+w*(rand()*2-1),y+h*(rand()-.3),.047,.045,[red,rose,'#ffb58b'][i%3]);
  }
  function pot(x,y,s){
    poly([[x-.23*s,y+.49*s],[x+.23*s,y+.49*s],[x+.16*s,y],[x-.16*s,y]],terra);
    poly([[x-.21*s,y+.46*s],[x-.04*s,y+.46*s],[x-.08*s,y+.04*s],[x-.15*s,y+.04*s]],rose,null);
    box(x-.26*s,y+.43*s,.52*s,.095*s,'#e58149');
    seg(x,y+.5*s,x,y+1.1*s,ink,.043*s);
    for (const side of [-1,1])seg(x,y+.62*s,x+.21*side*s,y+1.17*s,'#684732',.033);
    dot(x,y+1.08*s,.28*s,.418*s,'#315942');
    leaves(x,y+1.08*s,.32*s,.48*s,55,true);
  }
  function upper(x,side){
    const wall=side?'#b47b58':'#e6ad78';
    box(x-.66,3.48,1.32,1.84,wall,null);
    box(x-.58,3.53,1.16,1.72,side?cream:ivory);
    box(x-.46,3.61,.92,1.51,dark);
    for(let i=0;i<2;i++){
      const a=x-.419+i*.445;
      box(a,3.66,.39,1.41,side?'#516568':'#417576',null);
      poly([[a,4.37],[a+.39,4.72],[a+.39,5.07],[a,5.07]],'#87aaa1',null);
      seg(a+.025,4.61,a+.31,4.92,ivory,.012);
      poly([[a,5.07],[a+.18,5.07],[a+.05,4.33],[a+.15,3.66],[a,3.66]],'#edb878',null);
    }
    for(const j of [4.14,4.68])seg(x-.46,j,x+.46,j,dark,.045);
    for(const a of [x-.92,x+.56]){
      box(a,3.62,.36,1.53,side?'#21433f':green);
      for(let i=0;i<11;i++)seg(a+.04,3.7+i*.124,a+.32,3.7+i*.124,green2,.035);
    }
    box(x-.72,5.24,1.44,.105,side?cream:ivory);
    box(x-.72,3.42,1.44,.13,side?shade:cream);
    box(x-.52,3.59,1.04,.2,terra);
    leaves(x,3.84,.58,.13,31,true);
    for(let i=0;i<=10;i++)seg(x-.64+i*.128,3.54,x-.64+i*.128,3.94,ink,.019);
    seg(x-.68,3.94,x+.68,3.94,ink,.04);
  }
  function pane(x,w,door=false){
    box(x,.09,w,2.55,green);
    box(x+.07,.17,w-.14,.47,green2,dark);
    box(x+.114,.226,w-.228,.36,green,brass,.014);
    box(x+.077,.74,w-.154,1.74,dark);
    const a=x+.116,b=x+w-.116;
    box(a,.79,b-a,1.63,'#654739',null);
    box(a,.84,b-a,1.17,'#c9753e',null);
    box(a,.85,b-a,.76,'#eca453',null);
    for(let j=0;j<2;j++){
      const y=1.05+j*.38;
      for(let i=0;i<Math.floor((b-a)/.14);i++){
        const l=a+.04+i*.14,h=.06+.19*rand();
        box(l,y,.075,h,[dark,ivory,terra,'#73442c'][i%4],null);
        seg(l+.037,y+h,l+.037,y+h+.044,ink,.025);
      }
      box(a,y-.07,b-a,.07,ink,null)
    }
    const m=x+w/2;
    seg(m,2.44,m,1.96,dark,.021);
    dot(m,1.895,.115,.11,'#fff4ac');
    poly([[m-.2,1.94],[m-.069,2.08],[m+.069,2.08],[m+.2,1.94]],honey,ink,.021);
    seg(m-.17,1.924,m+.17,1.924,ivory,.033);
    poly([[a,.79],[b,.79],[b,1.14],[a,1.28]],'#3c4e45',null);
    poly([[a,2.41],[a+(b-a)*.59,2.41],[a,1.31]],'#89a699',null);
    for(let j=0;j<3;j++)seg(a+.035+j*.07,1.51,a+.32+j*.07,2.13,'#f8e9bb',.012);
    seg(a,2.16,b,2.16,ink,.046);
    if(!door){seg(m,.78,m,1.72,dark,.055);seg(m,2.14,m,2.44,dark,.055)}
    else{box(a+.1,1.38,b-a-.2,.25,green);seg(a+.18,1.5,b-.18,1.5,ivory,.026);dot(b+.04,1.09,.054,.054,honey,ink)}
    seg(x+.02,.11,x+.02,2.49,brass,.021);
  }
  function wall(w,side=false,back=false){
    box(0,0,w,5.72,side?'#d59c72':'#ffdfae',ink,.052);
    for(let i=0;i<w*9;i++){
      const x=.04+rand()*(w-.4),y=3.35+rand()*2.18;
      seg(x,y,x+.07+rand()*.22,y,side?'#be815f':'#ebb987',.022);
    }
    box(0,5.42,w,.18,shade,null);
    box(0,5.58,w,.14,side?cream:ivory);
    box(0,3.24,w,.14,side?shade:cream);
    box(0,0,w,3.22,green);
    const n=w/2;for(let i=0;i<n;i++)upper(1+2*i,side);
    if(w===6){pane(.1,2.14);pane(2.32,1.36,true);pane(3.76,2.14)}
    else {pane(.12,1.84);pane(2.04,1.84)}
    box(.04,2.65,w-.08,.56,dark);
    box(.14,2.704,w-.28,.45,green,brass,.018);
    if(!back){
      const caption=w===6?'CAFE MODA':'CAFE';
      write(caption,w/2-(caption.length*1.05-(w===6?.93:.42))*.155,2.774,.31,ivory,.037);
    }
    for(const a of [.08,w-.08]){
      box(a-.068,.04,.136,2.6,green2);
      box(a-.095,.02,.19,.24,dark);
      box(a-.094,2.47,.188,.14,brass);
    }
  }
  plane('Café Moda',[-3,0,0]);wall(6);
  plane('East wall',[3,0,0],Z);wall(4,true);
  plane('West wall',[-3,0,-4],[0,0,1]);wall(4,true);
  plane('Courtyard',[3,0,-4],[-1,0,0]);wall(6,false,true);
  plane('Roof',[-3,5.74,0],X,Z,3);
  box(-.19,-.2,6.38,4.4,'#784436',ink,.05);
  for(let i=0;i<17;i++){
    const y=-.18+i*.253;
    box(-.16,y,6.32,.23,i%2?'#ae5538':'#bd6942',ink,.014);
    for(let j=0;j<13;j++)seg(-.15+j*.5+(i%2)*.2,y,-.15+j*.5+(i%2)*.2,y+.234,'#663f33',.012);
  }
  function canopy(x,z,w,U,out){
    const n=Math.round(w/.31),step=w/n;
    let y=2.65,dist=0;
    for(const [len,angle] of [[.59,.24],[.29,.52],[.205,1.02],[.158,Math.PI/2]]){
      const a=Math.cos(angle),b=Math.sin(angle);
      plane('Striped awning',[x+out[0]*dist,y,z+out[2]*dist],U,[out[0]*a,-b,out[2]*a],4);
      for(let i=0;i<n;i++){
        const l=step*i,r=l+step;
        const p=[[l,0],[r,0],[r,len]];
        if(a<.01)p.push(...arc(l+step/2,len,step/2,.083,0,Math.PI,8));else p.push([l,len]);
        poly(p,i%2?(b>.7?'#efbd90':ivory):(b>.7?red:'#e7623e'),null);
        if(a<.01)line(p.slice(2),ink,.019);
      }
      seg(0,0,0,len,ink,.021);seg(w,0,w,len,ink,.021);
      if(a<.01)seg(0,0,w,0,ink,.02);
      y-=len*b;dist+=len*a;
    }
  }
  canopy(-3,.025,6,X,[0,0,1]);canopy(3.025,0,4,Z,X);
  plane('Stone terrace',[-3,-.026,0],X,Z,0);
  box(-1.45,-2.64,9.59,7.43,'#decbb3',ink,.043);
  for(let i=0;i<14;i++){
    const y=-2.63+i*.53;
    seg(-1.45,y,8.14,y,'#ba9e86',.018);
    for(let j=0;j<9;j++){const x=-1.4+j*1.07+i%2*.5;seg(x,y,x,y+.53,'#bc9d81',.012)}
  }
  poly([[0,4],[7.6,4.65],[8,1],[6,-.85],[.1,-.73]],'#ab9180',null);
  for(let x of [.05,1.23,3.9,5.75,7.1])dot(x,-1.41,.71,.33,'#ad8d78');
  function chair(x,y,z,s){
    const d=s>0 ? -1 : 1;
    plane('Bentwood chair',[x+d*.13,y,z],[.5,0,d*.8660254],Y,6);
    for(let i of [-1,1]){seg(.175*i,.47,.235*i,.025,ink,.044);seg(.17*i,.48,-.215*i,.029,ink,.023)}
    line([[-.19,.42],[-.23,.79],...arc(0,.79,.23,.205,Math.PI,0),[.19,.42]],ink,.052);
    for(let j=0;j<3;j++)seg(-.195,.71+j*.065,.195,.71+j*.065,'#b35d30',.053);
    box(-.24,.42,.48,.075,'#c97b3f');
    plane('Chair seat',[x,.45,z],X,Z,7);
    dot(0,0,.234,.234,'#ce824a',ink);
    plane('Chair legs',[x,.01,z],X,Y,6);
    for(const j of [-1,1])seg(j*.164,.45,j*.203,0,ink,.033);
  }
  function table(x,z){
    chair(x-.525,0,z-.1,1);chair(x+.525,0,z+.08,-1);
    plane('Bistro table',[x,0,z],X,Y,7);
    seg(0,.05,0,.76,ink,.074);
    line([[-.29,.018],[-.22,.09],[0,.18],[.22,.09],[.29,.018]],ink,.05);
    plane('Marble top',[x,.745,z],X,Z,8);dot(0,0,.421,.421,ivory,ink);
    plane('Coffee',[x,.754,z],X,Y,9);
    dot(-.115,.02,.16,.026,cream,ink);
    line(arc(-.008,.114,.054,.048),ink,.024);
    poly([[-.213,.167],[-.186,.05],[-.067,.05],[-.04,.167]],ivory);
    dot(-.126,.166,.082,.021,'#794932',ink);
    box(.112,.01,.105,.20,green2);seg(.163,.21,.142,.354,green,.024);dot(.14,.36,.075,.057,terra);
  }
  table(-1.89,1.47);table(1.7,1.47);
  for(const [x,z,s] of [[-2.86,1.11,1.27],[-.79,.67,.86],[2.86,.8,1.25],[3.85,-2.8,1.58]]){
    plane('Potted olive',[x,0,z],X,Y,6);pot(0,0,s);
    plane('Olive branches',[x,0,z],Z,Y,6);
    poly([[-.18*s,.48*s],[.18*s,.48*s],[.14*s,0],[-.14*s,0]],terra);
    seg(0,.47*s,0,1.19*s,ink,.035);
    dot(0,1.08*s,.275*s,.398*s,'#416748');
    leaves(0,1.08*s,.285*s,.451*s,24);
  }
  plane('Today’s menu',[.29,0,1.96],[.9563,0,-.29237],Y,10);
  for(let i of [-1,1])seg(i*.29,0,i*.26,1.06,'#834929',.07);
  box(-.315,.14,.63,.91,'#dc9a54');box(-.27,.2,.54,.79,dark);
  line(arc(0,.835,.12,.065,Math.PI,2*Math.PI),ivory,.022);
  seg(-.13,.835,.13,.835,ivory,.018);seg(-.14,.739,.14,.739,ivory,.018);
  for(let j=0;j<4;j++){seg(-.185,.63-.09*j,.052+rand()*.07,.63-.09*j,cream,.018);dot(.18,.63-.09*j,.016,.016,ivory)}
  plane('Hanging sign',[3,3.18,-.21],X,Y,5);
  line([[0,.62],[1.24,.62],[1.24,.52]],ink,.06);seg(0,.22,.51,.62,ink,.052);
  for(let x of [.56,1.04])seg(x,.62,x,.27,ink,.034);
  dot(.8,.04,.46,.46,dark,ink);line(arc(.8,.04,.398,.398,0,6.283,40),brass,.022);
  line(arc(1,.017,.091,.067),ivory,.037);
  poly([[.585,.05],[1.015,.05],[.97,-.11],[.91,-.145],[.69,-.145],[.63,-.1]],ivory,null);
  seg(.58,-.193,1.02,-.193,ivory,.026);
  for(const x of [.72,.823,.92])line([[x,.099],[x-.03,.15],[x+.026,.223],[x,.267]],ivory,.022);
  // Two diagonal ribs complete the outside corner between the awnings.
  plane('Corner canopy',[3,2.65,0],X,[0,-.492,.870595],4);
  poly([[0,0],[.866,.994],[0,.994]],ivory);
  for(let i=1;i<=3;i++)poly([[0,0],[.123*(2*i-1),.994],[.123*2*i,.994]],red,null);
  plane('Corner shade',[3,2.65,0],[0,0,1],[.870595,-.492,0],4);
  poly([[0,0],[.866,.994],[0,.994]],ivory);
  for(let i=1;i<=3;i++)poly([[0,0],[.123*(2*i-1),.994],[.123*2*i,.994]],red,null);
  return doc;
}
