// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does flipping gravity with one tap through hand-made levels feel responsive, satisfying and make you want one more try?
// Date: 2026-12-13
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Running and flipping ----
  runSpeed:      { value: 340,  min: 200, max: 600,  step: 10 },   // px/s on level 1 (a tile is 40 px)
  speedPerLevel: { value: 0.04, min: 0,   max: 0.1,  step: 0.01 }, // +4% run speed per level after the first
  gravity:       { value: 3400, min: 1500, max: 6000, step: 100 }, // px/s^2 toward the current floor
  flipKick:      { value: 300,  min: 0,   max: 800,  step: 20 },   // px/s launch toward the new floor on a flip
  maxFall:       { value: 1500, min: 600, max: 2500, step: 50 },   // px/s cap on vertical speed
  coyoteTime:    { value: 0.09, min: 0,   max: 0.25, step: 0.01 }, // s after running off an edge a flip still counts
  tapBuffer:     { value: 0.12, min: 0,   max: 0.3,  step: 0.01 }, // s a tap made just before landing is kept

  // ---- Fairness ----
  hurtInset:     { value: 6,    min: 0,   max: 12,   step: 1 },    // px the hero's hit box sits inside its drawn body
  cornerForgive: { value: 10,   min: 0,   max: 20,   step: 1 },    // px of a clipped corner that nudges instead of crashing
  respawnDelay:  { value: 0.55, min: 0.1, max: 1.5,  step: 0.05 }, // s from a hit to the retry at the checkpoint
  tutorialStop:  { value: 1,    min: 0,   max: 1,    step: 1 },    // 1: level 1 slows to a stop and waits for the first two taps

  // ---- Hazards ----
  sawSpeed:      { value: 1,    min: 0.5, max: 2,    step: 0.05 }, // multiplies every saw's speed (level data sets its period)
  pulseSpeed:    { value: 1,    min: 0.5, max: 2,    step: 0.05 }, // multiplies every pulsing spike's speed

  // ---- Feel ----
  cameraLead:    { value: 0.3,  min: 0.15, max: 0.5, step: 0.01 }, // where the hero sits across the screen (0 left, 1 right)
  shakeDeath:    { value: 14,   min: 0,   max: 30,   step: 1 },    // px of screen shake on a hit
  shakeLand:     { value: 3,    min: 0,   max: 10,   step: 0.5 },  // px of screen shake on a hard landing
  particles:     { value: 1,    min: 0,   max: 2,    step: 0.1 },  // multiplies every particle burst
  hitStop:       { value: 0.06, min: 0,   max: 0.2,  step: 0.01 }, // s the game freezes on a hit
};
