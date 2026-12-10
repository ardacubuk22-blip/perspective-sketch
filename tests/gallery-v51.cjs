// Node-only regression suite; mock DOM, no WebGL or physical device testing.
const fs=require('node:fs');const path=require('node:path');
async function run(source){
const results=[];function check(name,ok){if(!ok)throw Error(name);results.push(name)}
class Node {
constructor(tag){this.tag=tag;this.children=[];this.events={};this.attributes={};this.dataset={};this.style={};this.classList={add:()=>{}};this.isConnected=true;this.hidden=false;this.disabled=false;this.textContent=''}
append(n){this.children.push(n);n.parent=this;if(n.tag==='script')n.onerror?.()}
prepend(n){this.children.unshift(n);n.parent=this}
replaceChildren(){this.children=[]}
setAttribute(k,v){this.attributes[k]=String(v)}
addEventListener(k,f){(this.events[k]??=[]).push(f)}
removeEventListener(k,f){this.events[k]=(this.events[k]||[]).filter(x=>x!==f)}
click(){if(!this.disabled)for(const fn of this.events.click||[])fn({})}
focus(){this.focused=true}
remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
querySelector(tag){return this.children.find(n=>n.tag===tag)||null}
}
const document=new Node('document');document.hidden=false;document.head=new Node('head');document.createElement=t=>new Node(t);
const window=new Node('window');window.matchMedia=()=>({matches:false});
new Function('window','document','requestAnimationFrame','cancelAnimationFrame',source)(window,document,()=>1,()=>{});
const a=window.PerspectiveGallery3D;
check('version',a.version===51);
check('empty layout',a.layout(0).length===0);
check('single layout',a.layout(1).length===1);
check('eight artwork cap',a.layout(99).length===8);
check('alternating walls',a.layout(2)[0].side===-1&&a.layout(2)[1].side===1);
check('landscape ratio',a.fit(200,100)[0]/a.fit(200,100)[1]===2);
check('portrait ratio',Math.abs(a.fit(100,200)[0]/a.fit(100,200)[1]-.5)<1e-9);
check('invalid dimensions',a.fit(0,0)[0]===1.7);
check('style allowlist',a.styleOf('constructor')==='classic');
check('mobile pixel cap',a.quality(350,3)===1.25);
check('desktop pixel cap',a.quality(1000,3)===1.75);
check('economy',a.quality(1000,3,'economy')===1);
check('valid price',a.priceOf({price:100,currency:'USD'}).includes('100'));
check('negative price',a.priceOf({price:-1,currency:'USD'})==='Price not listed');
check('over-limit price',a.priceOf({price:1000001,currency:'USD'})==='Price not listed');
check('invalid currency',a.priceOf({price:10,currency:'BTC'})==='Price not listed');
check('room limits',a.walkBounds(8).min<a.walkBounds(1).min);
check('external image rejected',!a.validImage('https://example.com'));
check('jpeg allowed',a.validImage('data:image/jpeg;base64,AAAA'));
check('blob allowed',a.validImage('blob:test'));
const flatten=n=>[n,...n.children.flatMap(flatten)];
const find=(r,cls)=>flatten(r).find(n=>n.className===cls);
const button=(r,t)=>flatten(r).find(n=>n.tag==='button'&&n.textContent===t);
const root=new Node('div');let closed=0;
const empty=a.mount(root,{artworks:[],onClose:()=>closed++});
check('empty message',find(root,'ig-status').textContent.includes('No artwork'));
check('empty navigation disabled',button(root,'Next →').disabled);
check('empty audio disabled',button(root,'Play ambience').disabled);
button(root,'Exit 3D').click();check('exit callback',closed===1);empty();
const image='data:image/jpeg;base64,AAAA';
const rows=[{title:'First',image,price:12,currency:'USD'},{title:'Second',image}];
const dispose=a.mount(root,{style:'atelier',artworks:rows});
check('theme applied',root.dataset.galleryTheme==='atelier');
check('initial selection',find(root,'ig-count').textContent==='1 / 2');
button(root,'Next →').click();check('next selection',find(root,'ig-count').textContent==='2 / 2');
check('last next disabled',button(root,'Next →').disabled);
button(root,'← Previous').click();check('previous selection',find(root,'ig-count').textContent==='1 / 2');
button(root,'Study artwork').click();check('study open',!find(root,'ig-study').hidden);
button(root,'Close study').click();check('study closes and restores focus',find(root,'ig-study').hidden&&button(root,'Study artwork').focused);
button(root,'2D catalogue').click();check('catalogue open',!find(root,'ig-catalogue').hidden&&find(root,'ig-stage').hidden);
button(root,'3D gallery').click();check('catalogue closes',find(root,'ig-catalogue').hidden&&!find(root,'ig-stage').hidden);
const map=find(root,'ig-map');map.children[1].click();check('map selects artwork',find(root,'ig-count').textContent==='2 / 2');
for(let i=0;i<12;i++)await Promise.resolve();
check('engine-load failure opens catalogue',!find(root,'ig-catalogue').hidden&&button(root,'2D catalogue only').disabled);
check('failure status visible',!find(root,'ig-status').hidden);
dispose();check('listeners cleaned',Object.values(document.events).every(arr=>arr.length===0));
return results;
}
run(fs.readFileSync(path.join(__dirname,'../gallery-3d-v50.js'),'utf8')).then(r=>{for(const name of r)console.log('PASS '+name);console.log(r.length+' checks passed')}).catch(e=>{console.error(e);process.exitCode=1});
