# Whispering River Saga

A timed-audio guided-relaxation app. It runs one three minute protocol: seven timed parts, breath pacing with a longer exhale than inhale, humming cues on the exhale, a constant drone bed, mood-as-weather scene building, and local session logging.

Whispering River Saga is a relaxation timer, not a medical device. It diagnoses nothing, treats nothing, and claims no effect on any condition. If you feel unwell, stop the session and seek care from a qualified professional.

## What it is

The protocol comes from Aries Hilton, The Astral Gateway, edition 390. The design goal is to coax the nervous system into regulated flow by treating mood as weather, by listening instead of reading, and by cueing breath, hum, and small movement on a timer.

The unique value is the combination, not any single piece: the weather metaphor reframes the feeling, the timed narration paces the body, and the steady hum gives the nervous system a stable external reference while the story runs.

## The three minute protocol

Seven parts, as data in `index.html`, not hardcoded prose:

| Time | Part | What happens |
|------|------|--------------|
| 0:00-0:20 | Notice the body | Shoulders drop, jaw loosens, arms rest softly. Small inhale, soft exhale through pursed lips. |
| 0:20-0:50 | The river | Silver leaves spiral on still water. Inhale draws the river's calm in. Exhale carries away tightness. |
| 0:50-1:20 | The hum | A soft hum on the exhale, like the river whispering through stones. |
| 1:20-1:50 | The mist | Mist swirls around the sinuses and throat. Small, gentle inhales. No forcing. |
| 1:50-2:20 | The golden bird | A golden bird flutters over the river. Inhale brushes warmth along the temples. |
| 2:20-2:50 | Ripples | Arms, jaw, and back soften. Keep humming if it feels good, or just breathe normally. |
| 2:50-3:00 | Settling | The river sound fades. The bird settles in the trees. Breathing returns to its normal rhythm. |

## How to use it

1. Open the live demo. No install, no account, no sign-in.
2. Describe your weather in your own words, or pick a preset scene. Your weather sets the backdrop for the session.
3. Press play with headphones on. The breath pacer expands and contracts with inhale and exhale labels. The drone bed plays underneath and never pulses.
4. After the session, add one or two keyword entries to your session log, for example "warm river, chest soft".

Pause and resume with the button or the Space key. End early with the button or the E key. An early exit fades the drone and logs a partial session, never a complete one.

## Your voice

The built-in voice reads each cue aloud. You can also record the saga in your own voice and play a session back with your recording. Recording never starts on its own. It starts only when you press record, and it records only your guided narration for your own playback. It is not voice cloning and it is not singing synthesis. Deleting your recording restores the built-in voice.

## Privacy

Everything stays in your browser, on your device. Sessions, keywords, and recordings are stored locally. There is no account, no server, and no analytics. Export your log as JSON or plain text whenever you like. Clearing browser data clears your sessions and recordings.

## What this build proves, and what it does not

The build proves the mechanism runs faithfully: cues fire at the article's timestamps, the drone bed is constant, the pacer gives a longer exhale than inhale, the log records complete and partial sessions correctly, and the voice recording swaps in and out without ever auto-starting. See `BUILD-REPORT.md` for the claims, the methods, and the numbered proofs.

The outcome claims in the source article are unmeasured, and this app repeats none of them as fact. Claims C1 through C6 in `BUILD-REPORT.md` stay labeled UNPROVEN until a measured study exists, which this version does not attempt.

## What is excluded, on purpose

- The "SBIR Energy Forensics / thermodynamic theft" code from the source article is not reproduced, not implemented, and not referenced as evidence anywhere in this repo.
- No health or medical claim from the article is repeated as fact. The excluded claims are named in `BUILD-REPORT.md`, in the Excluded material section.
- No claim to read, infer, or respond to the user's mental state. The mood-weather scene is entered by the user, in their own words.
- No advocacy or legal material from the article is implemented or summarized as fact.
- The "body release blueprint" is a version 2 candidate, not in this version.

## Run the tests

```
node tests/run.js
```

The suite loads the shipped `index.html`, runs its real script with stubbed browser APIs, and checks timer fidelity, pacer timing, drone constancy, log correctness, voice-recording swap and restore with a no-auto-start negative control, and a copy audit. All tests must be green before a release ships.

## Files

- `index.html`: the whole app. One file, HTML plus Web Audio API. No build step.
- `tests/run.js`: the test suite. No dependencies.
- `BUILD-REPORT.md`: claims, implications, methods, and proofs, in patent-office form.
- `RELEASE_NOTES.md`: release notes for v1.0.0.

## License

Apache-2.0. See `LICENSE`.
