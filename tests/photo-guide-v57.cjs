// Real grayscale raster detection and classification checks; synthetic images, not photographs.
const fs=require('node:fs'),path=require('node:path');
function run(source){
 const start=source.indexOf("function pvSegments("),end=source.indexOf("/* ---------- v75: Photo Guide",start);
 const {pvDetect,pvClassify}=new Function(source.slice(start,end)+";return {pvDetect,pvClassify};")();
 const w=480,h=320,passed=[];const check=(name,v)=>{if(!v)throw Error(name);passed.push(name)};
 function raster(families){const g=new Float32Array(w*h).fill(240);function line(a,b){const steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*2);for(let i=0;i<=steps;i++){let x=Math.round(a[0]+(b[0]-a[0])*i/steps),y=Math.round(a[1]+(b[1]-a[1])*i/steps);for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)if(x+k>=0&&x+k<w&&y+j>=0&&y+j<h)g[(y+j)*w+x+k]=20}}for(const [v,ends] of families)for(const p of ends)line([v[0]+(p[0]-v[0])*.25,v[1]+(p[1]-v[1])*.25],p);return g}
 const left=pvDetect(raster([[[100,115],[[0,0],[0,310],[440,0],[440,300],[460,165]]]]),w,h);
 const right=pvDetect(raster([[[360,190],[[0,0],[0,310],[470,0],[470,310],[25,140]]]]),w,h);
 const two=pvDetect(raster([[[-140,110],[[460,20],[460,70],[460,210],[460,300]]],[[620,115],[[20,30],[20,70],[20,230],[20,300]]]]),w,h);
 check('left detected from pixels',left.mode===1&&Math.hypot(left.H[0].x-100,left.H[0].y-115)<6);
 check('right detected from pixels',right.mode===1&&Math.hypot(right.H[0].x-360,right.H[0].y-190)<6);
 check('distinct photo gives distinct VP',Math.abs(left.H[0].x-right.H[0].x)>200);
 check('two VPs outside image',two.mode===2&&Math.hypot(two.H[0].x+140,two.H[0].y-110)<12&&Math.hypot(two.H[1].x-620,two.H[1].y-115)<12);
 check('horizon follows both points',Math.abs(two.hz-112.5)<8);
 check('blank no VP',pvDetect(new Float32Array(w*h).fill(200),w,h).mode===0);
 const candidate=(x,y,score,n=4)=>({x,y,score,n,fin:true,dist:2,vert:false,dir:[1,0]});
 const weak=pvClassify([], [candidate(-100,90,.4),candidate(700,120,.061)],w,h);
 check('weak second direction recovered',weak.mode===2&&weak.support[1]===6);
 check('weak direction explicitly tentative',weak.tentative[1]===true&&weak.tentative[0]===false);
 check('no fabricated second VP',pvClassify([], [candidate(-100,90,.4)],w,h).mode===1);
 check('below original threshold ignored',pvClassify([], [candidate(100,90,.039)],w,h).mode===0);
 check('near duplicate rejected',pvClassify([], [candidate(100,90,.4),candidate(110,92,.2)],w,h).mode===1);
 check('tilt retained',Math.abs(weak.roll-Math.atan2(30,800))<1e-9);
 for(const anchor of ['ps.photo.tentative?.[l.k]','psreanalyze','ps.guides=!!r.mode','ps.photoHidden=reanalysis?oldHidden:false','if(!reanalysis)ps.undo=[]','psDraftSave();toast(r.mode','fit.x+(sc*','ps!==owner||ps.photoRequest!==request'])check('integration '+anchor,source.includes(anchor));
 return passed;
}
for(const name of run(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8')))console.log('PASS '+name);
