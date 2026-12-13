// Optional editorial guidance, not an AI chat, emotional assessment or human communication.
export function mentorAdvice({mode,requested,result,recommendation}={}){
 if(mode!=='adult'||requested!==true||result?.valid!==true)return null;
 const unit=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1;
 if(!unit(result.coverage)||!unit(result.offTarget)||!Array.isArray(result.perRay)||result.perRay.length!==3||!result.perRay.every(unit)||Math.abs(Math.min(...result.perRay)-result.coverage)>1e-9)return null;
 if(result.coverage<.65)return {id:'coverage',observation:'Some of the intended lines are still missing.',suggestion:'Try one line at a time. Start at a circle and draw toward VP.'};
 if(result.offTarget>.35)return {id:'direction',observation:'Some of your ink falls outside the target paths.',suggestion:'Look toward VP before moving your pencil. A slower practice pass is optional.'};
 if(result.assisted===true)return {id:'guided',observation:'This was guided practice.',suggestion:'On a different layout, try looking at VP before each line without showing the visual hint. You can also keep sketching freely.'};
 if(result.coverage>=.85&&result.offTarget<=.15&&recommendation?.action==='studio'&&recommendation.reason==='two-independent-checks')return {id:'creative-transfer',observation:'Both layouts have enough evidence for the current practice recommendation.',suggestion:'Try drawing a hallway or a room in Studio. This is an invitation, not a mastery score.'};
 if(result.coverage>=.85&&result.offTarget<=.15)return {id:'second-layout',observation:'The direction of your lines is working in this layout.',suggestion:'On another layout, look at VP before each stroke rather than following the edge of the screen.'};
 return {id:'refine',observation:'Your lines cover part of the intended paths.',suggestion:'Try another freehand pass, or move on to your own sketch. Either choice is fine.'};
}
