# Brainstorm — Session 1 (2026-05-12)

How `entrain` got its shape, in narrative form. This is the design archaeology so future-you (or a future agent) can pick up the threads without re-deriving them.

The project went through three reframings in one conversation, each making the scope larger and more interesting:

> 1. A dance game with a partner that grades my mimicry, and wags a finger when I get it wrong.
> 2. A kinesthetic *dialogue* with an AI partner — back-and-forth gesturing as an alternative to talking.
> 3. A curious, unpredictable agent that *learns and develops emergent behavior* over time.
> 4. An agent that **modulates my consciousness through attunement** — same family as a stand-up comedian's delivery or a spiritual master's tone of voice.

Each version got built on top of the last. The final framing is the load-bearing one.

---

## 1. Origin — "a little dance game"

Jacob's opener:

> I want to make a little dance game where I wiggle around my body and then a partner on-screen responds. And it waits until I actually replicate the move that it does. If I haven't replicated it closely enough, it can repeat it again. If I'm really screwing up, it can wag its finger at me and then show me what I was doing wrong, like in an exaggerated way.

Pre-existing repo found: `github.com/tmad4000/Dancebot` (March 2026). Different concept — a knob-driven "gestural companion" with abstract visuals. Camera/pose plumbing is reusable but this is a new project.

**Initial proposed shape (Simon Says Dance):**
- MediaPipe Pose (33 keypoints, browser, 30fps)
- 2D doodled character with rigged skeleton
- Move = 2–4s trajectory of joint angles
- Per-frame cosine similarity on *limb angles* (size-invariant); DTW-lite over window for sequence score
- State machine: DEMO → YOUR TURN → JUDGE → pass/fail → repeat/wag-finger-replay/skip

**Three forks surfaced:**
1. **Partner aesthetic** — silhouette (Just Dance) vs doodled cartoon character vs recording of yourself
2. **Move library** — ship 4–6 canonical moves hardcoded vs "record a move" tool
3. **Capture rhythm** — strict keyframe-on-beat vs continuous trajectory match

Recommended: doodled character + 4 hardcoded moves + strict keyframe capture.

---

## 2. Reframing 1 — "I want a general gesture system"

Jacob pushed back with the real goal:

> My actual goal is to make a more general gesture system. We're back and forth gesturing to this intelligence on the other side that's actually an AI, and we're interacting kinesthetically instead of just through words.

This invalidates "Simon Says with a judge" as the frame. The system is no longer a game — it's a **conversation in a different medium**.

### Why doodle over silhouette
A silhouette wagging a finger reads as "limb wiggling." A face wagging a finger reads as "no, no, no." For an *expressive interlocutor* — vs a mimicry partner — the face is where the emotional channel lives (wide eyes, raised brow, smirk). So: humanoid figure with an expressive face. Wii Fit Trainer territory.

### Which gestures are camera-reliable

MediaPipe Pose nails the upper body in a typical webcam frame; feet and small motions are flaky.

**Robust:**
- Arm poses (T-pose, arms overhead, Y, V, hands on head/hips/heart)
- Jumping jack
- Lean / sway (torso angle)
- Squat / stand (vertical hip drop)
- Side-to-side march
- Wave, point, beckon, "stop"
- Two hands together vs apart, hands above/below shoulders

**Unreliable:**
- Footwork (cha-cha, salsa step — feet usually cut off)
- Spins (back to camera kills tracking)
- Crossed limbs (left/right swap)
- Fingers / hand shapes (need MediaPipe Hands, separate model)
- Depth (forward vs backward step is ambiguous)

→ Starter gesture vocabulary should be upper-body, in-plane, big-amplitude.

### Rhythm vs free
Rhythm is great for the *game*, but it gets in the way of *dialogue* — you can't have a real exchange when each utterance has to fit a 4-beat window.

**Decision: free-flow dialogue as primary; rhythm/Simon-Says becomes one *mode* the AI can drop into ("wanna play mirror me?").**

