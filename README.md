# Knight's Trial

Open `index.html` in a browser to play. `trial-manager.js` tracks the active trial, game state (`ready`, `playing`, `won`, or `lost`), and completed trial IDs in separate `combat` and `puzzle` categories.

The castle gate stays sealed until Practice, Warden, and Rune Sequence are complete. The header shows each challenge's progress and unlocks combat after all three succeed.

The in-game HUD shows the current level or challenge, completed-trial count, renown, elapsed time, and remaining guardians. The timer resets when a challenge or combat run starts and pauses when it ends.

Choose **Practice at the target** on the start screen to try the safe timing puzzle: move near the target and press **E** while the marker is in the gold zone. Mistimed or distant attempts can be retried.

Choose **Challenge the Warden** for a separate, non-combat trial. Follow its marked patrol lane, move close, and press **E** when its timing marker enters the gold zone.

Choose **Solve the rune sequence** to follow the persistent **Moon → Star → Crown** clue. Move near each symbol and press **E** in order; an incorrect choice resets the sequence and displays feedback.

Puzzle challenges can use the manager independently:

```js
KnightsTrialManager.startTrial("puzzle", "rune-lock");
KnightsTrialManager.completePuzzleTrial("rune-lock");
```

Use `completeCombatTrial(id)` for combat challenges, `failCurrentTrial()` to mark an active trial lost, and `getSnapshot()` to read the current trial and completion lists. Completion records are kept in memory for the current page session.
