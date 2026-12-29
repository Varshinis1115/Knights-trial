(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const startButton = document.getElementById("start-button");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayCopy = document.getElementById("overlay-copy");
  const overlayEyebrow = document.getElementById("overlay-eyebrow");
  const objective = document.getElementById("objective");
  const roundLabel = document.getElementById("round");
  const guardiansLabel = document.getElementById("guardians");
  const heartsElement = document.getElementById("hearts");
  const scoreElement = document.getElementById("score");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const keys = new Set();
  const totalRounds = 3;
  const player = { x: WIDTH / 2, y: HEIGHT / 2, radius: 15, speed: 225, health: 5, facingX: 1, facingY: 0, attack: 0, invulnerable: 0 };
  let enemies = [];
  let particles = [];
  let round = 0;
  let score = 0;
  let state = "ready";
  let lastTime = 0;
  let elapsed = 0;
  let attackCooldown = 0;
  let transitionTimer = 0;
  let hitFlash = 0;

  function setText(element, text) {
    element.textContent = text;
  }

  function updateHud() {
    roundLabel.textContent = state === "ready" ? "— / 3" : `${Math.min(round, totalRounds)} / ${totalRounds}`;
    guardiansLabel.textContent = state === "ready" ? "—" : String(enemies.length).padStart(2, "0");
    scoreElement.textContent = String(score).padStart(4, "0");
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
    overlayEyebrow.textContent = eyebrow;
    overlayTitle.innerHTML = title;
    overlayCopy.textContent = copy;
    startButton.querySelector("span").textContent = buttonText;
    overlay.classList.remove("hidden");
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function spawnRound() {
    round += 1;
    const count = round + 2;
    enemies = [];
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      const distance = 205 + (i % 2) * 35;
      enemies.push({
        x: WIDTH / 2 + Math.cos(angle) * distance,
        y: HEIGHT / 2 + Math.sin(angle) * distance,
        radius: 15,
        health: round === 3 ? 3 : 2,
        speed: 44 + round * 8 + (i % 2) * 7,
        attackCooldown: Math.random() * 1.2,
        flash: 0,
        type: i % 3
      });
    }
    objective.textContent = round === totalRounds ? "Last round. Hold nothing back." : "Defeat the keep's guardians";
    setText(guardiansLabel, String(enemies.length).padStart(2, "0"));
    setText(roundLabel, `${round} / ${totalRounds}`);
    state = "playing";
  }

  function startGame() {
    player.x = WIDTH / 2;
    player.y = HEIGHT / 2;
    player.health = 5;
    player.facingX = 1;
    player.facingY = 0;
    score = 0;
    round = 0;
    elapsed = 0;
    attackCooldown = 0;
    transitionTimer = 0;
    particles = [];
    spawnRound();
    updateHud();
    hideOverlay();
    lastTime = performance.now();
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
    if (state !== "playing" || attackCooldown > 0) return;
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
    hitFlash = .18;
    addParticles(player.x, player.y, "#cf6250", 10);
    updateHud();
    if (player.health <= 0) {
      state = "lost";
      objective.textContent = "The keep claims another challenger";
      showOverlay("THE TRIAL IS OVER", "The night<br><em>takes you.</em>", "The guardians remain. Regroup, catch your breath, and try the trial again.", "Try again");
      updateHud();
      return;
    }
    const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y) || 1;
    player.x += ((player.x - enemy.x) / distance) * 22;
    player.y += ((player.y - enemy.y) / distance) * 22;
  }

  function update(delta) {
    elapsed += delta;
    attackCooldown = Math.max(0, attackCooldown - delta);
    player.attack = Math.max(0, player.attack - delta);
    player.invulnerable = Math.max(0, player.invulnerable - delta);
    hitFlash = Math.max(0, hitFlash - delta);

    if (state === "playing") {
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
        player.facingX = moveX;
        player.facingY = moveY;
        player.x += moveX * player.speed * delta;
        player.y += moveY * player.speed * delta;
        player.x = Math.max(42, Math.min(WIDTH - 42, player.x));
        player.y = Math.max(42, Math.min(HEIGHT - 42, player.y));
      }

      for (const enemy of enemies) {
        enemy.flash = Math.max(0, enemy.flash - delta);
        enemy.attackCooldown -= delta;
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance > player.radius + enemy.radius + 5) {
          enemy.x += (dx / distance) * enemy.speed * delta;
          enemy.y += (dy / distance) * enemy.speed * delta;
        } else if (enemy.attackCooldown <= 0) {
          enemy.attackCooldown = 1.1 + Math.random() * .35;
          damagePlayer(enemy);
        }
      }
      if (enemies.length === 0) {
        if (round >= totalRounds) {
          state = "won";
          score += player.health * 50;
          objective.textContent = "The old throne is yours";
          showOverlay("TRIAL COMPLETE", "The keep<br><em>is yours.</em>", `The guardians fall silent. You leave the keep with ${score} renown and a name worth remembering.`, "Play again");
        } else if (transitionTimer <= 0) {
          transitionTimer = 1.25;
          objective.textContent = "The next wave gathers...";
        }
        updateHud();
      }
      if (transitionTimer > 0) {
        transitionTimer -= delta;
        if (transitionTimer <= 0 && state === "playing") {
          spawnRound();
          updateHud();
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

  function drawFloor() {
    ctx.fillStyle = "#20261e";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const tile = 48;
    for (let y = 0; y < HEIGHT; y += tile) {
      for (let x = 0; x < WIDTH; x += tile) {
        const shade = ((x / tile + y / tile) % 2 === 0) ? "#22281f" : "#20251e";
        ctx.fillStyle = shade;
        ctx.fillRect(x, y, tile, tile);
        ctx.strokeStyle = "rgba(191, 177, 132, .055)";
        ctx.strokeRect(x + .5, y + .5, tile, tile);
      }
    }
    ctx.strokeStyle = "rgba(193, 166, 105, .19)";
    ctx.lineWidth = 2;
    ctx.strokeRect(27, 27, WIDTH - 54, HEIGHT - 54);
    ctx.strokeStyle = "rgba(193, 166, 105, .09)";
    ctx.lineWidth = 1;
    ctx.strokeRect(35, 35, WIDTH - 70, HEIGHT - 70);

    for (let i = 0; i < 4; i += 1) {
      const x = i % 2 === 0 ? 74 : WIDTH - 74;
      const y = i < 2 ? 74 : HEIGHT - 74;
      ctx.fillStyle = "#343a2c";
      ctx.fillRect(x - 9, y - 9, 18, 18);
      ctx.strokeStyle = "#8f8058";
      ctx.strokeRect(x - 9.5, y - 9.5, 19, 19);
      ctx.fillStyle = "rgba(201, 169, 105, .15)";
      ctx.beginPath();
      ctx.arc(x, y, 3 + Math.sin(elapsed * 2 + i) * .5, 0, Math.PI * 2);
      ctx.fill();
    }

    const centerGlow = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 15, WIDTH / 2, HEIGHT / 2, 280);
    centerGlow.addColorStop(0, "rgba(178, 151, 89, .055)");
    centerGlow.addColorStop(1, "rgba(178, 151, 89, 0)");
    ctx.fillStyle = centerGlow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawKnight(x, y, facingX, facingY, isPlayer, flash, attackTimer) {
    ctx.save();
    ctx.translate(x, y);
    const blink = isPlayer && player.invulnerable > 0 && Math.floor(elapsed * 18) % 2 === 0;
    if (!blink) {
      ctx.fillStyle = "rgba(0, 0, 0, .32)";
      ctx.beginPath();
      ctx.ellipse(0, 10, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = flash > 0 ? "#f1d998" : (isPlayer ? "#b3b7a2" : "#853f37");
      ctx.beginPath();
      ctx.arc(0, 0, isPlayer ? 14 : 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isPlayer ? "#707a69" : "#602f2c";
      ctx.beginPath();
      ctx.ellipse(0, 4, 10, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(Math.atan2(facingY, facingX));
      ctx.fillStyle = isPlayer ? "#d4d0b9" : "#a75a49";
      ctx.beginPath();
      ctx.arc(2, -5, 8, Math.PI, Math.PI * 2);
      ctx.lineTo(10, 0);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isPlayer ? "#6f796d" : "#512b2a";
      ctx.fillRect(3, -6, 7, 4);
      ctx.fillStyle = "#e4c979";
      ctx.fillRect(6, -5, 2, 2);
      ctx.restore();

      if (isPlayer) {
        ctx.strokeStyle = "#e6e0cc";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(facingX * 9, facingY * 9);
        ctx.lineTo(facingX * 17, facingY * 17);
        ctx.stroke();
        if (attackTimer > 0) {
          const angle = Math.atan2(facingY, facingX);
          ctx.strokeStyle = `rgba(238, 218, 156, ${attackTimer / .22})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 38, angle - .9, angle + .9);
          ctx.stroke();
          ctx.fillStyle = "rgba(244, 221, 161, .09)";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 42, angle - .75, angle + .75);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        ctx.fillStyle = "#e5b867";
        ctx.fillRect(-4, -7, 2, 2);
        ctx.fillRect(3, -7, 2, 2);
        ctx.fillStyle = "rgba(20, 18, 15, .72)";
        ctx.fillRect(-13, -25, 26, 3);
        ctx.fillStyle = "#b7654f";
        ctx.fillRect(-12, -24, 24 * (flash > 0 ? 1 : 1), 1);
        ctx.fillStyle = "#c09a5f";
        ctx.fillRect(-12, -25, 24 * (enemies.find((enemy) => enemy.x === x && enemy.y === y)?.health || 1) / (round === 3 ? 3 : 2), 2);
      }
    }
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawFloor();
    for (const enemy of enemies) {
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const length = Math.hypot(dx, dy) || 1;
      drawKnight(enemy.x, enemy.y, dx / length, dy / length, false, enemy.flash, 0);
    }
    drawKnight(player.x, player.y, player.facingX, player.facingY, true, hitFlash, player.attack);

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
    keys.add(key);
    if (event.code === "Space" || key === " ") attack();
    if (event.key === "Enter" && state !== "playing") startGame();
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys.delete(key);
  });
  window.addEventListener("blur", () => keys.clear());
  startButton.addEventListener("click", startGame);

  updateHud();
  lastTime = performance.now();
  requestAnimationFrame(frame);
})();
