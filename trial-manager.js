(() => {
  "use strict";

  const completedTrials = {
    combat: new Set(),
    puzzle: new Set()
  };
  let currentTrial = null;
  let gameState = "ready";

  function startTrial(category, id) {
    if (!Object.prototype.hasOwnProperty.call(completedTrials, category)) {
      throw new TypeError(`Unknown trial category: ${category}`);
    }
    if (typeof id !== "string" || id.trim() === "") {
      throw new TypeError("A trial ID is required.");
    }
    if (gameState === "playing") {
      throw new Error("A trial is already in progress.");
    }

    currentTrial = { category, id };
    gameState = "playing";
    return getSnapshot();
  }

  function completeTrial(category, id) {
    if (!currentTrial || currentTrial.category !== category || currentTrial.id !== id) {
      return false;
    }

    completedTrials[category].add(id);
    currentTrial = null;
    gameState = "won";
    return true;
  }

  function completeCombatTrial(id) {
    return completeTrial("combat", id);
  }

  function completePuzzleTrial(id) {
    return completeTrial("puzzle", id);
  }

  function failCurrentTrial() {
    if (!currentTrial || gameState !== "playing") return false;
    gameState = "lost";
    return true;
  }

  function reset() {
    completedTrials.combat.clear();
    completedTrials.puzzle.clear();
    currentTrial = null;
    gameState = "ready";
    return getSnapshot();
  }

  function abandonCurrentTrial() {
    currentTrial = null;
    gameState = "ready";
    return getSnapshot();
  }

  function getSnapshot() {
    return {
      currentTrial: currentTrial ? { ...currentTrial } : null,
      completedTrials: {
        combat: [...completedTrials.combat],
        puzzle: [...completedTrials.puzzle]
      },
      gameState
    };
  }

  window.KnightsTrialManager = Object.freeze({
    get gameState() {
      return gameState;
    },
    get currentTrial() {
      return currentTrial ? { ...currentTrial } : null;
    },
    get completedTrials() {
      return {
        combat: [...completedTrials.combat],
        puzzle: [...completedTrials.puzzle]
      };
    },
    startTrial,
    completeCombatTrial,
    completePuzzleTrial,
    failCurrentTrial,
    reset,
    abandonCurrentTrial,
    getSnapshot
  });
})();
