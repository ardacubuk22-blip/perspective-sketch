// Dialogue is static editorial copy, not player data or a new progression system.
const BRIEFS=Object.freeze({
 road:Object.freeze({line:'This is where our district begins.',goal:'Trace two lines to the same vanishing point.',reward:'A road and your first six city plots'}),
 house:Object.freeze({line:'The road needs its first neighbor.',goal:'Draw the edges of a house so they meet in perspective.',reward:'The district’s first house'}),
 car:Object.freeze({line:'Let’s give this street something to drive.',goal:'Complete the guided car sketch in Design Garage.',reward:'A concept car for the city'}),
 atelier:Object.freeze({line:'Not every mark needs a ruler.',goal:'Make an original sketch with at least three strokes.',reward:'Your personal studio'}),
 gallery:Object.freeze({line:'The district is ready to see your work.',goal:'Give your drawing a title and open your exhibition.',reward:'Your gallery in the city'})
});
export const briefing=id=>Object.hasOwn(BRIEFS,id)?BRIEFS[id]:null;
