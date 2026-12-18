function drawRobot(ctx, o) {
  const swing = Math.sin(o.t * 1.2) * 0.7 * o.walk;      
  const idle = Math.sin(o.t * 0.5) * 0.06;                
  ctx.save();
  ctx.translate(o.x, o.y);          
  ctx.rotate(o.tilt || 0);         
  ctx.scale(o.scale, o.scale);      

  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 12, 38);
    ctx.rotate(s * swing);
    ctx.fillStyle = "#455a64"; ctx.fillRect(-6, 0, 12, 36);
    ctx.fillStyle = o.color;   ctx.fillRect(-9, 32, 18, 8);
    ctx.restore();
  }

  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 33, -22);
    ctx.rotate(-s * swing + s * (0.2 + idle));
    ctx.fillStyle = "#455a64"; ctx.fillRect(-5, 0, 10, 36);
    ctx.fillStyle = o.color; ctx.beginPath(); ctx.arc(0, 40, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  
  ctx.fillStyle = "#78909c"; ctx.fillRect(-26, -34, 52, 72);
  ctx.fillStyle = o.color;   ctx.fillRect(-16, -22, 32, 20);
  ctx.fillStyle = "#fff";    ctx.beginPath(); ctx.arc(0, 15, 6 + Math.sin(o.t) * 1.5, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "#90a4ae"; ctx.fillRect(-22, -76, 44, 38);
  
  const lx = Math.max(-1, Math.min(1, ((o.lookX || o.x) - o.x) / 60)) * 3;
  const ly = Math.max(-1, Math.min(1, ((o.lookY || o.y) - o.y) / 60)) * 3;
  const blink = Math.sin(o.t * 0.5) > 0.97 ? 1 : 8;       
  for (const s of [-1, 1]) {
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.ellipse(s * 10, -58, 8, blink, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(s * 10 + lx, -58 + ly * 0.6, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  
  ctx.strokeStyle = "#cfd8dc"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(0, -92); ctx.stroke();
  ctx.fillStyle = Math.sin(o.t * 2) > 0 ? "#ff1744" : o.color;
  ctx.beginPath(); ctx.arc(0, -96, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

const Scene2D = (function () {
  const canvas = document.getElementById("canvas2d");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height, GROUND = 430;

  let running = false, animating = true, frameId = null, time = 0;
  const robot = { x: 450, vx: 0, jump: 0, jumpSpeed: 0, scale: 1, color: "#00e5ff", tilt: 0, lookX: 450, lookY: 200 };
  let speed = 4;
  const sparks = [];

  function makeCity(minH, maxH) {
    const list = [];
    let x = -80;
    while (x < W + 120) {
      const w = 50 + Math.random() * 50, h = minH + Math.random() * (maxH - minH);
      const wins = [];
      for (let wy = GROUND - h + 15; wy < GROUND - 20; wy += 22)
        for (let wx = x + 8; wx < x + w - 14; wx += 18) wins.push({ x: wx, y: wy, seed: Math.random() * 10 });
      list.push({ x: x, w: w, h: h, wins: wins });
      x += w + 4;
    }
    return list;
  }
  const farCity = makeCity(120, 240), nearCity = makeCity(80, 190);
  const stars = [];
  for (let i = 0; i < 70; i++) stars.push({ x: Math.random() * W, y: Math.random() * 220, seed: Math.random() * 10 });

  function drawCity(list, offset, bodyColor, lightColor) {
    for (const b of list) {
      ctx.fillStyle = bodyColor;
      ctx.fillRect(b.x + offset, GROUND - b.h, b.w, b.h);
      ctx.fillStyle = lightColor;
      for (const w of b.wins) {
        if (Math.sin(time * 0.3 + w.seed * 3) > -0.4) ctx.fillRect(w.x + offset, w.y, 8, 10);
      }
    }
  }

  function update() {
    time += 0.1;
    let dir = 0;
    if (keys["arrowleft"] || keys["a"]) dir -= 1;
    if (keys["arrowright"] || keys["d"]) dir += 1;
    robot.vx += (dir * speed - robot.vx) * 0.15;           
    robot.x = Math.max(50, Math.min(W - 50, robot.x + robot.vx));
    if ((keys[" "] || keys["arrowup"]) && robot.jump === 0) robot.jumpSpeed = 12;
    if (robot.jumpSpeed !== 0 || robot.jump > 0) {          
      robot.jump += robot.jumpSpeed; robot.jumpSpeed -= 0.7;
      if (robot.jump <= 0) { robot.jump = 0; robot.jumpSpeed = 0; }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += 0.15; s.life -= 1;
      if (s.life <= 0) sparks.splice(i, 1);
    }
  }

  function draw() {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, "#050a22"); sky.addColorStop(1, "#3a1c71");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    for (const s of stars) {                                 
      ctx.fillStyle = "rgba(255,255,255," + (0.5 + 0.5 * Math.sin(time * 0.4 + s.seed)) + ")";
      ctx.fillRect(s.x, s.y, 2, 2);
    }
    ctx.fillStyle = "#e8eaf6"; ctx.beginPath(); ctx.arc(780, 80, 36, 0, Math.PI * 2); ctx.fill();

    const shift = robot.x - 450;                              
    drawCity(farCity, -shift * 0.03, "#14193f", "#4fc3f7");
    drawCity(nearCity, -shift * 0.08, "#0c1030", "#ffd54f");

    ctx.fillStyle = "#0a0d24"; ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.strokeStyle = robot.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();

   
    const sh = 30 * robot.scale * (1 - Math.min(robot.jump, 120) / 200);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath(); ctx.ellipse(robot.x, GROUND + 12, sh, sh * 0.25, 0, 0, Math.PI * 2); ctx.fill();

    drawRobot(ctx, {
      x: robot.x, y: GROUND - 76 * robot.scale - robot.jump, scale: robot.scale, color: robot.color,
      t: time, walk: Math.min(1, Math.abs(robot.vx) / speed), lookX: robot.lookX, lookY: robot.lookY,
      tilt: robot.tilt * Math.PI / 180
    });

    for (const s of sparks) {
      ctx.fillStyle = s.color; ctx.globalAlpha = s.life / 40;
      ctx.fillRect(s.x, s.y, 4, 4);
    }
    ctx.globalAlpha = 1;
    if (!animating) {
      ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.font = "20px sans-serif"; ctx.fillText("Animation stopped", 20, 30);
    }
  }

  function loop() {
    if (!running) return;
    if (animating) update();
    draw();
    frameId = requestAnimationFrame(loop);
  }
  function start() { if (running) return; running = true; loop(); }
  function stop() { running = false; cancelAnimationFrame(frameId); }

  
  function mousePos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }
  canvas.addEventListener("mousemove", function (e) { const p = mousePos(e); robot.lookX = p.x; robot.lookY = p.y; });
  canvas.addEventListener("click", function (e) {
    const p = mousePos(e);
    if (robot.jump === 0) robot.jumpSpeed = 12;
    for (let i = 0; i < 25; i++) {
      sparks.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5, life: 40, color: robot.color });
    }
  });

  document.getElementById("btn2dStart").addEventListener("click", function () { animating = true; });
  document.getElementById("btn2dStop").addEventListener("click", function () { animating = false; });
  document.querySelectorAll(".color2d").forEach(function (b) {
    b.addEventListener("click", function () { robot.color = b.dataset.color; });
  });
  document.getElementById("btn2dBigger").addEventListener("click", function () { robot.scale = Math.min(2, robot.scale + 0.15); });
  document.getElementById("btn2dSmaller").addEventListener("click", function () { robot.scale = Math.max(0.5, robot.scale - 0.15); });
  document.getElementById("speed2d").addEventListener("input", function (e) { speed = Number(e.target.value); });
  document.getElementById("tilt2d").addEventListener("input", function (e) { robot.tilt = Number(e.target.value); });

  return { start: start, stop: stop };
})();