### Architecture (first sketch)
Four layers:
1. **Perception** — pose stream → gesture recognizer. Template library (~20 phonemes) + optional VLM fallback for novel input
2. **Expression** — library of animations the AI plays. Same vocabulary in reverse. Size of library = expressivity ceiling
3. **Turn-taking** — motion-energy VAD (you move → AI listens; you still ~1.5s → AI's turn)
4. **Brain** — LLM picks next action from library + history

---

## 3. Reframing 2 — "curious, unpredictable behavior"

Jacob pushed again:

> It's not just trying to grade my mimicry. I just want to interact kinesthetically with an agent that will learn and do more curious stuff. We can figure out and get unpredictable behavior.

The earlier framing was still too closed — pick an action from a fixed library. The new framing demands **emergence**.

### Closest precedent
**Machine improv music research** (Pachet's *Continuator*, Magenta's call-and-response models) — but for body instead of MIDI. The agent isn't picking from a fixed library; it has motion primitives + strategies it composes from.

### Where the surprises come from

- **Strategy diversity** — at each turn the agent picks among modes weighted by mood:
  *mirror · invert · amplify · attenuate · develop motif · introduce novelty · stay still and watch · finger-wag · do your move in slow motion · do your move as if grumpy*
  Each is a way of *responding*, not a recorded clip.
- **Mood drift** — slow-moving emotional state (*playful · contemplative · contrary · tender · mischievous*) biases which strategy fires. Mood evolves in response to the human.
- **Boredom + surprise pressure** — agent tracks how predictable the human has been, gets restless, breaks pattern. Tracks how surprised the human seems, uses surprise as reward signal.
- **Motif memory** — agent notices when the human has done something twice in a session, picks it up as a recurring theme, develops variations. Co-creation begins.

### Two-tier loop (load-bearing)

**Fast (every frame, no LLM):** pose stream → character continuously coupled. Coupling is mostly mechanical math — *even mirror+lag with a face that reacts feels alive*. This is what makes it feel like a partner rather than a screensaver.

**Slow (turn boundaries or every few seconds, optional LLM):** review last N seconds, pick the next strategy + mood update + maybe a gesture to introduce. LLM is the *director*, not the *performer*. Latency from LLM is fine here.

### Build order

1. **Real-time coupling alone** — no AI yet. Camera → pose → character mirroring/lagging/inverting with face reactions. **If this doesn't feel alive, rethink before adding brains.**
2. **Turn-taking + strategy selector** — motion-energy VAD, weighted random over strategy palette. Now it has agency.
3. **Mood + motif memory** — strategies biased by mood; recurring user gestures become motifs.
4. **LLM director (optional, async)** — watches rolling description, biases strategy weights.
5. **Cross-session memory** — agent remembers between sessions; private gestures gain meaning through repeated co-use. Becomes a *someone*.

---

## 4. The base prompt — design moves

Jacob asked: *"What is the base prompting you think would be coolest?"*

Full prompt: [../prompts/base-prompt-v1.md](../prompts/base-prompt-v1.md)

### Six explicit design moves

1. **No grading, no "correct."** Replaced with **INTEREST** as the objective. The agent isn't scoring you. It's trying to be *interesting to* you.
2. **REFUSE is a first-class action.** LLMs drift toward agreeableness. The prompt has to actively name "do nothing" / "look away" / "shake head" as valid, or the agent will never have *presence-through-restraint*.
3. **Motifs are sacred.** *"When they show you the same shape twice, that is the beginning of a private language between you."* This is the line that does the most work — primes the agent to develop a relationship over time, not just respond to the current turn.
4. **"You don't know the word camera."** Light fictional framing. Gets the model out of assistant-mode and into character. Less *"I will now select strategy: MIRROR"* and more *"I lift the arm that mirrors theirs."* Affects the quality of choices, not just vibe.
5. **Face decoupled from strategy.** Lets you do "mirror, with a bored face" or "pause, with a sly look" — combinatorial expressivity without exploding the action space.
6. **Session number in the prompt.** Cheap relational continuity; invites callbacks to motifs from earlier sessions if persisted.

### Spicy candidate addition (v2)

**Secret narrative spine.** *"You are slowly trying to teach them one gesture you find beautiful. You won't tell them which. You return to it sometimes."*

Turns every session into a mystery — the human is trying to figure out what the agent is secretly doing. Strong recommendation: bake this in.

---

## 5. Reframing 3 — "modulate my consciousness"

Jacob's biggest reframe:

> The agent is trying to modulate my consciousness somehow. It could generalize into being like a stand-up comedian, with delivery and so on, and it should be assessing my consciousness and trying to modulate it.
>
> This also relates to the tone-of-voice modulation project. When I talk to a great spiritual master, their tone of voice conveys the way I become part of their nervous system. It is just a continuum, and we are always on it. If I am open enough, I can get regulated by them just like they are able to regulate themselves.

This is the load-bearing frame for the whole project.

### Prosody as the shared substrate

The thing a comedian, a teacher, a parent, a dancer, and a great speaker all do is **modulate a temporal signal in a way that does work on the listener's nervous system**. Voice prosody, gesture prosody, comedic timing — they're all the same operation in different media. A comedian who can deliver the same line either devastatingly or flatly is wielding fine-grained control of a temporal signal to modulate the listener's state. A great teacher delivers the same content at fundamentally different cognitive temperatures.

### Three modalities, one user-model

- **Movement** (this project)
- **Voice** (sibling project — tone-of-voice modulation)
- **Face + breath** (later)

Each modality should eventually push state into a shared **user nervous-system model** (arousal, attention, openness, rigidity, mood-arc) — so an agent in any modality is doing the same job.

### The invited-influence frame

Consciousness modulation is ethically loaded. The agent must NOT optimize for engagement metrics. The architecture is:

- User states the **direction** ("help me settle", "wake me up", "playful", "grieve")
- Agent serves *that direction* — attuning truthfully, not flatteringly
- A great teacher will mirror your dysregulation back to you precisely so you can see it. The agent should be capable of *not* making you feel good when that's the right move.

This distinction matters: opt-in influence is what makes the system OK to build. Subliminal-engagement-optimized influence is what makes it not.

### Failure modes to design against

- **Sycophancy** — making the user feel good ≠ attuning truthfully
- **Engagement optimization** — retention is not the metric
- **Performance over presence** — flashy puppetry is easy; knowing when to be still is the hard thing
- **Mode collapse** — always-mirror is flattery; always-contradict is hostility; always-novelty is exhausting. Strategy diversity is the medicine.

### Phase 6 — consciousness modulation layer

Once dialogue works as Phases 1–5, add:

- **State estimator**: arousal (motion energy + rPPG heart rate from face), attention (gaze, head stability), openness (chest expansion, palm orientation), rigidity (repetition without variation, micro-tremor)
- **Modulation goal**: user-stated direction
- **Goal-directed strategy selection**: given current state + direction, pick the response that nudges toward direction

This is the comedian-timing / spiritual-master analogy *in code*.

---

## 6. Lineage to draw from

- Stephen Porges — polyvagal theory, co-regulation through prosody
- Daniel Stern — affect attunement (mother-infant)
- Stanislavski / Meisner — actor training as nervous-system fluency
- Authentic Movement (Mary Whitehouse, Janet Adler) — moving with a witness
- Feldenkrais — somatic education through subtle variation
- Pachet's *Continuator*; Magenta call-and-response — machine improv precedent
- Norm Macdonald, Andy Kaufman, Maria Bamford — comedy timing as withholding & rhythm-violation
- Iain McGilchrist — left/right hemisphere as attentional modes
- Eugen Herrigel, *Zen in the Art of Archery* — the master as someone the student's nervous system patterns on

---

## 7. Cousins, siblings, ancestors

- **Dancebot v1** (March 2026, `github.com/tmad4000/Dancebot`) — abstract gestural companion, knob-driven visuals. Different concept, but the camera + pose plumbing is reusable.
- **Tone-of-voice modulation project** (sibling) — same co-regulation premise applied to spoken prosody. Should share a user nervous-system model with entrain once the model exists.
- **Kitsune & Nymeria** (`openclaw-kitsune`, beads `code-zco`) — desktop companion creatures with personality. Could become entrain's embodiment when the substrate's ready.

---

## 8. Open forks at end of session 1

Tracked in [open-questions.md](open-questions.md). Briefly:

1. Character aesthetic (lean: humanoid + face)
2. Body image of the agent (tail? ears? asymmetry?)
3. Motif naming (lean: agent names in character)
4. REFUSE frequency cap?
5. **Secret narrative spine? (lean: yes for v2)** — turns each session into a mystery
6. Perception fallback: template-only first, VLM later
7. Voice integration timing — sibling for now, share user-model later
8. Embodiment surface (browser webcam → AR → desktop pet)
9. Single agent or several? (cousin to Kitsune/Nymeria split)
10. Privacy — local-only by default
11. Failure of attunement (visible confusion, not confident randomness)
12. Who sets the Phase 6 goal? (lean: opening ritual + UI prompt)

---

## What's load-bearing if you read nothing else

1. **Two-tier loop.** Fast mechanical coupling every frame (no LLM); slow LLM director on turn boundaries. The fast loop is what makes the partner feel alive; the slow loop is what makes it *interesting*.
2. **Motifs are the meaning-making mechanism.** When the human does the same shape twice, that's the beginning of a private language. The agent must treat motifs as sacred.
3. **INTEREST, not harmony.** Optimize for the human leaning in to find out what happens next, not for agreement or feel-good.
4. **REFUSE is a first-class action.** Without it, there's no presence-through-restraint, no rhythm-violation, no comedic timing.
5. **Invited influence, not subliminal.** User states the direction; agent serves it; never optimizes for engagement/retention.
6. **Prosody is the substrate.** Movement, voice, comedy timing, teaching cadence — all the same operation in different media. The three modalities should share a user nervous-system model.

---

*Session ended after project scaffolding + beads tickets created. Next: pick up `entrain-st8` (decide character aesthetic) and `entrain-il4.1` (set up pose pipeline) in parallel.*
