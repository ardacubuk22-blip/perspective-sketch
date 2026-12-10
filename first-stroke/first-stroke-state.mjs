// Authored by ChatGPT (Technical Director). Source: perspective-sketch-beta@c4182dc first-stroke/first-stroke-state.mjs. Copied unchanged below this line.
// Pure local transition controller. UI adapter supplies state-entry IDs and geometry results.
// Raw points remain owned by input adapter; never synthesize or mutate learner ink here.
export function createFirstStroke() {
 let sequence=1,state="S0",active=null,pending=null,roads=[],guided=[],choice=null,seen=new Set(),hinted=false;
 const stateId=()=>`${state}-${sequence}`;
 const snapshot=()=>({state,stateId:stateId(),active:active&&{...active},pending:pending&&{...pending},roads:roads.map(x=>({...x})),guided:guided.map(x=>({...x})),choice,hinted});
 const go=next=>{state=next;sequence++;active=null;pending=null;};
 function dispatch(a){
 const out=(ok,reason=null)=>({ok,reason,...snapshot()});
 if(!a||a.stateId!==stateId())return out(false,"stale");
 const drawing=["S1","S2","S6"].includes(state)&&!(state==="S6"&&roads.length===2);
 const expected=state==="S1"?"left":state==="S2"?"right":"road"+(roads.length+1);
 switch(a.type){
 case "skip":case "anim.done":
 if(state==="S0"&&(a.type==="skip"||a.animationId==="intro")){go("S1");return out(true);}
 return out(false,"not-transition");
 case "stroke.start":
 if(!drawing||active||pending||typeof a.strokeId!=="string"||!a.strokeId||seen.has(a.strokeId)||!Number.isInteger(a.pointerId))return out(false,"not-ready");
 seen.add(a.strokeId);active={strokeId:a.strokeId,pointerId:a.pointerId};return out(true);
 case "stroke.move":case "stroke.end":case "stroke.cancel":
 if(!active||active.strokeId!==a.strokeId||active.pointerId!==a.pointerId)return out(false,"wrong-pointer");
 if(a.type==="stroke.end"){pending={strokeId:a.strokeId,assisted:false};active=null;}
 if(a.type==="stroke.cancel")active=null;
 return out(true);
 case "assist":
 if(!drawing||state==="S6"||active||pending||typeof a.strokeId!=="string"||!a.strokeId||seen.has(a.strokeId))return out(false,"not-ready");
 seen.add(a.strokeId);pending={strokeId:a.strokeId,assisted:true};return out(true);
 case "assess.result":
 if(!drawing||!pending||a.strokeId!==pending.strokeId||a.target!==expected||!["pass","hint","retry"].includes(a.verdict))return out(false,"unexpected-result");
 if(state==="S6"&&a.verdict==="pass"&&(!["left","right"].includes(a.side)||roads.some(r=>r.side===a.side)))return out(false,"wrong-side");
 const assisted=pending.assisted;pending=null;
 if(a.verdict!=="pass")return out(true);
 if(state==="S1"||state==="S2"){guided.push({target:expected,assisted,strokeId:a.strokeId});go(state==="S1"?"S2":"S3");}
 else roads.push({side:a.side,strokeId:a.strokeId,hinted});
 return out(true);
 case "hint.show":
 if(!drawing||a.target!==expected)return out(false,"wrong-target");
 if(state==="S6")hinted=true;
 return out(true);
 case "replay":
 if(state!=="S4")return out(false,"wrong-state");
 go("S4");return out(true);
 case "undo":
 if(state!=="S6"||active||pending||roads.length===0)return out(false,"not-ready");
 roads.pop();return out(true);
 case "continue":
 if(state==="S3")go("S4");else if(state==="S4")go("S5");else if(state==="S5")go("S6");else if(state==="S6"&&roads.length===2&&!active&&!pending)go("S7");else if(state==="S7")go("S8");else return out(false,"not-ready");
 return out(true);
 case "next.choose":
 if(state!=="S8"||choice!==null||!["rooms","streets","vehicles"].includes(a.choiceId))return out(false,"wrong-choice");
 choice=a.choiceId;return out(true);
 default:return out(false,"unknown-action");
 }
 }
 return {snapshot,dispatch};
}
