// Headless test runner: loads a trace fixture, feeds it through the pure
// feature math, prints a per-frame report, and runs sanity assertions.
//
// Usage:
//   node tests/run-features.mjs [path/to/trace.json]
//
// Default fixture: tests/fixtures/wave-synthetic.json

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import {
  KP,
  motionEnergy,
  openness,
  symmetry,
  verticality,
  focalLimb,
} from "../src/features.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const HISTORY_MS = 300;

const tracePath = process.argv[2]
  ? resolve(process.cwd(), process.argv[2])
  : resolve(HERE, "fixtures/wave-synthetic.json");

const trace = JSON.parse(readFileSync(tracePath, "utf8"));
console.log(`\n→ loaded: ${tracePath}`);
console.log(`  frames: ${trace.frame_count}, duration: ${trace.duration_ms.toFixed(0)}ms`);

const history = [];
const series = [];

for (const f of trace.frames) {
  history.push({ t: f.t, lm: f.lm });
  while (history.length > 0 && f.t - history[0].t > HISTORY_MS) history.shift();

  series.push({
    t: f.t,
    motion:   motionEnergy(history),
    open:     openness(f.lm),
    sym:      symmetry(f.lm),
    vert:     verticality(f.lm),
    focal:    focalLimb(history),
  });
}

// Per-frame table (every 5th frame so we don't drown the terminal)
console.log("\n  t(ms)   motion   open    sym    vert°   focal");
console.log("  ─────   ──────   ────    ───    ─────   ─────");
for (let i = 0; i < series.length; i += 5) {
  const s = series[i];
  console.log(
    `  ${String(s.t.toFixed(0)).padStart(5)}    ` +
    `${s.motion.toFixed(2)}   ` +
    `${s.open.toFixed(2)}  ` +
    `${s.sym.toFixed(2)}  ` +
    `${String(s.vert.toFixed(1)).padStart(6)}   ` +
    `${s.focal}`
  );
}

// Aggregates
function stats(key) {
  const v = series.map(s => s[key]).filter(x => Number.isFinite(x));
  return {
    min: Math.min(...v),
    max: Math.max(...v),
    mean: v.reduce((a, b) => a + b, 0) / v.length,
  };
}
const focalCounts = {};
for (const s of series) focalCounts[s.focal] = (focalCounts[s.focal] || 0) + 1;

console.log("\n  aggregates:");
for (const k of ["motion", "open", "sym", "vert"]) {
  const st = stats(k);
  console.log(`    ${k.padEnd(8)} min=${st.min.toFixed(3)}  max=${st.max.toFixed(3)}  mean=${st.mean.toFixed(3)}`);
}
console.log(`    focal limb distribution: ${
  Object.entries(focalCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}=${v}`)
    .join(", ")
}`);

// ─── sanity assertions ──────────────────────────────────────────────
const failures = [];
function check(name, ok, detail) {
  if (ok) {
    console.log(`  ✓ ${name}`);
  } else {
    console.log(`  ✗ ${name}${detail ? " — " + detail : ""}`);
    failures.push(name);
  }
}

console.log("\n  sanity checks:");
const motionStats = stats("motion");
const opStats = stats("open");
const symStats = stats("sym");

check("motion is in [0,1]",
  motionStats.min >= 0 && motionStats.max <= 1,
  `range=[${motionStats.min.toFixed(3)}, ${motionStats.max.toFixed(3)}]`);
check("motion shows activity (max > 0.05)",
  motionStats.max > 0.05,
  `max=${motionStats.max.toFixed(3)}`);
check("openness is in [0,1]",
  opStats.min >= 0 && opStats.max <= 1);
check("symmetry is in [0,1]",
  symStats.min >= 0 && symStats.max <= 1);
check("no NaN features",
  series.every(s => Number.isFinite(s.motion) && Number.isFinite(s.open)
                 && Number.isFinite(s.sym) && Number.isFinite(s.vert)));

// Fixture-specific: synthetic wave should have R arm as dominant focal limb
if (trace.description?.toLowerCase().includes("wave") && trace.description?.toLowerCase().includes("right")) {
  const rArmCount = focalCounts["R arm"] || 0;
  const totalMoving = Object.entries(focalCounts)
    .filter(([k]) => k !== "still" && k !== "—")
    .reduce((a, [, v]) => a + v, 0);
  check("right-arm wave: R arm is dominant focal limb",
    totalMoving > 0 && rArmCount / totalMoving > 0.5,
    `R arm = ${rArmCount}/${totalMoving} active frames`);
}

if (failures.length > 0) {
  console.log(`\n  ✗ ${failures.length} check(s) failed\n`);
  process.exit(1);
} else {
  console.log(`\n  ✓ all checks passed\n`);
}
