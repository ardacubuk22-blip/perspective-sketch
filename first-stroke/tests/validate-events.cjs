const Ajv=require('ajv/dist/2020'),fs=require('fs');const ajv=new Ajv({strict:false});
const v=ajv.compile(JSON.parse(fs.readFileSync(process.argv[3]||__dirname+'/schema.json','utf8')));
const evs=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));let bad=0;const types={};
for(const e of evs){types[e.type]=(types[e.type]||0)+1;if(!v(e)){bad++;if(bad<6)console.log('INVALID',e.type,JSON.stringify(e.payload).slice(0,160),ajv.errorsText(v.errors).slice(0,200));}}
console.log('events',evs.length,'invalid',bad,JSON.stringify(types));process.exitCode=bad?1:0;
