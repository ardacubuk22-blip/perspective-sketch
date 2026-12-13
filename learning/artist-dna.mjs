// Session-only practice evidence, not a talent score or mastery profile.
export function artistDNA(records){
  const valid=Array.isArray(records)?records.filter(e=>e&&['room-a','room-b'].includes(e.attemptId)&&e.lessonId==='room'&&e.source==='verified-exercise-v1'&&e.completed===true&&e.kind==='independent'&&e.assisted===false&&[e.coverage,e.offTarget].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1)):[];
  const distinct=[...new Map(valid.map(e=>[e.attemptId,e])).values()];
  const count=distinct.length;
  return {scope:'this-session',skills:[
    {id:'convergence',label:'Line convergence to a marked point',status:count===0?'not-measured':count===1?'one-check':'two-checks',count,coverage:count?Math.min(...distinct.map(e=>e.coverage)):null,offTarget:count?Math.max(...distinct.map(e=>e.offTarget)):null},
    ...[['vp','Find a vanishing point'],['line','Line control'],['space','Spatial construction'],['light','Light and shadow'],['composition','Composition']].map(([id,label])=>({id,label,status:'not-measured',count:0,coverage:null,offTarget:null}))
  ]};
}
