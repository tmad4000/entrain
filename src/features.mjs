// Pure feature math: pose landmarks → derived signals.
// Importable in both browser (ES modules) and Node (.mjs).
// No DOM, no canvas, no MediaPipe dependency — just numbers in, numbers out.

export const KP = {
  NOSE: 0,
  L_SHOULDER: 11, R_SHOULDER: 12,
  L_ELBOW: 13,    R_ELBOW: 14,
  L_WRIST: 15,    R_WRIST: 16,
  L_HIP: 23,      R_HIP: 24,
  L_KNEE: 25,     R_KNEE: 26,
  L_ANKLE: 27,    R_ANKLE: 28,
};

export const SKELETON_EDGES = [
  [KP.L_SHOULDER, KP.R_SHOULDER],
  [KP.L_SHOULDER, KP.L_ELBOW], [KP.L_ELBOW, KP.L_WRIST],
  [KP.R_SHOULDER, KP.R_ELBOW], [KP.R_ELBOW, KP.R_WRIST],
  [KP.L_SHOULDER, KP.L_HIP],   [KP.R_SHOULDER, KP.R_HIP],
  [KP.L_HIP, KP.R_HIP],
  [KP.L_HIP, KP.L_KNEE],       [KP.L_KNEE, KP.L_ANKLE],
  [KP.R_HIP, KP.R_KNEE],       [KP.R_KNEE, KP.R_ANKLE],
];

export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function torsoMids(lm) {
  const shoulderMid = midpoint(lm[KP.L_SHOULDER], lm[KP.R_SHOULDER]);
  const hipMid      = midpoint(lm[KP.L_HIP],      lm[KP.R_HIP]);
  return { shoulderMid, hipMid, length: dist(shoulderMid, hipMid) };
}

// history: array of { t: ms, lm: landmarks[] }
// returns 0..1 normalized motion energy across tracked keypoints over the window.
export function motionEnergy(history) {
  if (history.length < 2) return 0;
  const oldest = history[0];
  const newest = history[history.length - 1];
  const dtSec = (newest.t - oldest.t) / 1000;
  if (dtSec <= 0) return 0;
  const tracked = [
    KP.L_WRIST, KP.R_WRIST, KP.L_ELBOW, KP.R_ELBOW,
    KP.L_SHOULDER, KP.R_SHOULDER, KP.L_HIP, KP.R_HIP, KP.NOSE,
  ];
  let total = 0;
  for (const i of tracked) total += dist(oldest.lm[i], newest.lm[i]);
  return Math.min(1, (total / tracked.length) / dtSec * 3.5);
}

// 0..1 — how "open" the body is (wrist reach away from opposite shoulder).
export function openness(lm) {
  const { length } = torsoMids(lm);
  if (length < 1e-4) return 0;
  const a = dist(lm[KP.L_WRIST], lm[KP.R_SHOULDER]);
  const b = dist(lm[KP.R_WRIST], lm[KP.L_SHOULDER]);
  return Math.min(1, (a + b) / 2 / length / 1.6);
}

// 0..1 — higher = more L/R symmetric posture.
export function symmetry(lm) {
  const pairs = [
    [KP.L_SHOULDER, KP.R_SHOULDER],
    [KP.L_ELBOW,    KP.R_ELBOW],
    [KP.L_WRIST,    KP.R_WRIST],
    [KP.L_HIP,      KP.R_HIP],
    [KP.L_KNEE,     KP.R_KNEE],
    [KP.L_ANKLE,    KP.R_ANKLE],
  ];
  const cx = (lm[KP.L_SHOULDER].x + lm[KP.R_SHOULDER].x) / 2;
  let diff = 0;
  for (const [l, r] of pairs) {
    const lMirroredX = 2 * cx - lm[l].x;
    diff += Math.hypot(lMirroredX - lm[r].x, lm[l].y - lm[r].y);
  }
  return Math.max(0, 1 - (diff / pairs.length) * 6);
}

// degrees from vertical; positive = leaning right (in mirrored display).
export function verticality(lm) {
  const { shoulderMid, hipMid } = torsoMids(lm);
  const dx = shoulderMid.x - hipMid.x;
  const dy = hipMid.y - shoulderMid.y;
  return Math.atan2(dx, dy) * 180 / Math.PI;
}

// returns the name of the fastest-moving limb in the rolling window, or "still".
export function focalLimb(history) {
  if (history.length < 2) return "—";
  const oldest = history[0];
  const newest = history[history.length - 1];
  const dtSec = (newest.t - oldest.t) / 1000;
  if (dtSec <= 0) return "—";
  const limbs = [
    ["L arm", KP.L_WRIST],
    ["R arm", KP.R_WRIST],
    ["L leg", KP.L_ANKLE],
    ["R leg", KP.R_ANKLE],
    ["head",  KP.NOSE],
  ];
  let max = 0, name = "—";
  for (const [n, k] of limbs) {
    const d = dist(oldest.lm[k], newest.lm[k]) / dtSec;
    if (d > max) { max = d; name = n; }
  }
  return max < 0.05 ? "still" : name;
}

// Convenience: compute all features for the current state.
export function computeAll(lm, history) {
  return {
    motion:      motionEnergy(history),
    openness:    openness(lm),
    symmetry:    symmetry(lm),
    verticality: verticality(lm),
    focalLimb:   focalLimb(history),
  };
}
