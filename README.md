# Knight's Trial

Open `index.html` in a browser to play. `trial-manager.js` tracks the active trial, game state (`ready`, `playing`, `won`, or `lost`), and completed trial IDs in separate `combat` and `puzzle` categories.

The title screen's **Play** button opens level select. Level 1 is a calm, single-screen training courtyard. The target, friendly Warden, and rune switches are visible together and placed for easy access. There are no countdowns or moving blockers; the HUD timer is informational only.

Level 2, the keep's single-screen trial chamber, stays locked until Level 1 is complete. Its target, Warden, and rune gallery are spread across the room and can be visited in any order; target practice is optional, but the opponent challenge and advanced puzzle are both required to open the final keep gate. The HUD marks each objective as incomplete or complete and tracks final-gate progress. Complete both required trials within the two-minute countdown; opening the final gate completes Level 2 and shows the victory screen. If time expires first, the defeat screen offers an instant restart and a return to the title screen. Incorrect rune sequences reset but can be retried before time runs out. Follow the floor markers and use the same movement and **E** interaction controls. The rune gallery has five symbols; open **RUNE CLUE** above the canvas to read its ordering hints. Correct presses illuminate the symbols, while mistakes reset the sequence and give a hint without naming the answer. Three glowing wards move predictably along fixed paths. Wait for an opening or press **Space** to hop over them safely; the wards do not cause damage. The Level 1 victory screen offers **Continue**, **Restart Level 1**, and **Return to Title**. Continue enters Level 2; returning to the title preserves the unlock for this page session. Victory and defeat screens offer **Restart Level 2** and **Return to Title**; press **R** during a level or end screen to restart it.

The header and in-game HUD show challenge progress. The HUD also shows the current level or challenge, renown, and either the Level 2 time remaining or the Level 1 elapsed time. Each completed trial awards 100 renown; optional Level 2 target practice earns points but does not count toward opening the final gate.

Choose **Practice at the target**, move nearby, and press **E** to complete the safe practice challenge.

Choose **Challenge the Warden** for a friendly, non-combat challenge. Move close to the stationary Warden and press **E** when ready.

Choose **Solve the rune sequence** to follow the persistent **Moon → Star → Crown** clue. Move near each switch and press **E** in order; an incorrect choice resets the sequence and displays feedback.

Puzzle challenges can use the manager independently:

```js
KnightsTrialManager.startTrial("puzzle", "rune-lock");
KnightsTrialManager.completePuzzleTrial("rune-lock");
```

Use `completeCombatTrial(id)` for combat challenges, `failCurrentTrial()` to mark an active trial lost, `reset()` to clear all progress, `abandonCurrentTrial()` to return to a menu while preserving progress, and `getSnapshot()` to read the current trial and completion lists. Completion records are kept in memory for the current page session.
