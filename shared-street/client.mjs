export function streetClient(raw,fetcher=globalThis.fetch,now=()=>Date.now()){
 const cfg=raw?.url==='https://hwuetonknphmpnnnvjhi.supabase.co'&&/^sb_publishable_[A-Za-z0-9_-]{12,}$/.test(raw.key||'')?raw:null;
 let session=null,epoch=0;
 const clear=()=>{session=null;epoch++};
 const signed=()=>!!session&&session.exp>now()/1000;
 async function send(path,body,bearer){
  if(!cfg)throw new Error('This street is not connected.');
  const headers={apikey:cfg.key,'Content-Type':'application/json'};
  if(bearer)headers.Authorization='Bearer '+bearer;
  const r=await fetcher(cfg.url+path,{method:'POST',headers,body:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error'});
  if(!r.ok){const error=new Error('Could not complete the request.');error.status=r.status;throw error}
  if(r.status===204)return null;
  return r.json();
 }
 function rpc(name,o={},privateCall=false){
  if(privateCall&&!signed())throw new Error('Sign in again.');
  return send('/rest/v1/rpc/ps_street_'+name+'_v1',o,privateCall?session.token:null);
 }
 return {
  enabled:!!cfg,signed,clear,localScope:()=>signed()?session.owner:null,
  async login(email,password){
   clear();const marker=epoch,v=await send('/auth/v1/token?grant_type=password',{email,password});
   const exp=Number(v?.expires_at)||now()/1000+Math.min(Number(v?.expires_in)||0,3600);
   if(marker!==epoch||!v?.access_token||!v.user?.email_confirmed_at||v.user.is_anonymous||exp<=now()/1000)throw Error('Use a verified invited account.');
   session={token:v.access_token,exp,owner:typeof v.user.id==='string'&&/^[a-f0-9-]{36}$/i.test(v.user.id)?v.user.id:null};
   try{return await rpc('mine',{},true)}catch(e){clear();throw e}
  },
  async logout(){const token=signed()?session.token:null;clear();if(token)try{await send('/auth/v1/logout?scope=local',{},token)}catch{}},
  list:()=>rpc('map_placement'),mine:()=>rpc('mine',{},true),
  details:()=>rpc('details'),detailsMine:()=>rpc('details_mine',{},true),
  interior:(p,t,a,h,r)=>rpc('set_interior',{p_plot:p,p_title:t,p_art:a,p_consent:true,p_house_revision:h,p_interior_revision:r},true),
  removeInterior:(p,h,r)=>rpc('withdraw_interior',{p_plot:p,p_house_revision:h,p_interior_revision:r},true),
  landscape:(z,p,r)=>rpc('set_landscape',{p_zone:z,p_preset:p,p_revision:r},true),
  publish:(i,t,a,r)=>rpc('publish',{p_plot:i,p_title:t,p_art:a,p_consent:true,p_revision:r},true),
  publishPlacement:(i,t,a,r,p)=>rpc('publish_placement',{p_plot:i,p_title:t,p_art:a,p_consent:true,p_revision:r,p_scale:p.scale,p_angle:p.angle,p_lean:p.lean,p_depth:p.depth,p_x:p.x,p_y:p.y},true),
  withdraw:(i,r)=>rpc('withdraw',{p_plot:i,p_revision:r},true)
 };
}
