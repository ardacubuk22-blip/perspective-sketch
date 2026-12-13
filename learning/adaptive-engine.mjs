// Perspective Sketch — Adaptive Learning V1 experimental pure policy.
// No storage, network, UI or analytics; the evidence adapter is deliberately not implemented.
// Never pass lesson completion, tracing scores, paper bookmarks, XP or streaks as verified evidence.
export function recommendPractice(input) {
  const {mode,consent,lessonId,previousLessonId,nextLessonId,evidence,choice}=input||{};
  const known=new Set(['box1','box2','tree','dog','bookshelf','road','room','stairs','street']);
  const valid=id=>typeof id==='string'&&known.has(id);
  const studio={action:'studio',lessonId:null,reason:'free-choice',confidence:'unmeasured'};
  if(mode!=='adult'||consent!==true)return {action:'none',lessonId:null,reason:'not-enabled',confidence:'unmeasured'};
  if(choice==='studio')return studio;
  if(!valid(lessonId))return {action:'none',lessonId:null,reason:'unsupported-lesson',confidence:'unmeasured'};
  const repeat=(reason,confidence='unmeasured')=>({action:'repeat',lessonId,reason,confidence});
  const unit=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1;
  // Ordered by capture time by the future adapter, not by a user-facing score.
  const records=Array.isArray(evidence)?evidence.slice(-8).filter(e=>e&&e.lessonId===lessonId&&e.source==='verified-exercise-v1'&&['guided','independent'].includes(e.kind)&&typeof e.assisted==='boolean'&&e.completed===true&&unit(e.coverage)&&unit(e.offTarget)&&typeof e.attemptId==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(e.attemptId)):[];
  const unique=[];const seen=new Set();
  for(let i=records.length-1;i>=0;i--){const e=records[i];if(!seen.has(e.attemptId)){seen.add(e.attemptId);unique.push(e)}}
  const recent=unique.slice(0,3);
  if(!recent.length)return repeat('no-valid-evidence');
  const weak=e=>e.coverage<.65||e.offTarget>.35;
  const strong=e=>e.kind==='independent'&&!e.assisted&&e.coverage>=.85&&e.offTarget<=.15;
  // Pilot thresholds, not validated standards of artistic ability.
  if(recent.length>=2&&weak(recent[0])&&weak(recent[1])){
    if(valid(previousLessonId)&&previousLessonId!==lessonId)return {action:'easier',lessonId:previousLessonId,reason:'two-difficult-attempts',confidence:'practice-only'};
    return repeat('two-difficult-attempts','practice-only');
  }
  if(recent.length>=2&&strong(recent[0])&&strong(recent[1])){
    if(valid(nextLessonId)&&nextLessonId!==lessonId)return {action:'next',lessonId:nextLessonId,reason:'two-independent-checks',confidence:'practice-only'};
    return {...studio,reason:'two-independent-checks',confidence:'practice-only'};
  }
  return repeat(weak(recent[0])?'try-again':recent[0].kind==='guided'||recent[0].assisted?'try-without-guide':'confirm-with-another-check','practice-only');
}
