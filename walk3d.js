
/* =========================================================
   INFINITY TUNNEL V2
   Infinite geometry + experience controls
   ========================================================= */

const DEVELOPMENT_MODE = false;

const SECTION_LENGTH = 100;
const SECTION_COUNT = 15;
const SPEED = 1000 / 45;

let experienceRunning = false;
let previousTime = null;

/* =========================================================
   ORIGINAL TUNNEL COLORS
   ========================================================= */

const sceneColors = [
  0xff0000,
  0xff6600,
  0xffcc00,
  0x66cc00,
  0x00cc66,
  0x0099cc,
  0x0033cc,
  0x6600cc,
  0xcc00cc
];

/* =========================================================
   INTERFACE
   ========================================================= */

const titleScreen = document.getElementById("title-screen");
const startButton = document.getElementById("start-button");
const exitButton = document.getElementById("exit-button");

document.body.classList.toggle(
  "development-mode",
  DEVELOPMENT_MODE
);

/* =========================================================
   THREE.JS SETUP
   ========================================================= */

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.1,
  2000
);

camera.position.set(0, 0, 0);
camera.lookAt(0, 0, -1);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(
  window.innerWidth,
  window.innerHeight
);

document
  .getElementById("walk3d-container")
  .appendChild(renderer.domElement);

/* =========================================================
   SOUNDTRACK
   ========================================================= */

const soundtrack = new Audio("assets/maintrack.mp3");

soundtrack.loop = true;
soundtrack.volume = 1;

function startAudio() {

  if (!experienceRunning || !soundtrack.paused) {
    return;
  }

  soundtrack.play().catch(() => {
    // Browser requires user interaction.
  });
}

function stopAudio() {

  soundtrack.pause();
  soundtrack.currentTime = 0;
}

/* =========================================================
   TUNNEL GEOMETRY BUILDER
   ========================================================= */

function buildSection(type) {

  const vertices = [];

  function addLine(x1, y1, x2, y2, z) {

    vertices.push(
      x1, y1, z,
      x2, y2, z
    );
  }

  function addSquare(size, z, angle = 0) {

    const corners = [
      [-size, size],
      [size, size],
      [size, -size],
      [-size, -size]
    ].map(([x, y]) => [
      x * Math.cos(angle) - y * Math.sin(angle),
      x * Math.sin(angle) + y * Math.cos(angle)
    ]);

    for (let i = 0; i < 4; i++) {

      const a = corners[i];
      const b = corners[(i + 1) % 4];

      addLine(
        a[0], a[1],
        b[0], b[1],
        z
      );
    }
  }

  /* HARD SHAPES */

  if (type < 4) {

    for (
      let z = 0;
      z > -SECTION_LENGTH;
      z -= 20
    ) {

      addSquare(20, z);
      addSquare(20, z, Math.PI / 4);
    }
  }

  /* COMPLEX SHAPES */

  else if (type < 7) {

    for (
      let z = 0;
      z > -SECTION_LENGTH;
      z -= 25
    ) {

      addSquare(25, z);
      addSquare(12.5, z);

      addLine(-25, -25, 25, 25, z);
      addLine(-25, 25, 25, -25, z);
    }
  }

  /* SOFT SHAPES */

  else {

    for (
      let z = 0;
      z > -SECTION_LENGTH;
      z -= 30
    ) {

      for (let i = 0; i < 64; i++) {

        const a1 = i / 64 * Math.PI * 2;
        const a2 = (i + 1) / 64 * Math.PI * 2;

        addLine(
          Math.cos(a1) * 20,
          Math.sin(a1) * 20,
          Math.cos(a2) * 20,
          Math.sin(a2) * 20,
          z
        );
      }
    }
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );

  const material = new THREE.LineBasicMaterial({
    color: sceneColors[type]
  });

  return { geometry, material };
}

/* =========================================================
   REUSABLE GEOMETRY TEMPLATES
   ========================================================= */

