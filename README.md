# Quiz Out Loud

A three-question quiz you play with your voice. Each question is read aloud; tap the mic and say the answer. Answers are checked with fuzzy matching, so small speech-recognition slips still count.

Play: https://strickertje.github.io/voice-quiz/

- Questions live in `questions.js`.
- Tests: `node --experimental-default-type=module test/match.test.mjs` and `test/voices.test.mjs`
- The best English voice on the device is picked automatically (Apple's joke voices are skipped); players can switch voice on the start screen.
