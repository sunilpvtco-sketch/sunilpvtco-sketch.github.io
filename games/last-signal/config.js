// PROTOTYPE - NOT FOR PRODUCTION
// Question: does planning around a tide that rises and falls make cover-and-odds squad combat feel fresh?
// Date: 2026-12-13
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Turn economy ----
  actions_per_turn: { value: 2, min: 1, max: 3, step: 1 },      // actions each soldier gets a round
  diag_cost: { value: 1.5, min: 1, max: 2, step: 0.1 },          // movement points for a diagonal step
  climb_cost: { value: 1, min: 0, max: 3, step: 0.5 },           // extra points to climb up a level

  // ---- AEGIS squad (hp, aim %, mobility in movement points, damage, range in tiles) ----
  rifle_hp: { value: 9, min: 2, max: 12, step: 1 },
  rifle_aim: { value: 68, min: 30, max: 95, step: 1 },
  rifle_mob: { value: 6, min: 3, max: 10, step: 0.5 },
  rifle_dmg_min: { value: 3, min: 1, max: 8, step: 1 },
  rifle_dmg_max: { value: 4, min: 1, max: 10, step: 1 },
  rifle_range: { value: 14, min: 4, max: 20, step: 1 },
  gunner_hp: { value: 11, min: 2, max: 14, step: 1 },
  gunner_aim: { value: 60, min: 30, max: 95, step: 1 },
  gunner_mob: { value: 5, min: 3, max: 10, step: 0.5 },
  gunner_dmg_min: { value: 4, min: 1, max: 8, step: 1 },
  gunner_dmg_max: { value: 6, min: 1, max: 10, step: 1 },
  gunner_range: { value: 12, min: 4, max: 20, step: 1 },
  scout_hp: { value: 8, min: 2, max: 12, step: 1 },
  scout_aim: { value: 72, min: 30, max: 95, step: 1 },
  scout_mob: { value: 8, min: 3, max: 12, step: 0.5 },
  scout_dmg_min: { value: 2, min: 1, max: 8, step: 1 },
  scout_dmg_max: { value: 4, min: 1, max: 10, step: 1 },
  scout_range: { value: 12, min: 4, max: 20, step: 1 },
  soldier_sight: { value: 10, min: 4, max: 18, step: 1 },        // tiles a soldier sees
  scout_sight: { value: 13, min: 4, max: 20, step: 1 },          // the scout sees further

  // ---- Tidebound ----
  drifter_hp: { value: 4, min: 1, max: 12, step: 1 },
  drifter_aim: { value: 48, min: 20, max: 95, step: 1 },
  drifter_mob: { value: 6, min: 2, max: 10, step: 0.5 },
  drifter_dmg_min: { value: 2, min: 1, max: 8, step: 1 },
  drifter_dmg_max: { value: 3, min: 1, max: 10, step: 1 },
  drifter_range: { value: 10, min: 3, max: 20, step: 1 },
  spiker_hp: { value: 3, min: 1, max: 12, step: 1 },
  spiker_aim: { value: 52, min: 20, max: 95, step: 1 },
  spiker_mob: { value: 4, min: 2, max: 10, step: 0.5 },
  spiker_dmg_min: { value: 3, min: 1, max: 8, step: 1 },
  spiker_dmg_max: { value: 4, min: 1, max: 10, step: 1 },
  spiker_range: { value: 14, min: 3, max: 24, step: 1 },
  brute_hp: { value: 10, min: 3, max: 24, step: 1 },
  brute_aim: { value: 68, min: 20, max: 95, step: 1 },           // claw attack, ignores cover
  brute_mob: { value: 7, min: 2, max: 12, step: 0.5 },
  brute_dmg_min: { value: 4, min: 1, max: 10, step: 1 },
  brute_dmg_max: { value: 5, min: 1, max: 12, step: 1 },
  enemy_sight: { value: 10, min: 4, max: 18, step: 1 },
  pod_radius: { value: 5, min: 0, max: 12, step: 1 },            // spotting one wakes those this close
  brute_round: { value: 5, min: 2, max: 12, step: 1 },           // round the Brute surfaces in the canal

  // ---- Odds (percent) ----
  half_cover: { value: 25, min: 0, max: 50, step: 1 },
  full_cover: { value: 45, min: 0, max: 70, step: 1 },
  hunker_bonus: { value: 20, min: 0, max: 50, step: 1 },
  high_ground: { value: 10, min: 0, max: 30, step: 1 },
  falloff_start: { value: 8, min: 2, max: 20, step: 1 },          // tiles before range starts to cost aim
  falloff: { value: 3, min: 0, max: 10, step: 0.5 },              // aim lost per tile past that
  streak_bonus: { value: 15, min: 0, max: 30, step: 1 },          // softened misses: aim per miss in a row
  overwatch_penalty: { value: 15, min: 0, max: 40, step: 1 },
  min_hit: { value: 5, min: 0, max: 50, step: 1 },
  max_hit: { value: 95, min: 50, max: 100, step: 1 },

  // ---- The tide (the hook) ----
  tide_period: { value: 6, min: 2, max: 12, step: 1 },            // rounds for low -> high -> low
  tide_offset: { value: 0, min: 0, max: 11, step: 1 },            // shifts where round 1 sits in the cycle
  wade_cost: { value: 2, min: 1, max: 4, step: 0.5 },             // movement cost multiplier in flood water
  water_enemy_aim: { value: 10, min: 0, max: 40, step: 1 },       // Tidebound standing in water
  water_enemy_dmg: { value: 1, min: 0, max: 4, step: 1 },
  water_soldier_aim: { value: 10, min: 0, max: 40, step: 1 },     // soldiers wading aim worse
  high_tide_heal: { value: 1, min: 0, max: 5, step: 1 },          // Tidebound in water heal at high tide

  // ---- Presentation (seconds, tiles per second) ----
  walk_speed: { value: 5, min: 1, max: 15, step: 0.5 },
  shot_time: { value: 0.45, min: 0.1, max: 1.5, step: 0.05 },
  enemy_pause: { value: 0.35, min: 0, max: 1.5, step: 0.05 },
  fast_forward: { value: 3, min: 1, max: 8, step: 0.5 },          // hold Space in the enemy turn
  cam_pan_speed: { value: 9, min: 2, max: 25, step: 1 },
};
