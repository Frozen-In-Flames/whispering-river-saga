# BUILD-REPORT: Whispering River Saga v1.0.0

Program: LinkedIn-to-GitHub queue, Astral Gateway edition 390.
Source article: Aries Hilton, The Astral Gateway, edition 390.
Shipped name: Whispering River Saga.
Repo: https://github.com/Frozen-In-Flames/whispering-river-saga
Live demo: https://frozen-in-flames.github.io/whispering-river-saga/
Build date: December 2, 2026.

Whispering River Saga is a relaxation timer, not a medical device. It diagnoses nothing, treats nothing, and claims no effect on any condition.

## Claims (goal level, each labeled with proof status)

- C1. Describing a mood as an invented weather system interrupts a stress loop more effectively than describing the mood directly, because the strangeness of the metaphor moves attention out of survival mode. Status: UNPROVEN (no measurement in the article; v1 ships the mechanism, not the claim, and labels any calming benefit unmeasured). Proof attached: none. The build ships the scene builder only.
- C2. A timed, audio-only guided sequence (narration plus breath cues plus humming cues, 0:00 to 3:00) steadies breathing and loosens jaw, shoulder, and back tension during the session. Status: UNPROVEN as an outcome claim (no measurement in the article). The build implements the sequence faithfully and measures only what it can: that the cues fire on time, that the audio plays, and that the user completes sessions. Proof attached: P1.
- C3. A low hum on the exhale relieves jaw and chest tension and gives the brain a stable external sound to lock onto, quieting internally generated sounds. Status: UNPROVEN as an outcome claim. The build implements the hum cue and a constant drone bed. Proof attached: P2.
- C4. Constant wash sounds (fan, drone, steady hum) calm the orienting reflex better than rhythmic or intermittent sounds, because the survival brain reads "no movement" as "no threat". Status: UNPROVEN as an outcome claim. The build implements a constant drone bed and does not implement rhythmic pulsing beds. Proof attached: P2.
- C5. A longer exhale than inhale, led gently and never forced, signals the vagus nerve that threat is easing. Status: UNPROVEN as a physiological claim in this build. The build implements the pacing (exhale longer than inhale) as a timer, and makes no physiological claim in its copy. Proof attached: P3.
- C6. Small post-session anchors (1-2 keyword micro-journal entries, a physical cue, a voice-note recording in the user's own voice) let the user recall the relaxed state later without breaking the relaxation itself. Status: UNPROVEN as a memory claim. The build implements the logging and recording features, and measures only usage (entries saved, recordings made), not recall. Proof attached: P4, P5.
- C7. The app is a relaxation and timing tool, not a medical device. It diagnoses nothing, treats nothing, and claims no efficacy. Status: a scope boundary, not a claim to prove; enforced by copy review and by the absence of any diagnostic or treatment wording in the shipped UI. Proof attached: P6.

## Implications

- If C1 holds, a relaxation app does not need a mood-diagnosis step; it needs a scene builder, so the first screen is "describe your weather", not "rate your anxiety". The build follows this: the first screen is the weather builder.
- If C2 and C3 hold, the core product is a timer with a voice, not a content library; one faithful 3-minute protocol, well paced, is the product. The build follows this: v1 ships exactly one protocol.
- If C4 holds, the sound bed must be constant by design, and any future rhythmic feature must be tested against the constant bed rather than added casually. The build follows this: the drone graph contains no LFO and no pulsing, proven in P2.
- If C6 holds, the session log is part of the therapy, not an analytics afterthought; the log is the memory of the calm, so it must be local, private, and exportable by the user. The build follows this: localStorage only, no server, JSON and text export.
- The UVP follows from C1 plus C2: weather framing plus timed audio guidance is a protocol a user can run in 3 minutes, lying down, with headphones, without reading anything and without being asked to fix anything.

## Methods

Best-way comparison, implementation choices only, never second-guessing the intent. Past, present, and future options weighed on technical grounds.

- Delivery form: a single-file browser app (HTML plus Web Audio API) is best for v1, because the protocol needs timed audio, a visual breath pacer, and local session storage with no install and no server. Past option, a native mobile app, would add store review and install friction for a 3-minute timer. Future option, a native app with background audio and health integration, is deferred; the browser app is built so its timer engine and session log port cleanly.
- Narration voice: the article offers the saga as audio-only guidance and suggests recording it in the user's own voice. Best for v1 is a two-track approach: a built-in spoken-cue track using the browser speech synthesizer so the demo works with no microphone, plus a record-your-own-voice path using the browser MediaRecorder API so the user can replace the narration with their own voice, as the article describes. Past option, text-only display, contradicts the article's listening-mode goal and is rejected. Future option, a trained voice clone, is out of scope for v1 and carries impersonation risk if applied to any voice but the user's own.
- Breath pacing: a visual pacer (expanding and contracting circle, with inhale and exhale labels) synchronized to the session clock, driven by the engine's injected clock for timing accuracy, not by setTimeout alone. The pacer uses exhale-longer-than-inhale timing per the article (inhale 4 seconds, exhale 6 seconds; gentle, never forced; the UI says "let the breath be small" rather than "breathe deeply").
- Sound bed: a constant low drone generated with the Web Audio API (two low sine tones at 55 Hz and 110 Hz plus low-pass filtered noise at 400 Hz, no rhythmic pulsing, no beat), with a volume control and a mute. Generated audio is best for v1 because it is constant by construction and needs no audio files; pre-recorded loops risk audible seams that would break the "constant" property.
- Mood-weather UI: a scene builder with free-text weather description plus the article's four preset scenes ("lightning made of bubble wrap over a neon desert", "rain falling through a particle accelerator", "a low-pressure basin in the middle of a collider", "mist over a still river"). The chosen weather sets the session backdrop words and is stored with the session log.
- Session logging: local-only storage (localStorage) of date, duration, weather, hum used, and the user's 1-2 keyword micro-journal entry, plus optional voice-note recordings stored locally in IndexedDB. No account, no server, no analytics. Export as JSON or plain text, user-initiated.
- Timer engine: the seven article segments (0:00-0:20, 0:20-0:50, 0:50-1:20, 1:20-1:50, 1:50-2:20, 2:20-2:50, 2:50-3:00) as data, not hardcoded prose, so segment text, timing, and cues are editable and testable. The engine supports pause and resume, and a gentle early exit that fades the drone and logs a partial session rather than abandoning it. The engine takes an injected clock so tests can drive it exactly.
- Safety copy: every screen carries the plain statement that this is a relaxation timer, not a medical device, and that it names no condition and promises no medical result. No health claims appear in the UI, the README, or the release notes. The README records the excluded material (see BUILD-REPORT.md) so a future contributor does not re-add it.

## Proofs

All proofs are automated in `tests/run.js` (run with `node tests/run.js`), except the live-demo check, which was done by hand against the published page. 13 tests, 13 passed, 0 failed.

- P1 (timer fidelity): the engine fires each of the seven segment cues at the article's timestamps. Recorded run: cues at 0, 20, 50, 80, 110, 140, and 170 seconds, finish event at 180 seconds. 15 boundary checks (19.999/20, 49.999/50, 79.999/80, 109.999/110, 139.999/140, 169.999/170, plus 180) all pass. Pause test: paused at 30 seconds elapsed, 60 seconds of wall-clock time passed while paused, elapsed stayed at 30 seconds, resumed and finished at 180 seconds elapsed.
- P2 (audio): the drone bed is constant. The fake audio graph recorded 0 connections from any node to any gain AudioParam (no LFO), exactly 1 automated gain (the master), exactly 1 fade-in ramp to the requested volume, and a modeled post-fade envelope spread of 0 over 77 one-second samples. Stop produces exactly 1 fade-out ramp to 0. The hum cue sounds only on the exhale of hum segments 3 and 6 (hum-exhale ticks recorded across a full 180 second run; the gate was checked at every second: hum is on only when segment.hum is true and the pacer phase is exhale). The hum node itself uses 4 linear ramps for 2 on/off cycles and 0 periodic automation calls.
- P3 (pacer): inhale 4 seconds, exhale 6 seconds, exhale longer than inhale, in every paced segment (1 through 6), measured by sampling each segment at 0.5 second steps and checking every inhale run and exhale run. Segment 7 returns the "rest" phase (breathe normally, not paced).
- P4 (session log): a completed session writes exactly one log entry with date, duration 180, weather, and keywords; JSON export parses back to the identical entries; text export carries the entry. Negative control: a session ended early at 75 seconds logs as partial (complete false, duration 75), not complete. Keywords are capped at 2 per entry (4 supplied, 2 stored).
- P5 (voice recording): a full session start makes 0 microphone requests (negative control: getUserMedia call count stayed 0 through a complete 180 second run). An explicit record start makes exactly 1 microphone request and moves the recorder to the recording state. Stopping saves a non-empty recording to the store (swap: custom narration present). Deleting it restores the built-in voice (store load returns null).
- P6 (copy audit): all shipped UI copy, README, release notes, and this report were scanned against the banned-term list held in tests/run.js. 0 banned terms outside the safety disclaimer sentence. The safety copy (the "not a medical device" disclaimer) is present on all 3 screens and in the README and release notes. 0 em dashes in any shipped file. The article title is not carried onto GitHub in any shipped file. The voice recording copy states it is not voice cloning and not singing synthesis.

Live-demo verification: the published GitHub Pages demo was opened and the session flow was run as a user would (scene pick, start, segment changes at 0:20, 0:50, 1:20, 1:50, 2:20, and 2:50, pacer inhale/exhale labels, constant drone with no pulsing, pause and resume, early exit logging a partial session, keyword save appearing in the log). Result: verified, all checks passed. See the Verification section below.

## What stays UNPROVEN

C1 through C6 remain labeled UNPROVEN as outcome claims until a measured study exists, which v1 does not attempt. The build proves the mechanism runs faithfully; it does not prove the mechanism calms anyone. No outcome claim from the source article is repeated as fact anywhere in the repo.

## Excluded material (recorded so no future run re-adds it)

- The "SBIR Energy Forensics / thermodynamic theft" code from the source article is not reproduced, not implemented, and not referenced as evidence anywhere in the repo.
- No health or medical claim from the article is repeated as fact: no tears chemistry, no hypnagogia effects, no medication effects, no injury or hospital narrative.
- No mind-reading claim of any kind.
- No advocacy or legal material from the article is implemented or summarized as fact.
- The "body release blueprint" is a version 2 candidate, not in this version.

## Verification

- Automated tests: 13 passed, 0 failed (`node tests/run.js`).
- Live demo: verified as a user would (see Proofs, live-demo verification).
- Release: v1.0.0, published (not draft), with release notes explaining what is new and why it was added.
- GitHub Pages: enabled from the main branch, demo live at https://frozen-in-flames.github.io/whispering-river-saga/