const templates = sceneColors.map(
  (_, index) => buildSection(index)
);

const sections = [];

let nextType = 0;

function advanceType() {

  const type = nextType;

  nextType = (nextType + 1) % templates.length;

  return type;
}

/* =========================================================
   INITIAL TUNNEL
   ========================================================= */

for (let i = 0; i < SECTION_COUNT; i++) {

  const template = templates[advanceType()];

  const section = new THREE.LineSegments(
    template.geometry,
    template.material
  );

  section.position.z = -200 - i * SECTION_LENGTH;

  scene.add(section);

  sections.push(section);
}

/* =========================================================
   RESET TUNNEL
   ========================================================= */

function resetTunnel() {

  nextType = 0;

  for (let i = 0; i < sections.length; i++) {

    const section = sections[i];
    const template = templates[advanceType()];

    section.geometry = template.geometry;
    section.material = template.material;

    section.position.set(
      0,
      0,
      -200 - i * SECTION_LENGTH
    );
  }

  previousTime = null;
}

/* =========================================================
   EXPERIENCE CONTROL SYSTEM
   ========================================================= */

function showTitleScreen() {

  experienceRunning = false;

  stopAudio();
  resetTunnel();

  titleScreen.hidden = false;
  exitButton.hidden = true;

  if (!DEVELOPMENT_MODE) {
    startButton.focus();
  }
}

function startExperience() {

  if (experienceRunning) {
    return;
  }

  resetTunnel();

  experienceRunning = true;

  titleScreen.hidden = true;
  exitButton.hidden = false;

  startAudio();
}

function exitExperience() {

  showTitleScreen();
}

/* =========================================================
   BUTTON AND KEYBOARD CONTROLS
   ========================================================= */

startButton.addEventListener(
  "click",
  startExperience
);

exitButton.addEventListener(
  "click",
  exitExperience
);

// Temporary development entry control.

titleScreen.addEventListener("click", () => {

  if (DEVELOPMENT_MODE) {
    startExperience();
  }
});

// Audio fallback when autoplay is blocked.

window.addEventListener("pointerdown", (event) => {

  if (
    experienceRunning &&
    event.target !== exitButton
  ) {
    startAudio();
  }
});

window.addEventListener("keydown", (event) => {

  if (event.key === "Escape") {

    if (experienceRunning) {
      exitExperience();
    }

    return;
  }

  if (
    DEVELOPMENT_MODE &&
    !experienceRunning &&
    event.key === "Enter"
  ) {

    startExperience();

    return;
  }

  if (experienceRunning) {
    startAudio();
  }
});

/* =========================================================
   INFINITE ANIMATION LOOP
   ========================================================= */

function animate(now) {

  requestAnimationFrame(animate);

  // Stop movement and rendering on the title screen.

  if (!experienceRunning) {

    previousTime = null;

    return;
  }

  // Frame-rate-independent movement.

  const dt = previousTime === null
    ? 0
    : Math.min((now - previousTime) / 1000, 0.1);

  previousTime = now;

  // Move the tunnel toward the viewer.

  for (const section of sections) {

    section.position.z += SPEED * dt;
  }

  // Recycle sections behind the viewer.

  while (sections[0].position.z >= SECTION_LENGTH) {

    const section = sections.shift();

    const template = templates[advanceType()];

    section.geometry = template.geometry;
    section.material = template.material;

    section.position.z =
      sections[sections.length - 1].position.z
      - SECTION_LENGTH;

    sections.push(section);
  }

  renderer.render(scene, camera);
}

/* =========================================================
   RESPONSIVE FULLSCREEN
   ========================================================= */

window.addEventListener("resize", () => {

  camera.aspect =
    window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );
});

/* =========================================================
   LAUNCH
   ========================================================= */

if (DEVELOPMENT_MODE) {

  startExperience();

} else {

  showTitleScreen();
}

requestAnimationFrame(animate);
