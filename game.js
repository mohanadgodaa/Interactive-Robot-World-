const Game = (function () {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const TOTAL = 8;                       

  let running = false, frameId = null;
  let state = "ready";                  
  let player, items, obstacles, score, lives, invincible, frames, t = 0;

  const overlay = document.getElementById("gameOverlay");
  function showMessage(title, text) {
    overlay.innerHTML = "<div><h3>" + title + "</h3><p>" + text + "</p></div>";
    overlay.classList.remove("hidden");
  }

  function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  
  function randomFarPoint(minDist) {
    let p;
    do { p = { x: 50 + Math.random() * (W - 100), y: 50 + Math.random() * (H - 100) }; }
    while (distance(p, player) < minDist);
    return p;
  }

  function resetGame() {
    player = { x: 60, y: H / 2, r: 20, speed: 4, vx: 0 };
    score = 0; lives = 3; invincible = 0; frames = 0;
    items = [];
    for (let i = 0; i < TOTAL; i++) items.push(randomFarPoint(120));
    obstacles = [];
    for (let i = 0; i < 5; i++) {
      const p = randomFarPoint(220);
      const angle = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 1.5;
      obstacles.push({ x: p.x, y: p.y, r: 16 + Math.random() * 6, vx: Math.cos(angle) * sp, vy: Math.sin(angle) * sp });
    }
    updateHud();
  }

  function updateHud() {
    document.getElementById("gameScore").textContent = score + " / " + TOTAL;
    document.getElementById("gameLives").textContent = lives;
    document.getElementById("gameTime").textContent = Math.floor(frames / 60);
  }

  function startGame() {
    resetGame();
    state = "playing";
    overlay.classList.add("hidden");
  }

  function update() {
    t += 0.1;
    if (state !== "playing") return;
    frames++;
    let dx = 0, dy = 0;
    if (keys["arrowleft"] || keys["a"]) dx -= 1;
    if (keys["arrowright"] || keys["d"]) dx += 1;
    if (keys["arrowup"] || keys["w"]) dy -= 1;
    if (keys["arrowdown"] || keys["s"]) dy += 1;
    const len = Math.hypot(dx, dy) || 1;
    player.x = Math.max(25, Math.min(W - 25, player.x + (dx / len) * player.speed));
    player.y = Math.max(25, Math.min(H - 25, player.y + (dy / len) * player.speed));
    player.vx = dx;

    
    for (const o of obstacles) {
      o.x += o.vx; o.y += o.vy;
      if (o.x < o.r || o.x > W - o.r) o.vx = -o.vx;
      if (o.y < o.r || o.y > H - o.r) o.vy = -o.vy;
    }
    
    for (let i = items.length - 1; i >= 0; i--) {
      if (distance(player, items[i]) < player.r + 12) { items.splice(i, 1); score++; }
    }
  
    if (invincible > 0) invincible--;
    else {
      for (const o of obstacles) {
        if (distance(player, o) < player.r + o.r - 4) {
          lives--; invincible = 90; break;
        }
      }
    }
    updateHud();
    if (score === TOTAL) { state = "won"; showMessage("You win!", "All batteries collected in " + Math.floor(frames / 60) + " seconds. Press Restart to play again."); }
    else if (lives <= 0) { state = "lost"; showMessage("Game over", "The mines got you. Press Restart to try again."); }
  }

  function draw() {
    ctx.fillStyle = "#070b1f"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#141c42"; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    if (!items) return;

    
    for (const it of items) {
      const pulse = 1 + Math.sin(t * 2 + it.x) * 0.1;
      ctx.save(); ctx.translate(it.x, it.y); ctx.scale(pulse, pulse);
      ctx.fillStyle = "#ffd600"; ctx.fillRect(-8, -12, 16, 24);
      ctx.fillStyle = "#fff59d"; ctx.fillRect(-3, -16, 6, 4);
      ctx.fillStyle = "#6d4c00"; ctx.fillRect(-2, -6, 4, 12);
      ctx.restore();
    }
    
    for (const o of obstacles) {
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(t);
      ctx.fillStyle = "#ff1744";
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath(); ctx.moveTo(-5, o.r - 2); ctx.lineTo(5, o.r - 2); ctx.lineTo(0, o.r + 9); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(0, 0, o.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    
    if (!(invincible > 0 && Math.floor(invincible / 6) % 2 === 0)) {
      drawRobot(ctx, { x: player.x, y: player.y, scale: 0.45, color: "#00e5ff", t: t, walk: state === "playing" ? Math.abs(player.vx) : 0, lookX: player.x, lookY: player.y, tilt: 0 });
    }
  }

  function loop() {
    if (!running) return;
    update(); draw();
    frameId = requestAnimationFrame(loop);
  }
  function start() { if (running) return; running = true; loop(); }
  function stop() { running = false; cancelAnimationFrame(frameId); }

  document.getElementById("btnGameStart").addEventListener("click", function () { if (state !== "playing") startGame(); });
  document.getElementById("btnGameRestart").addEventListener("click", startGame);

  resetGame();
  return { start: start, stop: stop };
})();
