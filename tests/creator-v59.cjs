const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('creator-network-v58.js','utf8'),sql=fs.readFileSync('supabase/creator-v59-staging.sql','utf8');
const ctx={window:{},Date};vm.runInNewContext(src,ctx);const a=ctx.window.PS59,b=ctx.window.PS58;
let n=0;const ok=(v)=>{assert.ok(v);n++};
for(const k of ['artwork','post','story','class','listing','promotion']){ok(a.validSocial({kind:k,title:' x ',body:' y '}).p_title==='x');ok(a.validSocial({kind:k,title:'x'}).p_submit===false)}
for(const k of ['artwork','post','story'])ok(a.validSocial({kind:k,title:'x',submit:true}).p_submit===true);
for(const raw of [{kind:'class',title:'x',submit:true},{kind:'listing',title:'x',submit:true},{kind:'promotion',title:'x',submit:true},{kind:'bad',title:'x'},{kind:'__proto__',title:'x'},{kind:'post',title:' '},{kind:'post',title:'x'.repeat(81)},{kind:'post',title:'x',body:'x'.repeat(1501)}]){assert.throws(()=>a.validSocial(raw));n++}
const calls=[],api=a.socialApi((name,p)=>{calls.push([name,p]);return true});
api.mine();api.visibility(true);api.visibility(false);api.add({kind:'post',title:'x'});api.remove('id');api.feed(true);api.relation('artist','follow');api.relation('artist','block');api.report('id','rights');
ok(calls.length===9);ok(calls[1][0]==='ps59_public'&&calls[1][1].p_publish);ok(!calls[2][1].p_publish);ok(calls[5][1].p_following);ok(calls[7][1].p_action==='block');
assert.throws(()=>api.relation('artist','admin'));n++;assert.throws(()=>api.report('id','x'));n++;
ok(!b.makeClient(null,()=>{}).social);ok(!b.makeClient({url:'https://test.supabase.co',key:'sb_publishable_abcdefghijkl'},()=>{}).social);ok(!!b.makeClient({url:'https://test.supabase.co',key:'sb_publishable_abcdefghijkl',social:true},()=>{}).social);
for(const s of ['force row level security','from public,anon,authenticated','public.ps_creator_verified()','owner_id=u','state=\'approved\'','i.expires_at>now()','for update','p_submit is true','public.ps59_blocks','check(kind in (\'artwork\',\'post\',\'story\') or state=\'draft\')','limit 30','on delete cascade'])ok(sql.includes(s));
ok(a.socialMarkup().includes('PRIVATE STAGING'));ok(a.socialMarkup().includes('Payments, balances and bookings are not connected'));
console.log(n+' V59 validation/mock/SQL-anchor assertions passed');
