(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const startButton = document.getElementById("start-button");
  const level1Button = document.getElementById("level1-button");
  const level2Button = document.getElementById("level2-button");
  const level2Access = level2Button.querySelector(".level-access");
  const practiceButton = document.getElementById("practice-button");
  const opponentButton = document.getElementById("opponent-button");
  const sequenceButton = document.getElementById("sequence-button");
  const restartButton = document.getElementById("restart-button");
  const titleButton = document.getElementById("title-button");
  const practiceFeedback = document.getElementById("practice-feedback");
  const trialProgressElement = document.getElementById("trial-progress");
  const gateStatusElement = document.getElementById("gate-status");
  const gateStatusLabel = document.getElementById("gate-status-label");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayCopy = document.getElementById("overlay-copy");
  const overlayEyebrow = document.getElementById("overlay-eyebrow");
  const overlayNote = document.getElementById("overlay-note");
  const chapterElement = document.getElementById("chapter");
  const objective = document.getElementById("objective");
  const keepClueElement = document.getElementById("keep-clue");
  const levelElement = document.getElementById("hud-level");
  const trialsElement = document.getElementById("hud-trials");
  const guardiansElement = document.getElementById("hud-guardians");
  const timerElement = document.getElementById("hud-timer");
  const timerLabelElement = document.getElementById("hud-timer-label");
  const heartsElement = document.getElementById("hearts");
  const scoreElement = document.getElementById("hud-score");
  const spaceActionElement = document.getElementById("space-action");
  const keepTrialProgressElement = document.getElementById("keep-trial-progress");
  const trialManager = window.KnightsTrialManager;

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const ARENA_BOUNDS = { left: 93, right: WIDTH - 93, top: 154, bottom: HEIGHT - 78 };
  const PRACTICE_TRIAL_ID = "training-target";
  const WARDEN_TRIAL_ID = "patrol-warden";
  const RUNE_TRIAL_ID = "rune-sequence";
  const PRACTICE_TARGET = { x: 230, y: 300, radius: 27 };
  const PRACTICE_REACH = 88;
  const WARDEN_POSITION = { x: 450, y: 300 };
  const WARDEN_REACH = 112;
  const KEEP_TARGET = { x: 145, y: 414, radius: 27 };
  const KEEP_WARDEN = { x: 815, y: 246 };
  const KEEP_RUNES = [
    { id: "moon", label: "MOON", x: 270, y: 183 },
    { id: "flame", label: "FLAME", x: 365, y: 183 },
    { id: "star", label: "STAR", x: 460, y: 183 },
    { id: "crown", label: "CROWN", x: 555, y: 183 },
    { id: "shield", label: "SHIELD", x: 650, y: 183 }
  ];
  const KEEP_RUNE_SEQUENCE = ["moon", "flame", "star", "crown", "shield"];
  const KEEP_TRIALS = [
    { id: "keep-target", label: "Target Practice", x: KEEP_TARGET.x, y: KEEP_TARGET.y, reach: PRACTICE_REACH },
    { id: "keep-warden", label: "Warden's Test", x: KEEP_WARDEN.x, y: KEEP_WARDEN.y, reach: WARDEN_REACH },
    { id: "keep-runes", label: "Rune Sequence", x: 460, y: 183, reach: 205 }
  ];
  const KEEP_GATE_REQUIREMENTS = [
    { id: "keep-warden", label: "Opponent challenge" },
    { id: "keep-runes", label: "Advanced puzzle" }
  ];
  const KEEP_TRIAL_TIME_LIMIT = 120;
  const KEEP_BLOCKER_PATHS = [
    { axis: "x", from: 260, to: 700, fixed: 306, width: 76, height: 20, speed: 90, phase: 0 },
    { axis: "x", from: 300, to: 650, fixed: 376, width: 62, height: 18, speed: 72, phase: 1.8 },
    { axis: "y", from: 220, to: 430, fixed: 700, width: 20, height: 60, speed: 58, phase: .9 }
  ];
  const KEEP_HOP_DURATION = .7;
  const KEEP_HOP_HEIGHT = 28;
  const RUNES = [
    { id: "crown", label: "CROWN", x: 610, y: 310 },
    { id: "moon", label: "MOON", x: 710, y: 310 },
    { id: "star", label: "STAR", x: 810, y: 310 }
  ];
  const RUNE_SEQUENCE = ["moon", "star", "crown"];
  const RUNE_REACH = 96;
  const REQUIRED_TRIALS = [
    { key: "practice", id: PRACTICE_TRIAL_ID, label: "Practice" },
    { key: "opponent", id: WARDEN_TRIAL_ID, label: "Warden" },
    { key: "puzzle", id: RUNE_TRIAL_ID, label: "Rune puzzle" }
  ];
  const keys = new Set();
  const totalRounds = 3;
  const player = { x: WIDTH / 2, y: HEIGHT / 2, radius: 20, speed: 225, health: 5, facingX: 1, facingY: 0, attack: 0, invulnerable: 0, turnPulse: 0, jumpTimer: 0 };
  let enemies = [];
  let particles = [];
  let activeMode = "combat";
  let runeProgress = 0;
  let keepRuneProgress = 0;
  const keepCompletedTrials = new Set();
  let gateUnlocked = false;
  let currentScreen = "title";
  let activeLevel = 1;
  let round = 0;
  let score = 0;
  let lastTime = 0;
  let elapsed = 0;
  let runElapsed = 0;
  let keepTimeRemaining = KEEP_TRIAL_TIME_LIMIT;
  let attackCooldown = 0;
  let transitionTimer = 0;

  function getTrialProgress() {
    const completed = trialManager.completedTrials.puzzle;
    const completedCount = REQUIRED_TRIALS.filter((trial) => completed.includes(trial.id)).length;
    return {
      completedCount,
      total: REQUIRED_TRIALS.length
    };
  }

  function getKeepGateProgress() {
    return KEEP_GATE_REQUIREMENTS.filter((trial) => keepCompletedTrials.has(trial.id)).length;
  }

  function isKeepGateUnlocked() {
    return getKeepGateProgress() === KEEP_GATE_REQUIREMENTS.length;
  }

  function updateTrialProgress() {
    const completed = trialManager.completedTrials.puzzle;
    let completedCount = 0;
    for (const trial of REQUIRED_TRIALS) {
      const isComplete = completed.includes(trial.id);
      if (isComplete) completedCount += 1;
      const indicator = trialProgressElement.querySelector(`[data-trial="${trial.key}"]`);
      indicator.dataset.complete = String(isComplete);
      indicator.setAttribute("aria-label", `${trial.label} ${isComplete ? "complete" : "incomplete"}`);
    }

    gateUnlocked = completedCount === REQUIRED_TRIALS.length;
    trialProgressElement.setAttribute("aria-label", `${completedCount} of ${REQUIRED_TRIALS.length} required trials complete`);
    const levelTwoActive = activeLevel === 2;
    trialProgressElement.hidden = levelTwoActive;
    keepTrialProgressElement.hidden = !levelTwoActive;
    if (levelTwoActive) {
      for (const trial of KEEP_TRIALS) {
        const isComplete = keepCompletedTrials.has(trial.id);
        const isRequired = KEEP_GATE_REQUIREMENTS.some((requiredTrial) => requiredTrial.id === trial.id);
        const indicator = keepTrialProgressElement.querySelector(`[data-keep-trial="${trial.id}"]`);
        indicator.dataset.complete = String(isComplete);
        indicator.setAttribute(
          "aria-label",
          `${trial.label} ${isComplete ? "complete" : isRequired ? "incomplete; required for final gate" : "incomplete; optional"}`
        );
      }
      const incompleteObjectives = KEEP_GATE_REQUIREMENTS
        .filter((trial) => !keepCompletedTrials.has(trial.id))
        .map((trial) => trial.label);
      keepTrialProgressElement.setAttribute(
        "aria-label",
        incompleteObjectives.length
          ? `Incomplete final gate objectives: ${incompleteObjectives.join(", ")}`
          : "All final gate objectives complete"
      );
    }

    const displayGateUnlocked = levelTwoActive ? isKeepGateUnlocked() : gateUnlocked;
    const displayGateCount = levelTwoActive ? getKeepGateProgress() : completedCount;
    const displayGateTotal = levelTwoActive ? KEEP_GATE_REQUIREMENTS.length : REQUIRED_TRIALS.length;
    const displayGateName = levelTwoActive ? "FINAL GATE" : "GATE";
    gateStatusLabel.textContent = `${displayGateName} ${displayGateUnlocked ? "OPEN" : "SEALED"} · ${displayGateCount}/${displayGateTotal}`;
    gateStatusElement.dataset.unlocked = String(displayGateUnlocked);
    gateStatusElement.setAttribute(
      "aria-label",
      `${levelTwoActive ? "Final keep gate" : "Castle gate"} ${displayGateUnlocked ? "open" : "sealed"}; ${displayGateCount} of ${displayGateTotal} required objectives complete`
    );
    trialsElement.textContent = `${displayGateCount} / ${displayGateTotal}`;
    level2Button.disabled = !gateUnlocked;
    level2Access.textContent = gateUnlocked ? "UNLOCKED" : "LOCKED";
    level2Button.setAttribute("aria-label", `Level 2 ${gateUnlocked ? "unlocked" : "locked"}`);
  }

  function formatRunTime(seconds) {
    const totalSeconds = Math.floor(seconds);
    const minutes = Math.floor(totalSeconds / 60);
    const remainingSeconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
  }

  function updateTimerHud() {
    const keepCountdown = activeLevel === 2;
    timerLabelElement.textContent = keepCountdown ? "TIME LEFT" : "ELAPSED";
    timerElement.textContent = formatRunTime(keepCountdown ? keepTimeRemaining : runElapsed);
    timerElement.classList.toggle(
      "timer-warning",
      currentScreen === "level2-trials" && keepTimeRemaining <= 30
    );
  }

  function updateHud() {
    const progress = getTrialProgress();
    const currentTrialCount = activeLevel === 2 ? getKeepGateProgress() : progress.completedCount;
    const currentTrialTotal = activeLevel === 2 ? KEEP_GATE_REQUIREMENTS.length : progress.total;
    const modeLabel = activeMode === "warden" ? "WARDEN" : activeMode === "sequence" ? "RUNES" : "PRACTICE";
    levelElement.textContent = trialManager.gameState === "ready"
      ? String(activeLevel)
      : activeLevel === 2 && activeMode === "keep-trials"
        ? `2 · ${currentTrialCount}/${currentTrialTotal}`
        : activeMode === "combat"
          ? activeLevel === 2
            ? `${activeLevel} · WAVE ${Math.min(round, totalRounds)}/${totalRounds}`
            : `${Math.min(round, totalRounds)} / ${totalRounds}`
          : modeLabel;
    trialsElement.textContent = `${currentTrialCount} / ${currentTrialTotal}`;
    guardiansElement.textContent = activeMode === "combat" && trialManager.gameState !== "ready"
      ? String(enemies.length).padStart(2, "0")
      : "—";
    spaceActionElement.textContent = activeLevel === 2 && activeMode === "keep-trials" ? "HOP" : "STRIKE";
    keepClueElement.hidden = activeLevel !== 2
      || activeMode !== "keep-trials"
      || currentScreen !== "level2-trials";
    scoreElement.textContent = String(score).padStart(4, "0");
    updateTimerHud();
    heartsElement.replaceChildren();
    for (let i = 0; i < 5; i += 1) {
      const heart = document.createElement("span");
      heart.className = `heart${i >= player.health ? " empty" : ""}`;
      heart.setAttribute("aria-hidden", "true");
      heartsElement.append(heart);
    }
    heartsElement.setAttribute("aria-label", `${player.health} of 5 hearts remaining`);
  }

  function showOverlay(eyebrow, title, copy, buttonText) {
    if (overlay.contains(document.activeElement)) document.activeElement.blur();
    overlayEyebrow.textContent = eyebrow;
    overlayTitle.innerHTML = title;
    overlayCopy.textContent = copy;
    startButton.querySelector("span").textContent = buttonText;
    overlayNote.textContent = "NO RUSH · PRESS R TO REPLAY LEVEL 1";
    overlay.classList.remove("level-victory");
    overlay.classList.remove("hidden");
  }

  function setOverlayControls(screen) {
    const primaryScreens = ["title", "level1-victory", "level2-victory", "level2-defeat"];
    const titleScreens = ["level-select", "level1-menu", "level1-victory", "level2-victory", "level2-defeat"];
    const restartScreens = ["level1-menu", "level1-victory", "level2-victory", "level2-defeat"];

    startButton.hidden = !primaryScreens.includes(screen);
    level1Button.hidden = screen !== "level-select";
    level2Button.hidden = screen !== "level-select";
    practiceButton.hidden = screen !== "level1-menu";
    opponentButton.hidden = screen !== "level1-menu";
    sequenceButton.hidden = screen !== "level1-menu";
    restartButton.hidden = !restartScreens.includes(screen)
      || (screen === "level1-menu" && getTrialProgress().completedCount === 0);
    titleButton.hidden = !titleScreens.includes(screen);
    restartButton.textContent = activeLevel === 2 ? "Restart Level 2 (R)" : "Restart Level 1 (R)";
  }

  function showTitleScreen() {
    currentScreen = "title";
    activeLevel = 1;
    chapterElement.textContent = "LEVEL 1 · TRAINING COURTYARD";
    setOverlayControls(currentScreen);
    showOverlay(
      "A SMALL FANTASY ADVENTURE",
      "Knight's<br><em>Trial</em>",
      "Complete the calm courtyard trials to unlock the castle keep.",
      "Play"
    );
    overlayNote.textContent = "PRESS PLAY TO BEGIN";
  }

  function showLevelSelect() {
    currentScreen = "level-select";
    chapterElement.textContent = "SELECT YOUR LEVEL";
    setOverlayControls(currentScreen);
    showOverlay(
      "THE JOURNEY BEGINS",
      "Choose your<br><em>level.</em>",
      "Unlock the keep's distant trials, moving wards, and final gate by completing Level 1.",
      ""
    );
    overlayNote.textContent = gateUnlocked ? "LEVEL 2 UNLOCKED" : "COMPLETE LEVEL 1 TO UNLOCK LEVEL 2";
  }

  function showLevelOneMenu() {
    currentScreen = "level1-menu";
    activeLevel = 1;
    chapterElement.textContent = "LEVEL 1 · TRAINING COURTYARD";
    setOverlayControls(currentScreen);
    showOverlay(
      "LEVEL 1 · TRAINING",
      "The courtyard<br><em>awaits.</em>",
      "Choose a calm courtyard challenge. There is no time limit.",
      ""
    );
    overlayNote.textContent = "NO RUSH · PRESS R TO RESTART LEVEL 1";
  }

  function showLevelVictory() {
    currentScreen = "level1-victory";
    activeLevel = 1;
    chapterElement.textContent = "LEVEL 1 COMPLETE";
    setOverlayControls(currentScreen);
    practiceFeedback.hidden = true;
    objective.textContent = "Level 1 complete. The castle gate is open.";
    showOverlay(
      "LEVEL 1 COMPLETE",
      "The gate<br><em>is open.</em>",
      "All three courtyard trials are complete. Continue to the keep's trial chamber, or press R to replay Level 1.",
      "Continue"
    );
    overlay.classList.add("level-victory");
    overlayNote.textContent = "CONTINUE · RESTART · RETURN TO TITLE";
  }

  function showLevelTwoVictory() {
    currentScreen = "level2-victory";
    activeLevel = 2;
    chapterElement.textContent = "LEVEL 2 COMPLETE";
    practiceFeedback.hidden = true;
    setOverlayControls(currentScreen);
    showOverlay(
      "LEVEL 2 COMPLETE",
      "The keep<br><em>is yours.</em>",
      `You leave the keep with ${score} renown. Continue to level select, restart Level 2, or return to the title screen.`,
      "Continue"
    );
    overlay.classList.add("level-victory");
    overlayNote.textContent = "CONTINUE · RESTART · RETURN TO TITLE";
  }

  function showLevelTwoDefeat(reason = "guardians") {
    currentScreen = "level2-defeat";
    activeLevel = 2;
    chapterElement.textContent = "LEVEL 2 · THE KEEP";
    setOverlayControls(currentScreen);
    practiceFeedback.hidden = true;
    const timedOut = reason === "timeout";
    showOverlay(
      timedOut ? "TIME EXPIRED" : "LEVEL 2 · DEFEAT",
      timedOut ? "Time is up,<br><em>knight.</em>" : "Try again,<br><em>knight.</em>",
      timedOut
        ? "Time ran out before the required trials were complete. Restart Level 2 or return to the title screen."
        : "The guardians remain. Retry Level 2, restart it, or return to the title screen.",
      timedOut ? "Restart Level 2" : "Retry Level 2"
    );
    overlayNote.textContent = "YOUR LEVEL 1 PROGRESS IS SAVED";
  }

  function hideOverlay() {
    if (overlay.contains(document.activeElement)) document.activeElement.blur();
    overlay.classList.add("hidden");
  }

  function setPracticeFeedback(message, result) {
    practiceFeedback.textContent = message;
    practiceFeedback.dataset.result = result;
    practiceFeedback.hidden = false;
  }

  function resetSafeTrial(mode, trialId, x, y, objectiveText) {
    trialManager.startTrial("puzzle", trialId);
    activeMode = mode;
    player.x = x;
    player.y = y;
    player.health = 5;
    player.facingX = 1;
    player.facingY = 0;
    player.turnPulse = 0;
    player.jumpTimer = 0;
    player.attack = 0;
    player.invulnerable = 0;
    attackCooldown = 0;
    enemies = [];
    particles = [];
    round = 0;
    transitionTimer = 0;
    elapsed = 0;
    runElapsed = 0;
    keys.clear();
    objective.textContent = objectiveText;
    practiceFeedback.hidden = true;
    updateHud();
    hideOverlay();
    lastTime = performance.now();
  }

  function startPractice() {
    resetSafeTrial("practice", PRACTICE_TRIAL_ID, PRACTICE_TARGET.x - 70, PRACTICE_TARGET.y, "Practice: stand by the target and press E.");
  }

  function startWardenTrial() {
    resetSafeTrial("warden", WARDEN_TRIAL_ID, WARDEN_POSITION.x - 80, WARDEN_POSITION.y, "Warden: stand nearby and press E to complete the friendly challenge.");
  }

  function attemptPractice() {
    if (activeMode !== "practice") return;
    if (trialManager.gameState === "won") {
      startPractice();
      return;
    }
    if (trialManager.gameState !== "playing") return;

    const distance = Math.hypot(player.x - PRACTICE_TARGET.x, player.y - PRACTICE_TARGET.y);
    if (distance > PRACTICE_REACH) {
      setPracticeFeedback("Too far away — move closer to the target, then try again.", "retry");
      return;
    }

    if (!trialManager.completePuzzleTrial(PRACTICE_TRIAL_ID)) {
      throw new Error("Unable to complete the practice puzzle trial.");
    }
    score += 100;
    updateTrialProgress();
    if (gateUnlocked) {
      showLevelVictory();
    } else {
      objective.textContent = "Target practice complete. Press E to repeat or Enter to continue.";
      setPracticeFeedback("Practice complete! No rush — press E to repeat or Enter to continue.", "success");
    }
    updateHud();
  }

  function attemptWardenTrial() {
    if (activeMode !== "warden") return;
    if (trialManager.gameState === "won") {
      startWardenTrial();
      return;
    }
    if (trialManager.gameState !== "playing") return;

    if (Math.hypot(player.x - WARDEN_POSITION.x, player.y - WARDEN_POSITION.y) > WARDEN_REACH) {
      setPracticeFeedback("Move closer to the Warden, then press E when you're ready.", "retry");
      return;
    }

    if (!trialManager.completePuzzleTrial(WARDEN_TRIAL_ID)) {
      throw new Error("Unable to complete the Warden puzzle trial.");
    }
    score += 100;
    updateTrialProgress();
    if (gateUnlocked) {
      showLevelVictory();
    } else {
      objective.textContent = "Warden challenge complete. Press E to repeat or Enter to continue.";
      setPracticeFeedback("Friendly challenge complete! Press E to replay or Enter to continue.", "success");
    }
    updateHud();
  }

  function startRuneSequence() {
    runeProgress = 0;
    const firstRune = RUNES.find((rune) => rune.id === RUNE_SEQUENCE[0]);
    resetSafeTrial("sequence", RUNE_TRIAL_ID, firstRune.x, firstRune.y + 60, "CLUE: MOON → STAR → CROWN");
    setPracticeFeedback("Start by the Moon switch. Follow the clue at your own pace.", "info");
  }

  function attemptRuneSequence() {
    if (activeMode !== "sequence") return;
    if (trialManager.gameState === "won") {
      startRuneSequence();
      return;
    }
    if (trialManager.gameState !== "playing") return;

    let selectedRune = null;
    let selectedDistance = Infinity;
    for (const rune of RUNES) {
      const distance = Math.hypot(player.x - rune.x, player.y - rune.y);
      if (distance <= RUNE_REACH && distance < selectedDistance) {
        selectedRune = rune;
        selectedDistance = distance;
      }
    }
    if (!selectedRune) {
      setPracticeFeedback("Move close to one of the rune stones, then press E.", "retry");
      return;
    }

    const expectedId = RUNE_SEQUENCE[runeProgress];
    if (selectedRune.id !== expectedId) {
      runeProgress = 0;
      setPracticeFeedback("Incorrect rune. Start again with Moon, as the clue shows.", "retry");
      return;
    }

    runeProgress += 1;
    if (runeProgress === RUNE_SEQUENCE.length) {
      if (!trialManager.completePuzzleTrial(RUNE_TRIAL_ID)) {
        throw new Error("Unable to complete the rune sequence trial.");
      }
      score += 100;
      updateTrialProgress();
      if (gateUnlocked) {
        showLevelVictory();
      } else {
        objective.textContent = "Rune sequence complete. Press E to replay or Enter for combat.";
        setPracticeFeedback("Correct sequence! The trial is complete. Press E to replay or Enter for combat.", "success");
      }
      updateHud();
      return;
    }

    const nextRune = RUNES.find((rune) => rune.id === RUNE_SEQUENCE[runeProgress]);
    setPracticeFeedback(`Correct: ${selectedRune.label}. Next, choose ${nextRune.label}.`, "success");
  }

  function prepareKeepTrial(trialId) {
    const currentTrial = trialManager.currentTrial;
    if (currentTrial && currentTrial.id === trialId) return;
    if (currentTrial) trialManager.abandonCurrentTrial();
    trialManager.startTrial("puzzle", trialId);
  }

  function beginKeepCombat() {
    currentScreen = "level2";
    activeMode = "combat";
    trialManager.startTrial("combat", "keep-guardians");
    player.x = WIDTH / 2;
    player.y = HEIGHT / 2 + 70;
    player.jumpTimer = 0;
    objective.textContent = "The keep's guardians emerge. Defeat all three waves.";
    practiceFeedback.hidden = true;
    round = 0;
    transitionTimer = 0;
    spawnRound();
    updateHud();
  }

  function completeKeepTrial(trialId) {
    prepareKeepTrial(trialId);
    if (!trialManager.completePuzzleTrial(trialId)) {
      throw new Error(`Unable to complete Level 2 trial: ${trialId}.`);
    }
    keepCompletedTrials.add(trialId);
    score += 100;
    keepRuneProgress = 0;
    updateTrialProgress();

    if (isKeepGateUnlocked()) {
      objective.textContent = "The final castle gate opens. All required trials are complete.";
      showLevelTwoVictory();
      updateHud();
      return;
    }

    const nextRequiredTrial = KEEP_GATE_REQUIREMENTS.find((trial) => !keepCompletedTrials.has(trial.id));
    const nextTrial = KEEP_TRIALS.find((trial) => trial.id === nextRequiredTrial.id);
    prepareKeepTrial(nextTrial.id);
    const completedTrial = KEEP_TRIALS.find((trial) => trial.id === trialId);
    const remainingObjectives = KEEP_GATE_REQUIREMENTS
      .filter((trial) => !keepCompletedTrials.has(trial.id))
      .map((trial) => trial.label);
    objective.textContent = `${completedTrial.label} complete. Final gate still needs: ${remainingObjectives.join(" and ")}.`;
    setPracticeFeedback(
      `${completedTrial.label} complete! +100 renown. Still required: ${remainingObjectives.join(" and ")}.`,
      "success"
    );
    updateHud();
  }

  function attemptKeepRuneSequence() {
    let selectedRune = null;
    let selectedDistance = Infinity;
    for (const rune of KEEP_RUNES) {
      const distance = Math.hypot(player.x - rune.x, player.y - rune.y);
      if (distance <= RUNE_REACH && distance < selectedDistance) {
        selectedRune = rune;
        selectedDistance = distance;
      }
    }
    if (!selectedRune) {
      setPracticeFeedback("Move close to a rune stone in the upper hall, then press E.", "retry");
      return;
    }

    const expectedId = KEEP_RUNE_SEQUENCE[keepRuneProgress];
    if (selectedRune.id !== expectedId) {
      keepRuneProgress = 0;
      setPracticeFeedback("The chain breaks at that symbol and resets. Review the clue's relationships, then try again.", "retry");
      return;
    }

    keepRuneProgress += 1;
    if (keepRuneProgress === KEEP_RUNE_SEQUENCE.length) {
      completeKeepTrial("keep-runes");
      return;
    }

    setPracticeFeedback(`The seal accepts that mark. ${keepRuneProgress} of ${KEEP_RUNE_SEQUENCE.length} aligned; keep reasoning from the clue.`, "success");
  }

  function attemptKeepTrial() {
    if (activeMode !== "keep-trials" || trialManager.gameState !== "playing") return;

    const nearbyTrials = KEEP_TRIALS
      .map((trial) => ({ trial, distance: Math.hypot(player.x - trial.x, player.y - trial.y) }))
      .sort((first, second) => first.distance - second.distance);
    const nearestTrial = nearbyTrials.find((entry) => entry.distance <= entry.trial.reach);
    if (!nearestTrial) {
      setPracticeFeedback("Travel to one of the marked chambers to attempt its trial.", "retry");
      return;
    }

    if (keepCompletedTrials.has(nearestTrial.trial.id)) {
      setPracticeFeedback(`${nearestTrial.trial.label} is complete. Find another chamber.`, "success");
      return;
    }

    prepareKeepTrial(nearestTrial.trial.id);
    if (nearestTrial.trial.id === "keep-target") {
      completeKeepTrial("keep-target");
    } else if (nearestTrial.trial.id === "keep-warden") {
      completeKeepTrial("keep-warden");
    } else {
      attemptKeepRuneSequence();
    }
  }

  function getKeepBlockers() {
    return KEEP_BLOCKER_PATHS.map((path) => {
      const distance = path.to - path.from;
      const travel = ((elapsed + path.phase) * path.speed) % (distance * 2);
      const position = travel <= distance ? path.from + travel : path.to - (travel - distance);
      return {
        ...path,
        x: path.axis === "x" ? position : path.fixed,
        y: path.axis === "y" ? position : path.fixed
      };
    });
  }

  function distanceToKeepBlocker(x, y, blocker) {
    const closestX = Math.max(blocker.x - blocker.width / 2, Math.min(x, blocker.x + blocker.width / 2));
    const closestY = Math.max(blocker.y - blocker.height / 2, Math.min(y, blocker.y + blocker.height / 2));
    return Math.hypot(x - closestX, y - closestY);
  }

  function isBlockedByKeepBlocker(x, y) {
    if (activeLevel !== 2 || activeMode !== "keep-trials" || player.jumpTimer > 0) return false;
    return getKeepBlockers().some((blocker) => {
      const nextDistance = distanceToKeepBlocker(x, y, blocker);
      return nextDistance < player.radius
        && nextDistance < distanceToKeepBlocker(player.x, player.y, blocker);
    });
  }

  function hopOverKeepBlockers() {
    if (activeMode !== "keep-trials" || trialManager.gameState !== "playing" || player.jumpTimer > 0) return;
    player.jumpTimer = KEEP_HOP_DURATION;
  }

  function spawnRound() {
    round += 1;
    const count = round + 2;
    enemies = [];
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      const distance = 205 + (i % 2) * 35;
      enemies.push({
        x: Math.max(ARENA_BOUNDS.left, Math.min(ARENA_BOUNDS.right, WIDTH / 2 + Math.cos(angle) * distance)),
        y: Math.max(ARENA_BOUNDS.top, Math.min(ARENA_BOUNDS.bottom, HEIGHT / 2 + 40 + Math.sin(angle) * distance)),
        radius: 15,
        health: round === 3 ? 3 : 2,
        speed: 44 + round * 8 + (i % 2) * 7,
        attackCooldown: Math.random() * 1.2,
        flash: 0,
        type: i % 3
      });
    }
    objective.textContent = round === totalRounds ? "Last round. Hold nothing back." : "Defeat the keep's guardians";
  }

  function startGame() {
    if (!gateUnlocked) {
      showLevelSelect();
      return;
    }
    trialManager.abandonCurrentTrial();
    keepCompletedTrials.clear();
    keepRuneProgress = 0;
    keepClueElement.open = false;
    currentScreen = "level2-trials";
    activeLevel = 2;
    chapterElement.textContent = "LEVEL 2 · KEEP TRIAL CHAMBERS";
    trialManager.startTrial("puzzle", KEEP_TRIALS[0].id);
    activeMode = "keep-trials";
    player.x = WIDTH / 2;
    player.y = HEIGHT - 100;
    player.health = 5;
    player.facingX = 1;
    player.facingY = 0;
    player.turnPulse = 0;
    player.jumpTimer = 0;
    score = 0;
    round = 0;
    elapsed = 0;
    runElapsed = 0;
    keepTimeRemaining = KEEP_TRIAL_TIME_LIMIT;
    attackCooldown = 0;
    transitionTimer = 0;
    enemies = [];
    particles = [];
    practiceFeedback.hidden = true;
    keys.clear();
    objective.textContent = "Final gate needs the opponent and advanced puzzle. Target practice is optional.";
    updateTrialProgress();
    updateHud();
    hideOverlay();
    lastTime = performance.now();
  }

  function restartLevelOne() {
    trialManager.reset();
    activeMode = "combat";
    currentScreen = "level1-menu";
    activeLevel = 1;
    runeProgress = 0;
    enemies = [];
    particles = [];
    player.x = WIDTH / 2;
    player.y = HEIGHT / 2;
    player.health = 5;
    player.facingX = 1;
    player.facingY = 0;
    player.turnPulse = 0;
    player.jumpTimer = 0;
    player.attack = 0;
    player.invulnerable = 0;
    round = 0;
    score = 0;
    elapsed = 0;
    runElapsed = 0;
    attackCooldown = 0;
    transitionTimer = 0;
    keys.clear();
    objective.textContent = "Level 1 · Calm training courtyard";
    practiceFeedback.hidden = true;
    updateTrialProgress();
    updateHud();
    showLevelOneMenu();
    lastTime = performance.now();
  }

  function restartLevelTwo() {
    trialManager.abandonCurrentTrial();
    activeLevel = 2;
    startGame();
  }

  function restartCurrentLevel() {
    if (activeLevel === 2) restartLevelTwo();
    else restartLevelOne();
  }

  function returnToTitle() {
    trialManager.abandonCurrentTrial();
    activeMode = "combat";
    activeLevel = 1;
    enemies = [];
    particles = [];
    player.x = WIDTH / 2;
    player.y = HEIGHT / 2;
    player.health = 5;
    player.facingX = 1;
    player.facingY = 0;
    player.turnPulse = 0;
    player.jumpTimer = 0;
    player.attack = 0;
    player.invulnerable = 0;
    round = 0;
    score = 0;
    elapsed = 0;
    runElapsed = 0;
    attackCooldown = 0;
    transitionTimer = 0;
    runeProgress = 0;
    keys.clear();
    objective.textContent = "Level 1 · Calm training courtyard";
    practiceFeedback.hidden = true;
    updateTrialProgress();
    updateHud();
    showTitleScreen();
    lastTime = performance.now();
  }

  function handlePrimaryAction() {
    if (currentScreen === "title") showLevelSelect();
    else if (currentScreen === "level1-victory") startGame();
    else if (currentScreen === "level2-victory") showLevelSelect();
    else if (currentScreen === "level2-defeat") restartLevelTwo();
  }

  function addParticles(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 125;
      particles.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: .25 + Math.random() * .35, maxLife: .6, color,
        size: 2 + Math.random() * 3
      });
    }
  }

  function attack() {
    if (activeMode !== "combat" || trialManager.gameState !== "playing" || attackCooldown > 0) return;
    attackCooldown = .42;
    player.attack = .22;
    const reach = 58;
    for (const enemy of enemies) {
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const distance = Math.hypot(dx, dy);
      if (distance <= reach + enemy.radius && (dx * player.facingX + dy * player.facingY) / Math.max(distance, 1) > .12) {
        enemy.health -= 1;
        enemy.flash = .14;
        enemy.x += player.facingX * 13;
        enemy.y += player.facingY * 13;
        addParticles(enemy.x, enemy.y, "#dbbd78", 6);
        if (enemy.health <= 0) {
          score += 100;
          addParticles(enemy.x, enemy.y, "#b94e3e", 15);
        }
      }
    }
    enemies = enemies.filter((enemy) => enemy.health > 0);
    updateHud();
  }

  function damagePlayer(enemy) {
    if (player.invulnerable > 0) return;
    player.health -= 1;
    player.invulnerable = 1.05;
    addParticles(player.x, player.y, "#cf6250", 10);
    updateHud();
    if (player.health <= 0) {
      if (!trialManager.failCurrentTrial()) throw new Error("Unable to fail the current combat trial.");
      objective.textContent = "The keep claims another challenger";
      showLevelTwoDefeat();
      updateHud();
      return;
    }
    const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y) || 1;
    player.x = Math.max(ARENA_BOUNDS.left, Math.min(ARENA_BOUNDS.right, player.x + ((player.x - enemy.x) / distance) * 22));
    player.y = Math.max(ARENA_BOUNDS.top, Math.min(ARENA_BOUNDS.bottom, player.y + ((player.y - enemy.y) / distance) * 22));
  }

  function update(delta) {
    elapsed += delta;
    if (
      activeLevel === 2
      && currentScreen === "level2-trials"
      && trialManager.gameState === "playing"
    ) {
      keepTimeRemaining = Math.max(0, keepTimeRemaining - delta);
      if (keepTimeRemaining === 0) {
        if (!trialManager.failCurrentTrial()) {
          throw new Error("Unable to fail the current Level 2 trial after time expired.");
        }
        keys.clear();
        objective.textContent = "Time expired before the required trials were complete.";
        showLevelTwoDefeat("timeout");
        updateHud();
      }
    }
    if (trialManager.gameState === "playing") {
      runElapsed += delta;
    }
    updateTimerHud();
    attackCooldown = Math.max(0, attackCooldown - delta);
    player.attack = Math.max(0, player.attack - delta);
    player.invulnerable = Math.max(0, player.invulnerable - delta);
    player.turnPulse = Math.max(0, player.turnPulse - delta);
    player.jumpTimer = Math.max(0, player.jumpTimer - delta);

    if (trialManager.gameState === "playing") {
      let moveX = 0;
      let moveY = 0;
      if (keys.has("ArrowLeft") || keys.has("a")) moveX -= 1;
      if (keys.has("ArrowRight") || keys.has("d")) moveX += 1;
      if (keys.has("ArrowUp") || keys.has("w")) moveY -= 1;
      if (keys.has("ArrowDown") || keys.has("s")) moveY += 1;
      const length = Math.hypot(moveX, moveY);
      if (length > 0) {
        moveX /= length;
        moveY /= length;
        if (moveX * player.facingX + moveY * player.facingY < .99) player.turnPulse = .18;
        player.facingX = moveX;
        player.facingY = moveY;
        const nextX = Math.max(ARENA_BOUNDS.left, Math.min(ARENA_BOUNDS.right, player.x + moveX * player.speed * delta));
        const nextY = Math.max(ARENA_BOUNDS.top, Math.min(ARENA_BOUNDS.bottom, player.y + moveY * player.speed * delta));
        const collidesAtX = enemies.some((enemy) => Math.hypot(nextX - enemy.x, player.y - enemy.y) < player.radius + enemy.radius)
          || isBlockedByKeepBlocker(nextX, player.y);
        if (!collidesAtX) player.x = nextX;
        const collidesAtY = enemies.some((enemy) => Math.hypot(player.x - enemy.x, nextY - enemy.y) < player.radius + enemy.radius)
          || isBlockedByKeepBlocker(player.x, nextY);
        if (!collidesAtY) player.y = nextY;
      }

      if (activeMode === "combat") {
        for (const enemy of enemies) {
          enemy.flash = Math.max(0, enemy.flash - delta);
          enemy.attackCooldown -= delta;
          const dx = player.x - enemy.x;
          const dy = player.y - enemy.y;
          const distance = Math.hypot(dx, dy) || 1;
          if (distance > player.radius + enemy.radius + 5) {
            enemy.x += (dx / distance) * enemy.speed * delta;
            enemy.y += (dy / distance) * enemy.speed * delta;
            enemy.x = Math.max(ARENA_BOUNDS.left, Math.min(ARENA_BOUNDS.right, enemy.x));
            enemy.y = Math.max(ARENA_BOUNDS.top, Math.min(ARENA_BOUNDS.bottom, enemy.y));
          } else if (enemy.attackCooldown <= 0) {
            enemy.attackCooldown = 1.1 + Math.random() * .35;
            damagePlayer(enemy);
          }
        }

        if (enemies.length === 0) {
          if (round >= totalRounds) {
            if (!trialManager.completeCombatTrial("keep-guardians")) {
              throw new Error("Unable to complete the current combat trial.");
            }
            score += player.health * 50;
            objective.textContent = "The old throne is yours";
            showLevelTwoVictory();
          } else if (transitionTimer <= 0) {
            transitionTimer = 1.25;
            objective.textContent = "The next wave gathers...";
          }
          updateHud();
        }

        if (transitionTimer > 0) {
          transitionTimer -= delta;
          if (transitionTimer <= 0 && trialManager.gameState === "playing") {
            spawnRound();
            updateHud();
          }
        }
      }
    }

    particles = particles.filter((particle) => particle.life > 0);
    for (const particle of particles) {
      particle.life -= delta;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vx *= .96;
      particle.vy *= .96;
    }
  }

  function drawKeepFloor() {
    ctx.fillStyle = "#17191e";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#36383c";
    ctx.fillRect(0, 20, WIDTH, 121);
    ctx.fillStyle = "#555650";
    ctx.fillRect(0, 20, WIDTH, 9);
    for (let row = 0; row < 4; row += 1) {
      const y = 34 + row * 26;
      ctx.fillStyle = row % 2 === 0 ? "#414348" : "#48494a";
      ctx.fillRect(0, y, WIDTH, 24);
      ctx.strokeStyle = "rgba(220, 211, 185, .14)";
      ctx.beginPath();
      ctx.moveTo(0, y + 23.5);
      ctx.lineTo(WIDTH, y + 23.5);
      ctx.stroke();
      for (let x = (row % 2) * 44; x < WIDTH; x += 88) {
        ctx.strokeStyle = "rgba(17, 20, 23, .34)";
        ctx.beginPath();
        ctx.moveTo(x, y + 3);
        ctx.lineTo(x, y + 21);
        ctx.stroke();
      }
    }

    ctx.fillStyle = "#55544b";
    ctx.fillRect(55, 116, WIDTH - 110, 370);
    const floor = ctx.createLinearGradient(0, 116, 0, 486);
    floor.addColorStop(0, "#625e52");
    floor.addColorStop(1, "#373b3d");
    ctx.fillStyle = floor;
    ctx.fillRect(64, 125, WIDTH - 128, 352);
    for (let row = 0, y = 128; y < 476; row += 1, y += 43) {
      const offset = row % 2 === 0 ? 0 : 32;
      for (let x = 68 - offset; x < WIDTH - 58; x += 64) {
        ctx.fillStyle = row % 2 === 0 ? "rgba(221, 209, 176, .045)" : "rgba(19, 23, 27, .12)";
        ctx.fillRect(x + 2, y + 2, 60, 39);
        ctx.strokeStyle = "rgba(228, 216, 188, .13)";
        ctx.strokeRect(x + 2.5, y + 2.5, 59, 38);
      }
    }

    for (const x of [176, 480, 784]) {
      ctx.fillStyle = "#24272b";
      ctx.beginPath();
      ctx.moveTo(x - 54, 134);
      ctx.lineTo(x - 54, 83);
      ctx.quadraticCurveTo(x - 54, 40, x, 40);
      ctx.quadraticCurveTo(x + 54, 40, x + 54, 83);
      ctx.lineTo(x + 54, 134);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#777365";
      ctx.lineWidth = 5;
      ctx.stroke();
      if (x === WIDTH / 2) {
        if (isKeepGateUnlocked()) {
          const passage = ctx.createLinearGradient(0, 70, 0, 136);
          passage.addColorStop(0, "#13191a");
          passage.addColorStop(1, "#716044");
          ctx.fillStyle = passage;
          ctx.fillRect(x - 31, 77, 62, 55);
          ctx.fillStyle = "#554b3c";
          ctx.fillRect(x - 31, 77, 10, 55);
          ctx.fillRect(x + 21, 77, 10, 55);
          ctx.fillStyle = "rgba(232, 197, 130, .25)";
          ctx.fillRect(x - 4, 83, 8, 49);
        } else {
          ctx.fillStyle = "#554334";
          ctx.fillRect(x - 31, 77, 62, 55);
          for (let barX = x - 24; barX <= x + 20; barX += 15) {
            ctx.fillStyle = "#8a704e";
            ctx.fillRect(barX, 78, 7, 53);
            ctx.fillStyle = "rgba(20, 22, 20, .5)";
            ctx.fillRect(barX + 5, 78, 2, 53);
          }
          ctx.fillStyle = "#d7b86f";
          ctx.fillRect(x - 3, 97, 6, 15);
          ctx.beginPath();
          ctx.arc(x, 95, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = "rgba(190, 160, 99, .17)";
        ctx.fillRect(x - 31, 77, 62, 55);
        ctx.fillStyle = "rgba(232, 197, 130, .22)";
        ctx.fillRect(x - 2, 85, 4, 47);
      }
    }

    ctx.fillStyle = "#34373a";
    ctx.fillRect(0, 119, 66, HEIGHT - 119);
    ctx.fillRect(WIDTH - 66, 119, 66, HEIGHT - 119);
    for (const x of [24, WIDTH - 24]) {
      ctx.fillStyle = "#67665c";
      ctx.fillRect(x - 18, 137, 36, 18);
      ctx.fillRect(x - 14, 155, 28, 300);
      ctx.fillRect(x - 21, 455, 42, 18);
      ctx.fillStyle = "rgba(222, 211, 182, .15)";
      ctx.fillRect(x - 10, 165, 5, 280);
    }

    ctx.fillStyle = "#45484a";
    ctx.fillRect(0, 486, WIDTH, 54);
    ctx.fillStyle = "#727066";
    ctx.fillRect(0, 486, WIDTH, 8);
    for (let x = 0; x < WIDTH; x += 58) {
      ctx.fillStyle = "#55585a";
      ctx.fillRect(x + 2, 497, 54, 39);
      ctx.strokeStyle = "rgba(222, 213, 187, .14)";
      ctx.strokeRect(x + 2.5, 497.5, 53, 38);
    }

    ctx.save();
    ctx.strokeStyle = "rgba(207, 179, 119, .27)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 10]);
    ctx.beginPath();
    ctx.moveTo(KEEP_TARGET.x, KEEP_TARGET.y);
    ctx.lineTo(KEEP_TRIALS[2].x, KEEP_TRIALS[2].y);
    ctx.lineTo(KEEP_WARDEN.x, KEEP_WARDEN.y);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = "rgba(218, 198, 153, .3)";
    ctx.lineWidth = 2;
    ctx.strokeRect(73, 134, WIDTH - 146, 348);
    const glow = ctx.createRadialGradient(WIDTH / 2, 304, 25, WIDTH / 2, 304, 370);
    glow.addColorStop(0, "rgba(197, 173, 123, .07)");
    glow.addColorStop(1, "rgba(197, 173, 123, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(55, 116, WIDTH - 110, 370);
  }

  function drawFloor() {
    if (activeLevel === 2) {
      drawKeepFloor();
      return;
    }
    ctx.fillStyle = "#171c20";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const floor = ctx.createLinearGradient(0, 120, 0, HEIGHT);
    floor.addColorStop(0, "#55564a");
    floor.addColorStop(1, "#343b35");
    ctx.fillStyle = floor;
    ctx.fillRect(55, 116, WIDTH - 110, 374);

    for (let row = 0, y = 122; y < 486; row += 1, y += 42) {
      const offset = row % 2 === 0 ? 0 : 27;
      for (let x = 58 - offset; x < WIDTH - 55; x += 54) {
        ctx.fillStyle = (Math.floor((x + offset) / 54 + row) % 2 === 0) ? "rgba(211, 202, 169, .045)" : "rgba(21, 29, 28, .09)";
        ctx.fillRect(x + 2, y + 2, 50, 38);
        ctx.strokeStyle = "rgba(223, 211, 177, .16)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 2.5, y + 2.5, 49, 37);
        ctx.strokeStyle = "rgba(21, 26, 25, .18)";
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 34);
        ctx.lineTo(x + 46, y + 34);
        ctx.stroke();
      }
    }

    ctx.fillStyle = "rgba(181, 160, 112, .09)";
    ctx.beginPath();
    ctx.moveTo(456, 132);
    ctx.lineTo(504, 132);
    ctx.lineTo(590, 486);
    ctx.lineTo(370, 486);
    ctx.closePath();
    ctx.fill();
    for (let y = 160; y < 480; y += 48) {
      const halfWidth = 25 + ((y - 132) / 354) * 85;
      ctx.strokeStyle = "rgba(224, 197, 139, .11)";
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2 - halfWidth, y);
      ctx.lineTo(WIDTH / 2 + halfWidth, y);
      ctx.stroke();
    }

    function drawPlatform(x, y) {
      ctx.fillStyle = "rgba(13, 18, 18, .35)";
      ctx.fillRect(x - 3, y + 24, 112, 15);
      ctx.fillStyle = "#343c3b";
      ctx.fillRect(x, y + 9, 106, 23);
      ctx.fillStyle = "#737568";
      ctx.fillRect(x + 3, y, 100, 13);
      ctx.fillStyle = "#878574";
      ctx.fillRect(x + 8, y + 3, 90, 7);
      ctx.strokeStyle = "rgba(223, 196, 139, .38)";
      ctx.strokeRect(x + 3.5, y + 1.5, 99, 11);
      ctx.fillStyle = "rgba(26, 31, 29, .5)";
      ctx.fillRect(x + 49, y + 4, 8, 4);
    }
    drawPlatform(128, 178);
    drawPlatform(WIDTH - 234, 178);

    ctx.fillStyle = "#3e4747";
    ctx.fillRect(0, 20, WIDTH, 118);
    ctx.fillStyle = "#59605a";
    ctx.fillRect(0, 20, WIDTH, 10);
    for (let row = 0; row < 4; row += 1) {
      const y = 35 + row * 25;
      ctx.fillStyle = row % 2 === 0 ? "#424b49" : "#48514d";
      ctx.fillRect(0, y, WIDTH, 23);
      ctx.strokeStyle = "rgba(202, 199, 174, .17)";
      ctx.beginPath();
      ctx.moveTo(0, y + 22.5);
      ctx.lineTo(WIDTH, y + 22.5);
      ctx.stroke();
      for (let x = (row % 2) * 38; x < WIDTH; x += 76) {
        ctx.strokeStyle = "rgba(20, 27, 28, .28)";
        ctx.beginPath();
        ctx.moveTo(x, y + 3);
        ctx.lineTo(x, y + 20);
        ctx.stroke();
      }
    }

    for (let x = 0; x < WIDTH; x += 54) {
      ctx.fillStyle = x % 108 === 0 ? "#737568" : "#686d62";
      ctx.fillRect(x + 2, 12, 42, 18);
      ctx.fillStyle = "rgba(225, 217, 187, .18)";
      ctx.fillRect(x + 5, 14, 36, 2);
    }

    function drawTower(x) {
      ctx.fillStyle = "#323a3a";
      ctx.fillRect(x - 37, 43, 74, 103);
      ctx.fillStyle = "#555d56";
      ctx.fillRect(x - 43, 39, 86, 19);
      ctx.fillStyle = "#727568";
      for (let i = 0; i < 4; i += 1) ctx.fillRect(x - 42 + i * 24, 28, 15, 19);
      ctx.fillStyle = "#292f30";
      ctx.fillRect(x - 10, 83, 20, 40);
      ctx.fillStyle = "#c09a5f";
      ctx.fillRect(x - 2, 99, 3, 3);
      ctx.strokeStyle = "rgba(222, 208, 171, .23)";
      ctx.strokeRect(x - 34.5, 46.5, 69, 96);
    }
    drawTower(58);
    drawTower(WIDTH - 58);

    ctx.fillStyle = "#2b3232";
    ctx.beginPath();
    ctx.moveTo(394, 137);
    ctx.lineTo(394, 84);
    ctx.quadraticCurveTo(394, 39, 480, 39);
    ctx.quadraticCurveTo(566, 39, 566, 84);
    ctx.lineTo(566, 137);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#83806c";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = "#171f20";
    ctx.beginPath();
    ctx.moveTo(409, 135);
    ctx.lineTo(409, 86);
    ctx.quadraticCurveTo(409, 55, 480, 55);
    ctx.quadraticCurveTo(551, 55, 551, 86);
    ctx.lineTo(551, 135);
    ctx.closePath();
    ctx.fill();
    if (gateUnlocked) {
      const passage = ctx.createLinearGradient(0, 70, 0, 136);
      passage.addColorStop(0, "#111a1b");
      passage.addColorStop(1, "#423f32");
      ctx.fillStyle = passage;
      ctx.fillRect(413, 77, 134, 58);
      ctx.fillStyle = "rgba(202, 180, 129, .2)";
      ctx.fillRect(460, 86, 40, 49);
    } else {
      ctx.fillStyle = "#554334";
      ctx.fillRect(419, 101, 122, 34);
      for (let x = 430; x <= 530; x += 20) {
        ctx.fillStyle = "#765d42";
        ctx.fillRect(x, 102, 10, 32);
        ctx.fillStyle = "rgba(20, 22, 20, .45)";
        ctx.fillRect(x + 8, 102, 2, 31);
      }
      ctx.fillStyle = "#c2a66a";
      ctx.fillRect(477, 111, 6, 15);
      ctx.beginPath();
      ctx.arc(480, 108, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const x of [364, 596]) {
      ctx.fillStyle = "#c88a46";
      ctx.fillRect(x - 2, 92, 4, 25);
      ctx.beginPath();
      ctx.arc(x, 88 + Math.sin(elapsed * 5 + x) * 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(230, 158, 71, .16)";
      ctx.beginPath();
      ctx.arc(x, 90, 17, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const side of [0, WIDTH - 70]) {
      ctx.fillStyle = "#353d3c";
      ctx.fillRect(side, 119, 70, HEIGHT - 119);
      ctx.fillStyle = "#515952";
      ctx.fillRect(side, 119, 9, HEIGHT - 119);
      for (let y = 126; y < HEIGHT; y += 38) {
        ctx.fillStyle = y % 76 === 0 ? "#414947" : "#47504c";
        ctx.fillRect(side + 9, y, 61, 35);
        ctx.strokeStyle = "rgba(204, 197, 168, .14)";
        ctx.strokeRect(side + 9.5, y + .5, 60, 34);
      }
    }

    ctx.fillStyle = "#414947";
    ctx.fillRect(0, 486, WIDTH, 54);
    ctx.fillStyle = "#687067";
    ctx.fillRect(0, 486, WIDTH, 8);
    for (let x = 0; x < WIDTH; x += 58) {
      ctx.fillStyle = "#515a54";
      ctx.fillRect(x + 2, 497, 54, 39);
      ctx.strokeStyle = "rgba(213, 205, 174, .16)";
      ctx.strokeRect(x + 2.5, 497.5, 53, 38);
    }

    ctx.strokeStyle = "rgba(215, 194, 147, .3)";
    ctx.lineWidth = 2;
    ctx.strokeRect(73, 134, WIDTH - 146, 348);
    const centerGlow = ctx.createRadialGradient(WIDTH / 2, 300, 25, WIDTH / 2, 300, 340);
    centerGlow.addColorStop(0, "rgba(222, 191, 121, .07)");
    centerGlow.addColorStop(1, "rgba(222, 191, 121, 0)");
    ctx.fillStyle = centerGlow;
    ctx.fillRect(55, 116, WIDTH - 110, 374);
  }

  function drawKeepBlockers() {
    ctx.save();
    ctx.font = "bold 8px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    for (const blocker of getKeepBlockers()) {
      const left = blocker.x - blocker.width / 2;
      const top = blocker.y - blocker.height / 2;
      ctx.shadowColor = "rgba(244, 177, 81, .75)";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "#68472e";
      ctx.strokeStyle = "#f0c36e";
      ctx.lineWidth = 2;
      ctx.fillRect(left, top, blocker.width, blocker.height);
      ctx.strokeRect(left + 1, top + 1, blocker.width - 2, blocker.height - 2);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffdc8e";
      if (blocker.axis === "x") {
        ctx.fillRect(left + 8, blocker.y - 1, blocker.width - 16, 2);
        ctx.fillText("WARD", blocker.x, blocker.y - 5);
        for (const direction of [-1, 1]) {
          const arrowX = blocker.x + direction * (blocker.width / 2 - 7);
          ctx.beginPath();
          ctx.moveTo(arrowX + direction * 3, blocker.y);
          ctx.lineTo(arrowX - direction * 2, blocker.y - 4);
          ctx.lineTo(arrowX - direction * 2, blocker.y + 4);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        ctx.fillRect(blocker.x - 1, top + 8, 2, blocker.height - 16);
        ctx.fillText("WARD", blocker.x + 28, blocker.y + 3);
        for (const direction of [-1, 1]) {
          const arrowY = blocker.y + direction * (blocker.height / 2 - 7);
          ctx.beginPath();
          ctx.moveTo(blocker.x, arrowY + direction * 3);
          ctx.lineTo(blocker.x - 4, arrowY - direction * 2);
          ctx.lineTo(blocker.x + 4, arrowY - direction * 2);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  function drawKeepTrialStations() {
    const stations = [
      { trial: KEEP_TRIALS[0], number: "01", label: "WEST ARMORY", labelY: KEEP_TARGET.y - 60 },
      { trial: KEEP_TRIALS[1], number: "02", label: "WARDEN HALL", labelY: KEEP_WARDEN.y - 72 },
      { trial: KEEP_TRIALS[2], number: "03", label: "RUNE GALLERY", labelY: KEEP_RUNES[1].y - 51 }
    ];
    ctx.save();
    ctx.textAlign = "center";
    for (const station of stations) {
      const complete = keepCompletedTrials.has(station.trial.id);
      ctx.strokeStyle = complete ? "rgba(166, 210, 168, .78)" : "rgba(209, 176, 111, .48)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(station.trial.x, station.trial.y, 43, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = complete ? "#c7e4cf" : "#e0c78e";
      ctx.font = "bold 9px 'DM Sans', sans-serif";
      ctx.fillText(`${station.number} · ${station.label}${complete ? " ✓" : ""}`, station.trial.x, station.labelY);
    }
    ctx.restore();
  }

  function drawTrainingTarget(target = PRACTICE_TARGET) {
    const { x, y } = target;
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, .3)";
    ctx.beginPath();
    ctx.ellipse(x, y + 30, 32, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#755b3c";
    ctx.fillRect(x - 5, y + 8, 10, 30);
    ctx.fillStyle = "#b18b56";
    ctx.fillRect(x - 3, y + 12, 2, 23);
    ctx.fillStyle = "#3f4c43";
    ctx.fillRect(x - 24, y + 34, 48, 6);

    ctx.fillStyle = "#785b3c";
    ctx.strokeStyle = "#d0ae70";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, target.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#d8c99e";
    ctx.beginPath();
    ctx.arc(x, y, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#778675";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#e2bd70";
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e5dcc1";
    ctx.font = "10px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PRACTICE TARGET", x, y - 39);
    ctx.restore();
  }

  function drawWardenOpponent(position = WARDEN_POSITION) {
    const { x, y } = position;
    ctx.save();

    ctx.fillStyle = "rgba(0, 0, 0, .3)";
    ctx.beginPath();
    ctx.ellipse(x, y + 30, 25, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#38565a";
    ctx.strokeStyle = "#b7c49a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 8);
    ctx.lineTo(x - 19, y + 14);
    ctx.lineTo(x - 10, y + 10);
    ctx.lineTo(x, y + 17);
    ctx.lineTo(x + 10, y + 10);
    ctx.lineTo(x + 19, y + 14);
    ctx.lineTo(x + 13, y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#d7d1b5";
    ctx.beginPath();
    ctx.arc(x, y - 10, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#506866";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#6f9b87";
    ctx.beginPath();
    ctx.arc(x - 4, y - 10, 2, 0, Math.PI * 2);
    ctx.arc(x + 4, y - 10, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d7b86f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 20);
    ctx.lineTo(x, y - 27);
    ctx.lineTo(x + 6, y - 20);
    ctx.stroke();

    ctx.fillStyle = "#e5dcc1";
    ctx.font = "10px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("FRIENDLY WARDEN", x, y - 38);
    ctx.restore();
  }

  function drawRunePuzzle(runes = RUNES, progress = runeProgress, sequence = RUNE_SEQUENCE) {
    ctx.save();
    ctx.strokeStyle = "rgba(191, 172, 127, .5)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(runes[0].x, runes[0].y + 46);
    ctx.lineTo(runes[runes.length - 1].x, runes[runes.length - 1].y + 46);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const rune of runes) {
      const activated = sequence.slice(0, progress).includes(rune.id);
      ctx.fillStyle = "rgba(0, 0, 0, .28)";
      ctx.fillRect(rune.x - 48, rune.y - 39, 96, 102);
      ctx.fillStyle = activated ? "#3e574b" : "#313a37";
      ctx.strokeStyle = activated ? "#a8c39b" : "#c2a66b";
      ctx.lineWidth = 2;
      ctx.fillRect(rune.x - 46, rune.y - 43, 92, 94);
      ctx.strokeRect(rune.x - 45, rune.y - 42, 90, 92);

      ctx.save();
      ctx.translate(rune.x, rune.y - 10);
      ctx.strokeStyle = activated ? "#e8d99e" : "#d6bc7e";
      ctx.fillStyle = activated ? "#e8d99e" : "#c5a86a";
      ctx.lineWidth = 4;
      if (rune.id === "moon") {
        ctx.beginPath();
        ctx.arc(0, 0, 17, -1.3, 1.3);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(7, 0, 14, -1.2, 1.2);
        ctx.stroke();
      } else if (rune.id === "star") {
        ctx.beginPath();
        for (let point = 0; point < 10; point += 1) {
          const angle = -Math.PI / 2 + point * Math.PI / 5;
          const radius = point % 2 === 0 ? 18 : 8;
          const px = Math.cos(angle) * radius;
          const py = Math.sin(angle) * radius;
          if (point === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      } else if (rune.id === "crown") {
        ctx.beginPath();
        ctx.moveTo(-20, 13);
        ctx.lineTo(-16, -10);
        ctx.lineTo(-5, 0);
        ctx.lineTo(0, -17);
        ctx.lineTo(6, 0);
        ctx.lineTo(17, -10);
        ctx.lineTo(21, 13);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-20, 14, 41, 4);
      } else if (rune.id === "flame") {
        ctx.beginPath();
        ctx.moveTo(0, 20);
        ctx.bezierCurveTo(-21, 9, -17, -7, -5, -19);
        ctx.bezierCurveTo(-5, -7, 2, -5, 3, -17);
        ctx.bezierCurveTo(22, -2, 20, 13, 0, 20);
        ctx.closePath();
        ctx.fill();
      } else if (rune.id === "shield") {
        ctx.beginPath();
        ctx.moveTo(-18, -17);
        ctx.lineTo(18, -17);
        ctx.lineTo(15, 6);
        ctx.quadraticCurveTo(10, 17, 0, 22);
        ctx.quadraticCurveTo(-10, 17, -15, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "#e5dcc1";
      ctx.font = "10px 'DM Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(rune.label, rune.x, rune.y + 38);
      if (activated) {
        ctx.fillStyle = "#b8d6ae";
        ctx.font = "bold 10px 'DM Sans', sans-serif";
        ctx.fillText("✓", rune.x, rune.y + 53);
      }
    }
    ctx.restore();
  }

  function drawKnight(x, y, facingX, facingY, enemy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(0, 0, 0, .38)";
    ctx.beginPath();
    ctx.ellipse(0, 10, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = enemy.flash > 0 ? "#f1d998" : "#853f37";
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#602f2c";
    ctx.beginPath();
    ctx.ellipse(0, 4, 10, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(Math.atan2(facingY, facingX));
    ctx.fillStyle = "#a75a49";
    ctx.beginPath();
    ctx.arc(2, -5, 8, Math.PI, Math.PI * 2);
    ctx.lineTo(10, 0);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#512b2a";
    ctx.fillRect(3, -6, 7, 4);
    ctx.fillStyle = "#e5b867";
    ctx.fillRect(6, -5, 2, 2);
    ctx.restore();

    const maxHealth = round === 3 ? 3 : 2;
    ctx.fillStyle = "rgba(20, 18, 15, .8)";
    ctx.fillRect(-13, -25, 26, 4);
    ctx.fillStyle = "#c09a5f";
    ctx.fillRect(-12, -24, 24 * enemy.health / maxHealth, 2);
    ctx.restore();
  }

  function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);
    const hopProgress = 1 - player.jumpTimer / KEEP_HOP_DURATION;
    const hopHeight = player.jumpTimer > 0 ? Math.sin(Math.PI * hopProgress) * KEEP_HOP_HEIGHT : 0;

    ctx.fillStyle = "rgba(64, 224, 187, .12)";
    ctx.strokeStyle = "rgba(143, 255, 219, .85)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    if (player.turnPulse > 0) {
      ctx.strokeStyle = `rgba(255, 219, 143, ${player.turnPulse / .18})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    const blink = player.invulnerable > 0 && Math.floor(elapsed * 18) % 2 === 0;
    if (!blink) {
      ctx.fillStyle = "rgba(0, 0, 0, .45)";
      ctx.beginPath();
      ctx.ellipse(0, 10, 19, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(0, -hopHeight);
      ctx.rotate(Math.atan2(player.facingY, player.facingX));
      ctx.scale(1.15, 1.15);

      ctx.fillStyle = "#792f35";
      ctx.strokeStyle = "#e0b96c";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(-14, -7);
      ctx.lineTo(-18, 0);
      ctx.lineTo(-14, 8);
      ctx.lineTo(-6, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e5e9e4";
      ctx.strokeStyle = "#34444d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -10);
      ctx.lineTo(3, -12);
      ctx.lineTo(10, -7);
      ctx.lineTo(11, 6);
      ctx.lineTo(5, 11);
      ctx.lineTo(-7, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#3e7190";
      ctx.beginPath();
      ctx.moveTo(-4, -8);
      ctx.lineTo(4, -8);
      ctx.lineTo(7, 5);
      ctx.lineTo(0, 9);
      ctx.lineTo(-6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e7c472";
      ctx.fillRect(-2, -2, 5, 3);

      ctx.fillStyle = "#cbd4d2";
      ctx.strokeStyle = "#34444d";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(5, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#34444d";
      ctx.fillRect(6, -3, 8, 3);
      ctx.fillStyle = "#f4d37d";
      ctx.fillRect(11, -2, 3, 1);
      ctx.strokeStyle = "#e7c472";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(2, -8);
      ctx.lineTo(6, -12);
      ctx.lineTo(9, -8);
      ctx.stroke();

      ctx.strokeStyle = "#f0e7c9";
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(11, 7);
      ctx.lineTo(25, -8);
      ctx.stroke();
      ctx.strokeStyle = "#bd9658";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(9, 3);
      ctx.lineTo(14, 9);
      ctx.stroke();

      if (player.attack > 0) {
        ctx.strokeStyle = `rgba(238, 218, 156, ${player.attack / .22})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 38, -.9, .9);
        ctx.stroke();
        ctx.fillStyle = "rgba(244, 221, 161, .09)";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 42, -.75, .75);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawFloor();
    if (activeLevel === 2) {
      if (activeMode === "keep-trials") drawKeepBlockers();
      drawKeepTrialStations();
      drawTrainingTarget(KEEP_TARGET);
      drawWardenOpponent(KEEP_WARDEN);
      drawRunePuzzle(KEEP_RUNES, keepCompletedTrials.has("keep-runes") ? KEEP_RUNE_SEQUENCE.length : keepRuneProgress, KEEP_RUNE_SEQUENCE);
      if (activeMode === "combat") {
        for (const enemy of enemies) {
          const dx = player.x - enemy.x;
          const dy = player.y - enemy.y;
          const length = Math.hypot(dx, dy) || 1;
          drawKnight(enemy.x, enemy.y, dx / length, dy / length, enemy);
        }
      }
    } else if (trialManager.gameState === "ready" || activeMode !== "combat") {
      drawTrainingTarget();
      drawWardenOpponent();
      drawRunePuzzle();
    } else {
      for (const enemy of enemies) {
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const length = Math.hypot(dx, dy) || 1;
        drawKnight(enemy.x, enemy.y, dx / length, dy / length, enemy);
      }
    }
    drawPlayer();

    for (const particle of particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
    }
    ctx.globalAlpha = 1;
    const vignette = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 180, WIDTH / 2, HEIGHT / 2, 570);
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(0, 0, 0, .4)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function frame(timestamp) {
    const delta = Math.min((timestamp - lastTime) / 1000 || 0, .033);
    lastTime = timestamp;
    update(delta);
    draw();
    requestAnimationFrame(frame);
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(event.key)) event.preventDefault();
    if (event.code === "KeyR" && !event.repeat && currentScreen !== "title" && currentScreen !== "level-select") {
      event.preventDefault();
      restartCurrentLevel();
      return;
    }
    keys.add(key);
    if (event.code === "KeyE" && !event.repeat) {
      if (activeMode === "keep-trials") attemptKeepTrial();
      else if (activeMode === "warden") attemptWardenTrial();
      else if (activeMode === "sequence") attemptRuneSequence();
      else attemptPractice();
    }
    if (event.code === "Space" && !event.repeat) {
      if (activeMode === "keep-trials") hopOverKeepBlockers();
      else attack();
    }
    if (event.key === "Enter" && trialManager.gameState !== "playing") {
      if (currentScreen === "level1-menu" && overlay.classList.contains("hidden")) showLevelOneMenu();
      else handlePrimaryAction();
    }
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys.delete(key);
  });
  window.addEventListener("blur", () => keys.clear());
  startButton.addEventListener("click", handlePrimaryAction);
  level1Button.addEventListener("click", showLevelOneMenu);
  level2Button.addEventListener("click", startGame);
  practiceButton.addEventListener("click", startPractice);
  opponentButton.addEventListener("click", startWardenTrial);
  sequenceButton.addEventListener("click", startRuneSequence);
  restartButton.addEventListener("click", restartCurrentLevel);
  titleButton.addEventListener("click", returnToTitle);

  updateTrialProgress();
  updateHud();
  showTitleScreen();
  lastTime = performance.now();
  requestAnimationFrame(frame);
})();
