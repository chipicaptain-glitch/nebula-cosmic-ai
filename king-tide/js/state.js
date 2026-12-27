// The one shared game state. Modules attach themselves here so they can talk to each other.
export const G = {
  t: 0,            // simulation clock, seconds
  cars: [],        // every live vehicle
  peds: [],        // every live person except the player
  shots: [],       // thrown things in flight
  player: null, env: null, props: null, fx: null, snd: null, ui: null, cam: null, input: null, police: null, story: null, jobs: null,
  dt: 0, paused: false, crowd: 1, headless: false,
};
