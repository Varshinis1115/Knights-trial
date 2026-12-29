# Knight's Trial

Open `index.html` in a browser to play. `trial-manager.js` tracks the active trial, game state (`ready`, `playing`, `won`, or `lost`), and completed trial IDs in separate `combat` and `puzzle` categories.

Puzzle challenges can use the manager independently:

```js
KnightsTrialManager.startTrial("puzzle", "rune-lock");
KnightsTrialManager.completePuzzleTrial("rune-lock");
```

Use `completeCombatTrial(id)` for combat challenges, `failCurrentTrial()` to mark an active trial lost, and `getSnapshot()` to read the current trial and completion lists. Completion records are kept in memory for the current page session.
