const Scene3D = (function () {
  let scene, camera, renderer, controls, clock;
  let robot, head, leftLeg, rightLeg, leftArm, rightShoulder, rightElbow, antennaBall;
  let mainMat, pointLight, ambient;
  let running = false, initialized = false, frameId = null;
  let time = 0, walkPhase = 0, moveAmount = 0;
  let speed = 4, scaleValue = 1, spinning = false, lightsOn = true, waveTimer = 0;
  let shoulderAngle = 10, elbowAngle = 10;
  let jumpHeight = 0, jumpSpeed = 0;

  function makeMesh(geometry, material) {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = true;
    return m;
  }

  function buildRobot() {
    mainMat = new THREE.MeshStandardMaterial({ color: 0x00e5ff, metalness: 0.4, roughness: 0.4 });
    const grayMat = new THREE.MeshStandardMaterial({ color: 0x546e7a, metalness: 0.5, roughness: 0.5 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xff1744, emissive: 0xff1744 });
    robot = new THREE.Group();

    const torso = makeMesh(new THREE.BoxGeometry(1.2, 1.3, 0.7), mainMat);
    torso.position.y = 1.75;
    robot.add(torso);

    head = new THREE.Group();
    head.position.y = 2.4;
    const skull = makeMesh(new THREE.BoxGeometry(0.8, 0.7, 0.7), grayMat);
    skull.position.y = 0.4;
    head.add(skull);
    for (const s of [-1, 1]) {
      const eye = makeMesh(new THREE.SphereGeometry(0.1, 16, 16), eyeMat);
      eye.position.set(s * 0.18, 0.45, 0.36);
      head.add(eye);
    }
    const antenna = makeMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), grayMat);
    antenna.position.y = 0.92;
    head.add(antenna);
    antennaBall = makeMesh(new THREE.SphereGeometry(0.09, 16, 16), redMat);
    antennaBall.position.y = 1.15;
    head.add(antennaBall);
    robot.add(head);

    function makeLeg(x) {
      const g = new THREE.Group();
      g.position.set(x, 1.1, 0);
      const leg = makeMesh(new THREE.CylinderGeometry(0.17, 0.17, 1.0, 16), grayMat);
      leg.position.y = -0.5;
      const foot = makeMesh(new THREE.BoxGeometry(0.4, 0.15, 0.6), mainMat);
      foot.position.set(0, -1.02, 0.1);
      g.add(leg, foot);
      robot.add(g);
      return g;
    }
    leftLeg = makeLeg(-0.3);
    rightLeg = makeLeg(0.3);

    function makeArm(x) {
      const shoulder = new THREE.Group();
      shoulder.position.set(x, 2.15, 0);
      shoulder.add(makeMesh(new THREE.SphereGeometry(0.2, 16, 16), grayMat));
      const upper = makeMesh(new THREE.BoxGeometry(0.28, 0.8, 0.28), mainMat);
      upper.position.y = -0.4;
      shoulder.add(upper);
      const elbow = new THREE.Group();
      elbow.position.y = -0.8;
      const fore = makeMesh(new THREE.BoxGeometry(0.24, 0.7, 0.24), grayMat);
      fore.position.y = -0.35;
      const hand = makeMesh(new THREE.SphereGeometry(0.17, 16, 16), mainMat);
      hand.position.y = -0.78;
      elbow.add(fore, hand);
      shoulder.add(elbow);
      robot.add(shoulder);
      return { shoulder: shoulder, elbow: elbow };
    }
    leftArm = makeArm(-0.85).shoulder;
    const r = makeArm(0.85);
    rightShoulder = r.shoulder;
    rightElbow = r.elbow;
    scene.add(robot);
  }

  function init() {
    if (typeof THREE === "undefined") {
      document.getElementById("threeContainer").innerHTML = "<p style='padding:20px'>Three.js could not load. Check your internet connection and reload.</p>";
      return false;
    }
    const box = document.getElementById("threeContainer");
    clock = new THREE.Clock();
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0f24);
    scene.fog = new THREE.Fog(0x0a0f24, 25, 60);

    camera = new THREE.PerspectiveCamera(60, box.clientWidth / box.clientHeight, 0.1, 200);
    camera.position.set(6, 5, 9);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(box.clientWidth, box.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;                      
    box.appendChild(renderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.8, 0);
    controls.maxPolarAngle = Math.PI / 2 - 0.05;             
    controls.update();

    ambient = new THREE.AmbientLight(0x6677aa, 0.6);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(6, 12, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -15; sun.shadow.camera.right = 15;
    sun.shadow.camera.top = 15; sun.shadow.camera.bottom = -15;
    scene.add(sun);
    pointLight = new THREE.PointLight(0xff4081, 1.2, 30);
    pointLight.position.set(-5, 4, 3);
    scene.add(pointLight);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), new THREE.MeshStandardMaterial({ color: 0x1b2340 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const grid = new THREE.GridHelper(50, 50, 0x00e5ff, 0x2a3a6a);
    grid.position.y = 0.01;
    scene.add(grid);

    for (let i = 0; i < 14; i++) {
      const h = 2 + Math.random() * 6;
      const tower = makeMesh(new THREE.BoxGeometry(1.5, h, 1.5),
        new THREE.MeshStandardMaterial({ color: 0x1a2250, emissive: 0x0a1a55 }));
      const angle = (i / 14) * Math.PI * 2;
      tower.position.set(Math.cos(angle) * 20, h / 2, Math.sin(angle) * 20);
      scene.add(tower);
    }
   
    const pts = [];
    for (let i = 0; i < 400; i++) pts.push((Math.random() - 0.5) * 120, 15 + Math.random() * 40, (Math.random() - 0.5) * 120);
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.3 })));

    buildRobot();
    window.addEventListener("resize", onResize);
    initialized = true;
    return true;
  }

  function onResize() {
    if (!initialized) return;
    const box = document.getElementById("threeContainer");
    camera.aspect = box.clientWidth / box.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(box.clientWidth, box.clientHeight);
  }

  function update(dt) {
    time += dt;

    let dx = 0, dz = 0;
    if (keys["arrowleft"] || keys["a"]) dx -= 1;
    if (keys["arrowright"] || keys["d"]) dx += 1;
    if (keys["arrowup"] || keys["w"]) dz -= 1;
    if (keys["arrowdown"] || keys["s"]) dz += 1;
    const moving = dx !== 0 || dz !== 0;

    if (moving) {
      const len = Math.sqrt(dx * dx + dz * dz);
      robot.position.x = Math.max(-22, Math.min(22, robot.position.x + (dx / len) * speed * dt));
      robot.position.z = Math.max(-22, Math.min(22, robot.position.z + (dz / len) * speed * dt));
      if (!spinning) {
        let diff = Math.atan2(dx, dz) - robot.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        robot.rotation.y += diff * Math.min(1, dt * 10);
      }
      walkPhase += dt * speed * 1.8;
    }
    if (spinning) robot.rotation.y += dt * 3;
    if (keys[" "] && jumpHeight === 0) jumpSpeed = 6;
    if (jumpHeight > 0 || jumpSpeed > 0) {
      jumpHeight += jumpSpeed * dt; jumpSpeed -= 16 * dt;
      if (jumpHeight <= 0) { jumpHeight = 0; jumpSpeed = 0; }
    }
    robot.position.y = jumpHeight * scaleValue;
    robot.scale.setScalar(scaleValue);                       

    moveAmount += ((moving ? 1 : 0) - moveAmount) * Math.min(1, dt * 8);
    leftLeg.rotation.x = Math.sin(walkPhase) * 0.7 * moveAmount;
    rightLeg.rotation.x = -Math.sin(walkPhase) * 0.7 * moveAmount;
    leftArm.rotation.x = -Math.sin(walkPhase) * 0.6 * moveAmount;

    waveTimer = Math.max(0, waveTimer - dt);
    if (waveTimer > 0) {
      rightShoulder.rotation.z = 2.4;
      rightElbow.rotation.z = Math.sin(time * 12) * 0.5;
      rightElbow.rotation.x = 0;
    } else {
      rightShoulder.rotation.z = shoulderAngle * Math.PI / 180;
      rightElbow.rotation.z = 0;
      rightElbow.rotation.x = -elbowAngle * Math.PI / 180;
    }

    head.rotation.y = Math.sin(time * 1.5) * 0.4;
    antennaBall.scale.setScalar(1 + 0.3 * Math.sin(time * 6));
  }

  function loop() {
    if (!running) return;
    frameId = requestAnimationFrame(loop);
    update(Math.min(clock.getDelta(), 0.05));
    controls.update();
    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    if (!initialized && !init()) return;
    onResize();
    clock.getDelta();                                        
    running = true;
    loop();
  }
  function stop() { running = false; cancelAnimationFrame(frameId); }

  
  function changeScale(amount) {
    scaleValue = Math.max(0.5, Math.min(2.5, scaleValue + amount));
    document.getElementById("scaleLabel3d").textContent = scaleValue.toFixed(1) + "x";
  }
  document.getElementById("btn3dBigger").addEventListener("click", function () { changeScale(0.25); });
  document.getElementById("btn3dSmaller").addEventListener("click", function () { changeScale(-0.25); });
  document.querySelectorAll(".color3d").forEach(function (b) {
    b.addEventListener("click", function () { if (mainMat) mainMat.color.set(b.dataset.color); });
  });
  document.getElementById("speed3d").addEventListener("input", function (e) { speed = Number(e.target.value); });
  document.getElementById("shoulder3d").addEventListener("input", function (e) { shoulderAngle = Number(e.target.value); });
  document.getElementById("elbow3d").addEventListener("input", function (e) { elbowAngle = Number(e.target.value); });
  document.getElementById("btnWave").addEventListener("click", function () { waveTimer = 3; });
  document.getElementById("btnSpin").addEventListener("click", function () { spinning = !spinning; });
  document.getElementById("btnLights").addEventListener("click", function () {
    lightsOn = !lightsOn;
    pointLight.visible = lightsOn;
    ambient.intensity = lightsOn ? 0.6 : 0.15;
  });
  document.getElementById("btnResetCam").addEventListener("click", function () {
    if (!initialized) return;
    camera.position.set(6, 5, 9);
    controls.target.set(0, 1.8, 0);
    controls.update();
  });

  return { start: start, stop: stop };
})();
