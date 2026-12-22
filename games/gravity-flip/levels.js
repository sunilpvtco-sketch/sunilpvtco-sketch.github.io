// PROTOTYPE - NOT FOR PRODUCTION
// The 8 hand-made levels, as data. Each map is a list of pieces, left to right; a tile is 40 px.
//   run n         plain corridor, n columns
//   gf n / gc n   a gap in the floor / in the ceiling (stay on the other side)
//   sf n / sc n   spikes on the floor / on the ceiling
//   stf h n       floor raised h tiles (a wall to crash into from the floor)
//   stc h n       ceiling lowered h tiles
//   isl n         a floating island: floor and ceiling fall away, cling above or below it
//   saw n P ph    a saw rising and falling in the middle of n columns, P seconds a cycle, phase ph
//   rs n P ph     pulsing spikes: floor and ceiling take turns, P seconds a cycle, phase ph
//   cp            a checkpoint
//   end           the exit gate
// Markers take no columns: they act from the next piece on.
//   cf n / cc n   n coins along the floor / ceiling      cu / cd   4 coins on a flip arc up / down
//   nf n          a no-flip zone over the next n columns  tut up|down  level 1's tap lesson
//   hint WORDS    words painted on the wall (underscores are spaces)
window.LEVELS = [
  { name: 'First Flip', hue: 190, map: `
    run 10, hint TAP_TO_FLIP_GRAVITY, run 8, tut up, cc 4, gf 8, run 6, tut down, cf 3, sc 7,
    run 8, gc 6, run 8, cp, run 4, sf 3, run 7, sc 3, run 7, cu, run 5, gf 10, run 4, stf 2 6,
    run 6, cd, run 6, cp, run 4, cc 4, sf 4, run 5, sc 4, run 5, sf 4, run 10, end` },

  { name: 'Quick Pairs', hue: 280, map: `
    run 10, cc 4, sf 4, run 4, cf 3, sc 4, run 4, sf 4, run 6, gf 6, run 3, gc 6, run 3, gf 6,
    run 6, cp, run 3, sf 3, run 2, sc 3, run 2, sf 3, run 2, sc 3, run 6, cf 6, stc 2 8, run 3,
    cc 6, stf 2 8, run 6, cp, run 3, cu, run 4, gf 12, run 2, gc 4, run 2, gf 4, run 2, gc 4,
    run 6, cc 4, sf 6, run 3, sc 3, run 2, sf 3, run 10, end` },

  { name: 'Saw Mill', hue: 330, map: `
    run 6, hint WATCH_THE_SAW, run 4, saw 7 2.4 0, run 5, cc 3, sf 4, run 5, saw 7 2.4 0.5, run 5,
    cp, run 2, hint SPIKES_TAKE_TURNS, run 3, rs 8 1.8 0, run 6, cc 4, gf 8, run 2, saw 7 2.0 0.25,
    run 4, sc 4, run 2, sf 4, run 6, cp, run 3, rs 10 1.6 0.5, run 5, saw 5 1.8 0, run 2,
    saw 5 1.8 0.5, run 6, gc 6, run 2, cu, gf 6, run 12, end` },

  { name: 'Islands', hue: 150, map: `
    run 6, hint CLING_TO_THE_ISLAND, run 4, isl 14, run 6, cc 3, sf 4, run 4, isl 16, run 6, cp,
    run 4, sf 4, run 3, hint NO_FLIP_ZONE, nf 14, cf 4, sc 14, run 6, isl 12, run 5, nf 12, cc 4,
    sf 12, run 5, cp, run 3, saw 6 2.0 0, run 3, isl 14, run 4, rs 8 1.6 0.3, run 10, end` },

  { name: 'Pulse', hue: 20, map: `
    run 10, rs 8 1.8 0, run 4, cc 3, sf 3, run 2, sc 3, run 4, rs 10 1.6 0.25, run 4, cp, run 3,
    sf 4, run 2, nf 16, sc 6, gc 4, sc 6, run 4, saw 6 1.8 0, run 2, rs 12 1.5 0, run 4, cp,
    run 3, cu, run 4, gf 6, run 1, gc 6, run 1, gf 6, run 1, gc 6, run 4, nf 10, cf 3, sc 10,
    run 3, saw 6 1.6 0.5, run 10, end` },

  { name: 'Rush', hue: 55, map: `
    run 10, cc 3, sf 3, run 1, sc 3, run 1, sf 3, run 1, sc 3, run 4, gf 8, run 1, gc 8, run 1,
    gf 8, run 4, cp, run 3, saw 6 1.6 0, saw 6 1.6 0.5, run 3, stf 3 6, run 1, stc 3 6, run 1,
    stf 3 6, run 4, cp, run 3, rs 10 1.4 0, run 3, isl 12, run 2, cf 3, sc 4, run 1, sf 4, run 1,
    sc 4, run 8, end` },

  { name: 'Gauntlet', hue: 0, map: `
    run 10, saw 5 1.5 0, run 2, saw 5 1.5 0.33, run 2, saw 5 1.5 0.66, run 3, cc 3, sf 4, run 1,
    nf 12, sc 12, run 4, cp, run 3, isl 12, run 1, isl 12, run 4, rs 10 1.4 0, run 2, gc 5, run 1,
    gf 5, run 1, gc 5, run 4, cp, run 3, sf 3, run 1, nf 10, sc 4, gc 2, sc 4, run 3, cc 4, sf 6,
    run 2, saw 6 1.4 0.2, run 2, stc 3 6, run 1, stf 3 6, run 8, end` },

  { name: 'Core', hue: 300, map: `
    run 10, cc 3, sf 3, run 1, sc 3, run 1, sf 3, run 1, sc 3, run 2, saw 5 1.4 0, run 2,
    saw 5 1.4 0.5, run 3, cp, run 3, rs 12 1.3 0, run 2, isl 14, run 3, nf 12, cf 4, sc 12, run 3,
    cp, run 3, gf 6, run 1, gc 6, run 1, gf 6, run 1, gc 6, run 3, stf 3 6, run 1, stc 3 6, run 3,
    cp, run 3, saw 4 1.2 0, run 2, saw 4 1.2 0.5, run 2, saw 4 1.2 0, run 2, cc 4, sf 4, run 1,
    nf 8, sc 8, run 3, rs 10 1.2 0.25, run 3, isl 12, run 10, end` },
];
