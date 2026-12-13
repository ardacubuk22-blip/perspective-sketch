// These are optional drawing guides, never part of saved artist ink or placement.
export const STUDIES=Object.freeze([
 ['blank','Blank canvas'],['street-eye','Street · eye level'],['street-low','Street · low horizon'],['facade','Facade & walls'],['garden','Garden & grounds'],['vehicle','Vehicle'],['shop','Interior / shop']
]);
// One-point boxes: receding right edges converge to the same vanishing point.
const streetBox=hy=>{const x=490,t=.42,rx=300+(x-300)*t,top=160+(hy-160)*t,bottom=520+(hy-520)*t;return 'M55 '+hy+'H585 M130 160H300V520H130Z M300 160L'+rx+' '+top+'V'+bottom+'L300 520 M300 160L'+x+' '+hy+' M300 520L'+x+' '+hy;};
const GUIDES=Object.freeze({
 'street-eye':streetBox(300),'street-low':streetBox(465),
 facade:'M55 205H585 M320 205L102 324H470L320 205 M102 324V522H470V324 M286 324V522 M102 394H470 M102 458H470',
 garden:'M86 82H554V558H86Z M86 321H554 M320 82V558 M105 104H250V246H105Z M390 392H534V535H390Z',
 vehicle:'M56 391H584 M70 280H570 M164 209H460 M128 389a45 45 0 1 0 90 0a45 45 0 1 0-90 0 M422 389a45 45 0 1 0 90 0a45 45 0 1 0-90 0 M100 389L145 318L242 297L287 237H411L459 297L535 325L561 389',
 shop:'M84 80H556V544H370M270 544H84V80 M84 200H556 M84 400H556 M244 80V544 M396 80V544 M270 544V445A100 100 0 0 1 370 544'
});
export function guide(id){
 if(!Object.hasOwn(GUIDES,id))return '';
 return '<g data-study-guide="'+id+'" aria-hidden="true" pointer-events="none"><path d="'+GUIDES[id]+'" fill="none" stroke="#7b968d" stroke-width="2" stroke-dasharray="7 7" opacity=".68"/></g>';
}
