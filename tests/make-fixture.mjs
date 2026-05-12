// Generate a synthetic landmark trace for testing.
// Models a person facing the camera, right arm waving for 3 seconds.
// Output schema matches what the browser's "record 5s trace" produces.
//
//   node tests/make-fixture.mjs > tests/fixtures/wave-synthetic.json

const FPS = 30;
const DURATION_MS = 3000;
const FRAME_COUNT = Math.floor((DURATION_MS / 1000) * FPS);

// Base pose: a person standing, facing camera. Normalized [0,1] coordinates.
// (x: left-of-image to right; y: top to bottom; this is camera-space, not
// mirrored — partner renderer mirrors on display.)
const BASE = {
  0:  { x: 0.50, y: 0.18, z: 0, visibility: 0.99 }, // nose
  11: { x: 0.42, y: 0.30, z: 0, visibility: 0.98 }, // L_SHOULDER
  12: { x: 0.58, y: 0.30, z: 0, visibility: 0.98 }, // R_SHOULDER
  13: { x: 0.38, y: 0.45, z: 0, visibility: 0.95 }, // L_ELBOW
  14: { x: 0.62, y: 0.45, z: 0, visibility: 0.95 }, // R_ELBOW
  15: { x: 0.36, y: 0.60, z: 0, visibility: 0.92 }, // L_WRIST
  16: { x: 0.64, y: 0.60, z: 0, visibility: 0.92 }, // R_WRIST
  23: { x: 0.44, y: 0.62, z: 0, visibility: 0.95 }, // L_HIP
  24: { x: 0.56, y: 0.62, z: 0, visibility: 0.95 }, // R_HIP
  25: { x: 0.44, y: 0.80, z: 0, visibility: 0.90 }, // L_KNEE
  26: { x: 0.56, y: 0.80, z: 0, visibility: 0.90 }, // R_KNEE
  27: { x: 0.44, y: 0.96, z: 0, visibility: 0.85 }, // L_ANKLE
  28: { x: 0.56, y: 0.96, z: 0, visibility: 0.85 }, // R_ANKLE
};

// Fill out all 33 keypoints (others are eyes/ears/face details; clone nose).
function basePose() {
  const out = new Array(33);
  for (let i = 0; i < 33; i++) {
    out[i] = BASE[i] ? { ...BASE[i] } : { ...BASE[0], visibility: 0.6 };
  }
  return out;
}

const frames = [];
for (let i = 0; i < FRAME_COUNT; i++) {
  const t = (i / FPS) * 1000;
  const phase = (t / 1000) * 2 * Math.PI * 1.2; // ~1.2Hz wave
  const lm = basePose();

  // Right arm waves: lift R_WRIST up and across, sinusoid
  lm[14] = { x: 0.68, y: 0.30 + 0.04 * Math.sin(phase), z: 0, visibility: 0.95 };
  lm[16] = {
    x: 0.72 + 0.08 * Math.sin(phase),
    y: 0.18 + 0.04 * Math.sin(phase * 2),
    z: 0, visibility: 0.95,
  };
  // Tiny natural sway on shoulders to make symmetry non-trivial
  lm[11] = { ...lm[11], x: 0.42 + 0.005 * Math.cos(phase * 0.3) };
  lm[12] = { ...lm[12], x: 0.58 + 0.005 * Math.cos(phase * 0.3) };

  frames.push({ t, lm });
}

const trace = {
  version: 1,
  recorded: new Date().toISOString(),
  source: "synthetic",
  description: "synthetic right-arm wave, 3s @ 30fps, ~1.2Hz",
  duration_ms: frames[frames.length - 1].t,
  frame_count: frames.length,
  videoWidth: 1280,
  videoHeight: 720,
  frames,
};

process.stdout.write(JSON.stringify(trace, null, 2));
