import {cityPlan,cityDistrict} from '../world/city-plan.mjs';
import {cutoutOK,studioAvailable} from '../world/studio-bridge.mjs?v=city-object-1';
import {localBuildingImage} from '../world/city-object.mjs';
import {streetClient} from './client.mjs';
import {stage} from './stage-config.mjs';

const $=id=>document.getElementById(id),api=streetClient(stage);
const canPublish=()=>studioAvailable(localStorage);
let houses=new Map(),mine=null,chosen=null,loaded=false,busy=false,read=0,signature=null;
const validPlot=n=>Number.isInteger(n)&&n>=0&&n<6;
const status=t=>$('street-status').textContent=t;
function paint(){
 const plots=Object.fromEntries([...houses].map(([i,h])=>[i,{name:h.title,image:h.art}]));
 $('map').innerHTML=cityPlan({plots},0);
 const map=$('map').firstElementChild;const [x,y]=cityDistrict(0);
 map.setAttribute('viewBox',[x-192,y-147,384,264].join(' '));
 map.setAttribute('aria-label','Garden Street, six shared plots');
 $('plots').replaceChildren(...Array.from({length:6},(_,i)=>{
  const b=document.createElement('button');b.type='button';b.dataset.choice=i;b.textContent='Plot '+(i+1)+(houses.has(i)?' · built':'');return b;
 }));
 for(const g of map.querySelectorAll('[data-plot]'))g.setAttribute('tabindex','-1');
 selection(false);
}
function selection(reset=true){
 for(const b of $('plots').children)b.setAttribute('aria-pressed',String(Number(b.dataset.choice)===chosen));
 for(const g of $('map').querySelectorAll('[data-plot]'))g.toggleAttribute('data-selected',chosen===Number(g.dataset.plot));
 const h=houses.get(chosen),edit=mine?.plot===chosen&&!!mine;
 $('plot-kicker').textContent=chosen===null?'THE SHARED STREET':'GARDEN STREET · PLOT '+(chosen+1);
 $('plot-name').textContent=h?.title||(chosen===null?'Explore the neighborhood':'Available plot');
 $('plot-info').textContent=h?('By '+h.artist+' · @'+h.handle):(chosen===null?'Choose a plot to see the building and artist.':'An invited artist can publish a building here.');
 $('art').hidden=!(loaded&&api.signed()&&canPublish()&&validPlot(chosen)&&(edit||!mine&&!h));
 $('withdraw').hidden=!edit;$('publish').textContent=edit?'Update my artwork':'Publish to street';
 if(reset){$('art').reset();$('title').value=edit?(h?.title||mine?.title||''):''}
}
function choose(i){if(!validPlot(i)||busy)return;chosen=i;status('');selection()}
$('plots').onclick=e=>{const b=e.target.closest('[data-choice]');if(b)choose(Number(b.dataset.choice))};
$('map').onclick=e=>{const g=e.target.closest('[data-plot]');if(g)choose(Number(g.dataset.plot))};
function account(){
 const s=api.signed();$('login').hidden=s;$('signout').hidden=!s;$('signin').hidden=!canPublish()||!api.enabled;
}
async function refresh(interactive=false){
 const request=++read;
 try{
  const rows=await api.list();if(request!==read)return;
  if(!Array.isArray(rows))throw Error('Invalid listing');
  if(interactive&&api.signed()){
   try{const current=await api.mine();if(request!==read)return;mine=current;}
   catch{api.clear();mine=null;account();}
  }
  const next=new Map(rows.filter(r=>validPlot(r?.plot)&&typeof r.title==='string'&&r.title.length<=48&&typeof r.artist==='string'&&r.artist.length<=80&&typeof r.handle==='string'&&/^[a-z][a-z0-9_]{2,23}$/.test(r.handle)&&cutoutOK(r.art)).map(r=>[r.plot,r]));
  const stamp=JSON.stringify([...next.values()]);houses=next;loaded=true;
  if(stamp!==signature){signature=stamp;paint()}else selection(false);
  if(interactive)status('You’re seeing the latest published artwork.');
 }catch{if(request===read){loaded=false;status('Couldn’t reach the shared street. Refresh to try again.');selection(false)}}
}
$('refresh').onclick=()=>refresh(true);
$('login').onsubmit=async e=>{
 e.preventDefault();if(busy||!canPublish()||!$('adult').checked)return;
 busy=true;$('login').querySelector('button').disabled=true;
 try{
  mine=await api.login($('email').value.trim(),$('password').value);account();selection();$('account-status').textContent='Signed in to the artist pilot.';
 }catch{$('account-status').textContent='Sign-in requires a verified account invited to this pilot.';}
 finally{$('password').value='';$('login').querySelector('button').disabled=false;busy=false}
};
$('signout').onclick=async()=>{if(busy)return;mine=null;const q=api.logout();account();selection();$('account-status').textContent='Signed out.';await q};
$('art').onsubmit=async e=>{
 e.preventDefault();if(busy||!canPublish()||!api.signed()||!loaded||$('art').hidden||!$('consent').checked)return;
 const id=chosen,rev=mine?.plot===id?mine.rev:null,title=$('title').value.trim(),f=$('file').files[0];
 busy=true;$('publish').disabled=true;$('withdraw').disabled=true;
 try{
  const art=f?await localBuildingImage(f,$('remove-paper').checked):rev?houses.get(id)?.art:null;
  if(!cutoutOK(art)||!title)throw Error('Choose a building image and give it a title.');
  if(!canPublish())throw Error('Artist publishing is unavailable.');
  const saved=await api.publish(id,title,art,rev);mine={plot:id,rev:saved,title};
  await refresh();selection();status('Artwork published. Other visitors can see it now.');
 }catch(e){if(e.status===409)await refresh(true);status(e.status===409?'The plot or version changed. Refresh before trying again.':e.message||'Artwork was not published.');}
 finally{busy=false;$('publish').disabled=false;$('withdraw').disabled=false}
};
$('withdraw').onclick=async()=>{
 if(busy||!mine||mine.plot!==chosen||!canPublish()||!confirm('Take your artwork down from the shared street? Your original file is not affected.'))return;
 busy=true;$('withdraw').disabled=true;
 try{if(!await api.withdraw(mine.plot,mine.rev))throw Error('The published version changed.');mine=null;await refresh();selection();status('Artwork removed from the shared street.');}
 catch(e){status(e.message||'Could not take down artwork.');}
 finally{busy=false;$('withdraw').disabled=false}
};
paint();account();
if(api.enabled){
 refresh();
 setInterval(()=>{if(!document.hidden&&!busy){if(!api.signed()) {mine=null;account();selection(false)}refresh()}},30000);
}else{status('This is not connected to the pilot database. Your local city is unchanged.');}
