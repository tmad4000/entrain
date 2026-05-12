# Architecture

## Two-tier loop

**Fast (every frame, no LLM):**
camera → MediaPipe Pose → pose stream → character coupled to user via active coupling mode. Pure code. This is what makes the partner feel *alive* rather than turn-based.

**Slow (turn boundaries or every few seconds, optional LLM):**
LLM director reads a rolling description of the dialogue, picks next *strategy + mood drift + face + introduced motif*. Latency tolerated because the LLM biases the fast loop, doesn't drive it frame-by-frame.

```
[ webcam ]
    │
    ▼
[ MediaPipe Pose ] ──► [ pose stream, 30fps ]
                              │
              ┌───────────────┼───────────────┐
              ▼                               ▼
       [ FAST LOOP ]                   [ SLOW LOOP ]
       coupling mode                   strategy selector
       face reaction                   mood drift
       motion energy VAD               motif memory
              │                          (optional LLM director)
              ▼                               │
       [ character ]  ◄──────────────────────┘
              ▼
       [ canvas ]
```

## Perception (pose → meaning)

- 33 keypoints @ ~30fps via MediaPipe Pose Landmarker
- Derived features (per frame):
  - Limb angles (size-invariant)
  - Motion energy (overall + per limb)
  - Symmetry (L/R limb mirroring)
  - Openness (chest expanded vs collapsed)
  - Focal limb (where the motion is)
  - Verticality / lean (torso angle)
- Derived features (per window, ~2s):
  - Periodicity (FFT on limb trajectories)
  - Repetition score (against own recent history)
  - Trajectory shape (cluster of similar past trajectories?)
- Optional VLM fallback: send a short video clip + recent context to a vision model, get back a natural-language description of the gesture, when templates don't match

## Motifs

A motif is a recurring gesture *within or across sessions* that gets named (by system, agent, or user). Once named, both sides can refer to it.

- Detection: cluster gesture trajectories from the session; if cluster size ≥ 2 and within-cluster variance low → it's a motif
- Naming: simple system-name first (e.g. `motif_001_slow_spiral_left`); agent can rename in character; user can rename via button
- Storage: per-user JSON, persisted across sessions
- Usage by agent: `DEVELOP` and `RETURN` strategies operate on motifs

## Expression (meaning → motion)

Strategy palette (parameterizable):
- **MIRROR** — do what they did, faithfully
- **SHIFT** — do what they did, transformed (slower / bigger / inverted / one-armed / grumpy)
- **DEVELOP** — take a motif they've used twice and run a variation
- **INTRODUCE** — propose a new shape they haven't shown
- **RETURN** — bring back a motif from earlier (this session or a prior one)
- **PAUSE** — be still; watch them; let them feel watched
- **REFUSE** — do nothing, shake head, or look away (first-class action)

Each strategy is parameterized with: target motif (where applicable), transform parameters (speed / amplitude / axis), facial expression, and turn-hand-back flag.

Motion generation:
- Base library of recorded trajectories (record-yourself tool)
- Procedural primitives (arm arc, torso lean, head tilt) with parameters
- Transforms (time-reverse, mirror, slow-down, exaggerate, attenuate)
- Composition: trajectory blending across joints

## Character

Working assumption: 2D doodled humanoid with a properly rigged skeleton + expressive face (eyes, brows, mouth). Reasons:
- Face is the channel where the "no, no, no" of finger-wagging lives
- 2D keeps the visual register playful, matching the *play* framing
- Rigged skeleton supports clean limb-to-limb mapping from pose stream

Alternative aesthetics on the table — see `docs/open-questions.md` Q1.

## Turn-taking

- **Motion-energy VAD**: user moves → agent listens; user still ~1.5s → agent's turn
- **Hand-back gesture**: agent can explicitly hand turn back via beckoning gesture
- **Barge-in**: user moving during agent's turn aborts agent's animation. Agent should be able to do this too via REFUSE
- **Stillness as utterance**: both sides can "say" something by holding still

## State estimator (Phase 6, future)

Once dialogue works, add a layer that estimates:
- **Arousal** — motion energy + heart rate (rPPG from face)
- **Attention** — gaze direction, head stability
- **Openness** — chest expanded vs collapsed, palm orientation
- **Rigidity** — repetition without variation, micro-tremor
- **Mood arc** — slow-moving aggregate over a session

Strategy selection becomes goal-directed: given current estimated state, user's stated direction, what response moves the user closer to direction?

This is where the "spiritual master / great comedian" analogy lives in code.

## Memory layers

- **Working** — last ~30s of pose stream, last ~6 turns of strategies, current mood
- **Session** — motifs detected this session, mood arc, key moments
- **Persistent** — motifs that have been used across multiple sessions, agent's relational stance toward this user, named gestures with their shared meanings

## Tech stack (working assumption)

- Browser, single HTML page (matches existing Dancebot v1 pattern)
- `@mediapipe/tasks-vision` for pose
- Canvas2D for character + UI (faster than Three.js for this register)
- Web Audio API for sound effects (turn beeps, soft music underlay)
- LocalStorage for motif library + relational state (later: optional cloud sync)
- LLM API only when wiring the slow loop (Phase 4) — until then everything is local
