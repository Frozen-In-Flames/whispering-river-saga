# Whispering River Saga v1.0.0 release notes

Whispering River Saga is a relaxation timer, not a medical device. It diagnoses nothing, treats nothing, and claims no effect on any condition.

## What is new

This is the first release. It ships the complete three minute Whispering River Saga protocol as a single-file browser app, with nothing else in it.

- The seven-part timed protocol (0:00 to 3:00) as data, with narration cues firing at the article's timestamps. This is new because the protocol is the product: one faithful three minute run, well paced, instead of a content library.
- A breath pacer with a longer exhale than inhale (4 seconds in, 6 seconds out), driven by the session clock. This is new because the article paces the body through breath, so the pacer has to match the audio clock and never rush the exhale.
- A constant drone bed generated with the Web Audio API (low sine tones plus low-pass filtered noise, no rhythmic pulsing, no beat). This is new because the article's design depends on a constant sound as a stable external reference, and a generated bed is constant by construction where a looped recording could seam and break that property.
- Humming cues on the exhale of parts 3 and 6, with a soft reference tone. This is new because the hum is one of the article's named anchors, and the cue has to arrive on the exhale, not on a fixed timer.
- A mood-weather scene builder: free-text weather plus the article's four preset scenes. This is new because the article's first move is to describe a mood as weather, so the first screen asks for weather instead of asking the user to rate a feeling.
- Local-only session logging with one or two keyword micro-journal entries, pause and resume, gentle early exit that logs a partial session, and JSON or text export. This is new because the article frames the log as the memory of the calm, so it has to be private, local, and exportable by the user.
- Optional own-voice narration recording through the browser MediaRecorder API, with delete-to-restore of the built-in voice. This is new because the article suggests recording the saga in the user's own voice and listening back afterward. Recording never starts on its own. It is not voice cloning and it is not singing synthesis.
- Safety copy on every screen. This is new because the app must never be mistaken for a medical device, so the boundary is stated where the user is looking, not buried in a footer.

## What this release does not claim

The outcome claims in the source article are unmeasured, and this release repeats none of them as fact. Claims C1 through C6 in BUILD-REPORT.md stay labeled UNPROVEN. The build proves only that the mechanism runs faithfully: timer fidelity, constant drone, pacer timing, log correctness, voice-recording swap, and a clean copy audit. See BUILD-REPORT.md for the proofs.

## Tests

13 automated tests, all green. See BUILD-REPORT.md, Proofs, for the numbers.
