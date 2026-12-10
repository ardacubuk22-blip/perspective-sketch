// Integrated from ChatGPT (Technical Director) v0.5 candidate: perspective-sketch-beta@80f3da4 first-stroke/first-stroke-road.mjs. Copied unchanged below this line.
// First Stroke S6: v0.5 provisional cued-transfer geometry. No DOM, network, or snapped ink.
// Input: normalized points and VP; viewport is actual content rect in CSS pixels.
// acceptedSides: previously accepted 'left'/'right'. Return bottom normalized, for generated scenery only.
export function assessRoad({viewport, vp, points, acceptedSides=[]}) {
 const fail=(reason="geometry",angleDeg=null,verdict="hint")=>({verdict,reason,angleDeg,coverage:null,coveredIntervals:[],side:null,bottom:null});
 const W=viewport?.widthCss,H=viewport?.heightCss;
 const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
 if(!Number.isFinite(W)||!Number.isFinite(H)||W<=0||H<=0||!valid(vp)||vp.y>=.95||!Array.isArray(points)||!points.every(valid)||points.length<2) return fail("short");
 const V=[vp.x*W,vp.y*H],D=H-V[1],raw=points.map(p=>[p.x*W,p.y*H]);
 let L=0,mx=0,my=0,mxx=0,myy=0,mxy=0,lo=Infinity,hi=-Infinity;
 for(const [x,y] of raw){lo=Math.min(lo,y);hi=Math.max(hi,y);}
 for(let i=1;i<raw.length;i++){
 const [a,b]=raw[i-1],[c,d]=raw[i],l=Math.hypot(c-a,d-b);
 if(l===0)continue;
 L+=l;mx+=l*(a+c)/2;my+=l*(b+d)/2;mxx+=l*(a*a+a*c+c*c)/3;myy+=l*(b*b+b*d+d*d)/3;mxy+=l*(2*a*b+a*d+c*b+2*c*d)/6;
 }
 if(L<1e-8||hi-lo<.40*D||hi<V[1]+.75*D||lo>V[1]+.35*(hi-V[1]))return fail("short");
 // Allow a bounded overshoot through the VP; assess ALL raw points, never filter or join gaps.
 if(lo<V[1]-.15*D)return fail();
 mx/=L;my/=L;const xx=Math.max(0,mxx/L-mx*mx),yy=Math.max(0,myy/L-my*my),xy=mxy/L-mx*my;
 const theta=.5*Math.atan2(2*xy,xx-yy),ux=Math.cos(theta),uy=Math.sin(theta);
 // Anchor the angle at the fitted line's lowest sampled height, not its centroid.
 // This avoids amplifying identical heading errors as the stroke gets closer to the VP.
 if(Math.abs(uy)<1e-8)return fail();
 const bottomX=mx+(hi-my)*ux/uy;
 const vx=V[0]-bottomX,vy=V[1]-hi,vl=Math.hypot(vx,vy);
 if(vl<1e-8||Math.abs(uy)<1e-8)return fail();
 const angle=Math.atan2(Math.abs(ux*vy-uy*vx),Math.abs(ux*vx+uy*vy))*180/Math.PI;
 const projections=raw.map(([x,y])=>(x-mx)*ux+(y-my)*uy);
 let min=Infinity,max=-Infinity,dev=0;
 for(let i=0;i<raw.length;i++){min=Math.min(min,projections[i]);max=Math.max(max,projections[i]);dev=Math.max(dev,Math.abs(-(raw[i][0]-mx)*uy+(raw[i][1]-my)*ux));}
 const span=max-min,rms=Math.sqrt(Math.max(0,(xx+yy-Math.hypot(xx-yy,2*xy))/2));
 if(span/L<.78||rms/span>.035||dev/span>.10)return fail("geometry",angle);
 if(angle>12+1e-8)return fail("geometry",angle,"retry");
 if(angle>6+1e-8)return fail("geometry",angle);
 const side=bottomX<V[0]?"left":"right";
 if(Math.abs(bottomX-V[0])<.07*W||acceptedSides.includes(side)||bottomX<-.025*W||bottomX>1.025*W)return fail("geometry",angle);
 return {verdict:"pass",reason:"none",angleDeg:angle,coverage:null,coveredIntervals:[],side,bottom:{x:Math.max(0,Math.min(1,bottomX/W)),y:hi/H}};
}
