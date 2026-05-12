# Open design questions

Forks not yet decided. Each tagged with a tentative lean.

## 1. Character aesthetic
- (a) Silhouette dancer (Just-Dance style) — clean body legibility, weak emotional channel
- (b) **Doodled humanoid with expressive face** ← *lean*
- (c) Creature (animal-like, tail, ears) — emotional but ambiguous body
- (d) The user's own recorded body — uncanny / personal
- (e) Abstract — particles, ribbons, no anthropomorphism

## 2. Body image of the agent
What does it *have*? Two arms / two legs / face is baseline. Does it have a tail? Ears that perk? An asymmetry it carries? This shapes its gesture vocabulary and its sense of self.

## 3. Motif naming
- (a) System-labeled (`motif_001_slow_spiral`)
- (b) **Agent names them in character** ("the long arc") ← *lean*
- (c) User names them via button

## 4. REFUSE — frequency cap?
REFUSE is powerful but a broody agent could collapse into always refusing. Probably cap at ~1 in 6 turns. Or make it cost some mood resource.

## 5. Secret narrative spine?
Should the agent have a long-horizon hidden goal it's slowly working toward? Turns every session into a mystery — *what is this thing trying to show me?* Spicy. **Tentatively yes for v2.**

## 6. Perception fallback
- (a) Template-only (snappy, bounded vocab, no API)
- (b) Template + VLM fallback (slower, unbounded, $)
**Start template-only.** Add VLM when we hit the "what is this gesture?" wall.

## 7. Voice integration timing
Same project or sibling? When to merge?
- Sibling for now. Share a common "user nervous-system model" once it exists.

## 8. Embodiment surface
- (a) Webcam in browser ← *start here*
- (b) Vision Pro / AR glasses — agent in your room
- (c) Desktop pet (cousin to Kitsune/Nymeria)
- (d) Phone front camera (mobile)

## 9. Single agent or several?
One persistent partner, or several you can call up (different "personalities" — like calling a different friend)? Cousin to Kitsune/Nymeria split.

## 10. Privacy
Webcam video, body state estimates — what gets persisted, where?
- Default: local-only (LocalStorage / IndexedDB)
- Cloud sync optional and opt-in
- Body state estimates (arousal, openness) should *probably* never leave the device

## 11. Failure of attunement
What happens when the agent can't read you, or reads you wrong? Right response is probably *visible confusion* — agent tilts head, looks puzzled, offers a softer move. Don't paper over with confident-sounding randomness.

## 12. Who is the goal-setter for Phase 6?
When consciousness modulation comes online, who says "settle me" vs "wake me up"? The user explicitly, via a setting? Voice? A check-in ritual at session start? **Tentatively: a short ritual** — agent does an opening pose, user mirrors at whatever intensity feels right, agent reads that intensity as the day's baseline and asks (via a UI prompt, not gesture) where you want to go from there.
