import {
  FilesetResolver,
  GestureRecognizer
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";

const video = document.getElementById("webcam");
const canvas = document.getElementById("fxCanvas");
const ctx = canvas.getContext("2d");
const statusText = document.getElementById("statusText");
const gestureText = document.getElementById("gestureText");

let gestureRecognizer = null;
let lastVideoTime = -1;
let currentGesture = "None";
let particles = [];
let splashes = [];
let beamAngle = 0;
let lightningAlpha = 0;
let frameCount = 0;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function setGestureMode(gestureName) {
  if (gestureName === currentGesture) return;
  currentGesture = gestureName;
  particles = [];
  splashes = [];
  lightningAlpha = 0;
  gestureText.textContent = `Gestur: ${gestureName}`;
}

function spawnParticles(mode) {
  if (mode === "Thumb_Down") {
    const maxRain = Math.min(260, Math.floor((canvas.width * canvas.height) / 4500));
    while (particles.length < maxRain) {
      particles.push({
        x: Math.random() * (canvas.width + 240) - 120,
        y: Math.random() * -canvas.height,
        len: 20 + Math.random() * 26,
        speedY: 16 + Math.random() * 12,
        driftX: -5.5 - Math.random() * 3.5,
        width: 1.5 + Math.random() * 1.8
      });
    }
  } else if (mode === "ILoveYou") {
    while (particles.length < 36) {
      particles.push({
        x: Math.random() * canvas.width,
        y: canvas.height + 20 + Math.random() * 140,
        size: 24 + Math.random() * 22,
        speedY: 2.5 + Math.random() * 3,
        swayPhase: Math.random() * Math.PI * 2,
        symbol: Math.random() > 0.35 ? "❤️" : "💖"
      });
    }
  } else if (mode === "Victory") {
    while (particles.length < 50) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: 16 + Math.random() * 20,
        alpha: Math.random(),
        deltaAlpha: (Math.random() > 0.5 ? 1 : -1) * (0.03 + Math.random() * 0.04),
        symbol: Math.random() > 0.5 ? "✨" : "⭐"
      });
    }
  } else if (mode === "Thumb_Up") {
    while (particles.length < 36) {
      particles.push({
        x: Math.random() * canvas.width,
        y: canvas.height + 20 + Math.random() * 100,
        radius: 10 + Math.random() * 16,
        speedY: 2 + Math.random() * 3,
        hue: Math.floor(Math.random() * 360)
      });
    }
  }
}

function addSplash(x, y) {
  if (splashes.length > 90) return;
  for (let i = 0; i < 3; i++) {
    splashes.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 6,
      vy: -2 - Math.random() * 4.5,
      life: 1
    });
  }
}

function renderEffects() {
  frameCount++;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (currentGesture === "None") return;

  if (currentGesture === "Open_Palm") {
    beamAngle += 0.065;

    ctx.save();
    ctx.globalCompositeOperation = "screen";

    // Lapisan kilap lampu sorot berdenyut
    const pulse = 0.14 + Math.abs(Math.sin(frameCount * 0.18)) * 0.22;
    ctx.fillStyle = `rgba(255, 0, 200, ${pulse * 0.45})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const beamCount = 7;
    const palette = [
      "255, 0, 170",
      "0, 245, 255",
      "255, 230, 0",
      "145, 70, 255",
      "0, 255, 135",
      "255, 65, 55",
      "60, 140, 255"
    ];

    for (let i = 0; i < beamCount; i++) {
      const originX = ((i + 0.5) / beamCount) * canvas.width;
      const originY = i % 2 === 0 ? 0 : canvas.height * 0.08;
      const spread = 0.28 + Math.sin(beamAngle * 1.5 + i) * 0.07;
      const sweepRange = i % 2 === 0 ? 0.95 : -0.95;
      const angle = Math.PI / 2 + Math.sin(beamAngle + i * 1.1) * sweepRange;
      const reach = Math.hypot(canvas.width, canvas.height) * 1.15;
      const rgb = palette[i % palette.length];

      const endX = originX + Math.cos(angle) * reach;
      const endY = originY + Math.sin(angle) * reach;

      const grad = ctx.createLinearGradient(originX, originY, endX, endY);
      grad.addColorStop(0, `rgba(${rgb}, 0.85)`);
      grad.addColorStop(0.45, `rgba(${rgb}, 0.42)`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(
        originX + Math.cos(angle - spread) * reach,
        originY + Math.sin(angle - spread) * reach
      );
      ctx.lineTo(
        originX + Math.cos(angle + spread) * reach,
        originY + Math.sin(angle + spread) * reach
      );
      ctx.closePath();
      ctx.fill();

      // Titik cahaya terang di sumber lampu
      const glow = ctx.createRadialGradient(originX, originY, 2, originX, originY, 55);
      glow.addColorStop(0, `rgba(255, 255, 255, 0.95)`);
      glow.addColorStop(0.4, `rgba(${rgb}, 0.75)`);
      glow.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(originX, originY, 55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Efek strobe kilat cepat berkala
    if (frameCount % 9 === 0) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.restore();
    return;
  }

  spawnParticles(currentGesture);

  if (currentGesture === "Thumb_Down") {
    // Suasana langit mendung gelap saat hujan deras
    ctx.fillStyle = "rgba(10, 20, 40, 0.34)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Kilat petir acak
    if (lightningAlpha <= 0 && Math.random() < 0.015) {
      lightningAlpha = 0.75;
    }
    if (lightningAlpha > 0) {
      ctx.fillStyle = `rgba(225, 240, 255, ${lightningAlpha})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      lightningAlpha -= 0.09;
    }

    // Garis hujan lebat & miring kencang
    for (const p of particles) {
      ctx.strokeStyle = "rgba(185, 225, 255, 0.85)";
      ctx.lineWidth = p.width;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.driftX * 3.2, p.y + p.len);
      ctx.stroke();

      p.x
                       
