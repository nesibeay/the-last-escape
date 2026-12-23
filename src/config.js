// Every tunable number of the game lives here. Nothing in src/sim hardcodes a tuning value.
// Units: distances in tiles, time in seconds, angles in degrees unless noted.

export const CONFIG = Object.freeze({
  seed: 1337,
  dt: 1 / 60, // fixed simulation step (60 Hz)
  maxFrameTime: 0.1, // clamp for the render loop accumulator

  alex: {
    speed: 3.6, // M1
    radius: 0.28, // half-size of Alex's collision box
    cornerAssist: 0.34, // max perpendicular nudge used to slip around wall corners
    bumpCooldown: 0.35, // M2: min seconds between bump events
    stepDistance: 0.62, // tiles walked between footstep events
    keyPickupRadius: 0.62, // M3
    exitTouchPad: 0.1, // M4/M6: how far outside its box Alex "touches" the door
    actReach: 1.3, // distance from Alex to a prop's tile centre to interact
    darkSeeRadius: 1.2, // M16: in the dark Alex is only visible this close to the Warden
  },

  warden: {
    patrolSpeed: 1.8,
    chaseSpeed: 3.3, // M9 (Alex is 3.6)
    searchSpeed: 2.4,
    investigateSpeed: 2.4,
    visionHalfAngle: 35, // degrees
    visionRange: 5, // tiles
    lanternGlow: 2.5, // tiles lit around the Warden (visual + relighting)
    lanternCore: 1.2, // bright core: Alex is exposed inside this even in darkness (M16)
    suspicionRiseTime: 0.9, // M7: 0 -> 1 in this many seconds
    suspicionFallTime: 1.5, // M8: 1 -> 0
    loseSightTime: 3, // M11
    searchLookTime: 3, // M11
    investigateLookTime: 3, // M17
    waypointPause: 1, // look both ways at corners
    lookSwing: 70, // degrees of the look-both-ways swing
    searchSwing: 110,
    turnRate: 7, // radians / second
    chaseTurnRate: 11,
    catchDistance: 0.6, // M10
    hideSafeDistance: 6, // M12: cannot hide while chased closer than this
    checkSpotDistance: 2, // M13
    checkSpotTime: 0.9, // M13: how long he stares at the hiding spot
    relightRadius: 1.5, // M15
    relightTime: 2, // M15
    investigateRange: 8, // M17
    arriveEpsilon: 0.06,
    closeCallPeak: 0.5, // suspicion peak that counts as a "close call" when it falls back to 0
  },

  torch: {
    lightRadius: 4, // tiles
    snuffHold: 0.8, // M14: seconds of holding ACT
    reach: 1.45,
  },

  milo: {
    cooldown: 8, // M17
    runSpeed: 7,
    aheadTiles: 4,
    unlockLevel: 2, // squeak is available from this level on
    hintRange: 3.5, // M19: Milo sniffs out an unopened secret stone when Alex is this close and can see the spot
    hintDelay: 6, // ...but not in the first seconds, so the start stays about moving and keys
  },

  caught: {
    freeze: 0.4, // M10
    restartAfter: 1.2, // M10 (tap / Enter skips)
  },

  story: {
    flashbackTime: 2.5, // M3
    noteTime: 6, // M18
    hintFade: 4,
  },

  stars: { escape: 1, chest: 1, ghost: 1, secretAt: [3, 6, 9] }, // M20: total stars that open each sealed file

  camera: {
    viewTiles: 9.5, // how many tiles fit along the short screen side
    follow: 7, // smoothing factor (1/s)
    maxDpr: 2,
  },

  render: {
    ambientDark: 0.76, // darkness alpha where no light reaches
    lightBands: 4,
    bandStrength: 0.55,
    lightmapScale: 8, // lightmap pixels per tile
    grain: 0.07,
    vignette: 0.55,
    outline: 0.05, // outline weight as a fraction of a tile
    wobble: 0.035, // seeded edge jitter as a fraction of a tile
    overrides: [], // names of PNGs in assets/override/ to use instead of the code-drawn art (see README)
    wallFront: 0.3, // height of the dark front face of walls (fraction of a tile)
  },

  audio: {
    master: 0.55, music: 0.5, sfx: 0.9,
    hearRange: 12, // tiles: sounds from further away than this are very quiet
    heartRange: 7, // tiles: the Warden this close raises the heartbeat
    heartBpmMin: 58, heartBpmMax: 150,
    chimeNotes: [523.25, 659.25, 783.99], // C5 E5 G5, one per key
    droneHz: 55, padHz: [110, 130.81, 164.81], tensionHz: [110, 155.56],
    tensionRise: 1.6, tensionFall: 0.7, // per second, how fast the music reacts
    footstepGap: 0.0, // 0 = one sound per step event
  },

  levels: { total: 20, playable: 3 },
});

// Squeak is a level feature as well; levels can override via their own `milo` flag.
export const DEG = Math.PI / 180;
