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
let beamAngle = 0;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function setGestureMode(gestureName) {
  if (gestureName === currentGesture) return;
  currentGesture = gestureName;
  particles = [];
  gestureText.textContent = `Gestur: ${gestureName}`;
}

function spawnParticles(mode) {
  if (mode === "Thumb_Down") {
    while (particles.length < 70) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * -canvas.height,
        len: 12 + Math.random() * 14,
        speedY: 7 + Math.random() * 6,
        driftX: -1.5 - Math.random() * 1.5
      });
    }
  } else if (mode === "ILoveYou") {
    while (particles.length < 24) {
      particles.push({
        x: Math.random() * canvas.width,
        y: canvas.height + 20 + Math.random() * 120,
        size: 20 + Math.random() * 18,
        speedY: 2 + Math.random() * 2.5,
        swayPhase: Math.random() * Math.PI * 2,
        symbol: Math.random() > 0.35 ? "❤️" : "💖"
      });
    }
  } else if (mode === "Victory") {
    while (particles.length < 35) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: 14 + Math.random() * 16,
        alpha: Math.random(),
        deltaAlpha: (Math.random() > 0.5 ? 1 : -1) * (0.02 + Math.random() * 0.03),
        symbol: Math.random() > 0.5 ? "✨" : "⭐"
      });
    }
  } else if (mode === "Thumb_Up") {
    while (particles.length < 28) {
      particles.push({
        x: Math.random() * canvas.width,
        y: canvas.height + 20 + Math.random() * 100,
        radius: 8 + Math.random() * 14,
        speedY: 1.5 + Math.random() * 2.5,
        hue: Math.floor(Math.random() * 360)
      });
    }
  }
}

function renderEffects() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (currentGesture === "None") return;

  if (currentGesture === "Open_Palm") {
    beamAngle += 0.025;
    const colors = [
      "rgba(255, 0, 170, 0.24)",
      "rgba(0, 240, 255, 0.24)",
      "rgba(255, 230, 0, 0.24)",
      "rgba(120, 90, 255, 0.24)"
    ];

    for (let i = 0; i < 4; i++) {
      const originX = ((i + 0.5) / 4) * canvas.width;
      const originY = 0;
      const spread = 0.24;
      const angle = Math.PI / 2 + Math.sin(beamAngle + i * 1.4) * 0.55;

      const grad = ctx.createLinearGradient(originX, originY, originX, canvas.height);
      grad.addColorStop(0, colors[i]);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(
        originX + Math.cos(angle - spread) * canvas.height * 1.3,
        Math.sin(angle - spread) * canvas.height * 1.3
      );
      ctx.lineTo(
        originX + Math.cos(angle + spread) * canvas.height * 1.3,
        Math.sin(angle + spread) * canvas.height * 1.3
      );
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  spawnParticles(currentGesture);

  if (currentGesture === "Thumb_Down") {
    ctx.strokeStyle = "rgba(173, 216, 255, 0.75)";
    ctx.lineWidth = 2;
    for (const p of particles) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.driftX * 2, p.y + p.len);
      ctx.stroke();

      p.x += p.driftX;
      p.y += p.speedY;

      if (p.y > canvas.height || p.x < -20) {
        p.x = Math.random() * (canvas.width + 80);
        p.y = -20;
      }
    }
  } else if (currentGesture === "ILoveYou") {
    for (const p of particles) {
      p.swayPhase += 0.05;
      p.x += Math.sin(p.swayPhase) * 1.4;
      p.y -= p.speedY;

      ctx.font = `${p.size}px Arial`;
      ctx.fillText(p.symbol, p.x, p.y);

      if (p.y < -40) {
        p.x = Math.random() * canvas.width;
        p.y = canvas.height + 30;
      }
    }
  } else if (currentGesture === "Victory") {
    for (const p of particles) {
      p.alpha += p.deltaAlpha;
      if (p.alpha <= 0.15 || p.alpha >= 1) {
        p.deltaAlpha *= -1;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0.1, Math.min(1, p.alpha));
      ctx.font = `${p.size}px Arial`;
      ctx.fillText(p.symbol, p.x, p.y);
      ctx.restore();
    }
  } else if (currentGesture === "Thumb_Up") {
    for (const p of particles) {
      p.y -= p.speedY;
      ctx.strokeStyle = `hsla(${p.hue}, 90%, 70%, 0.85)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();

      if (p.y < -40) {
        p.x = Math.random() * canvas.width;
        p.y = canvas.height + 30;
      }
    }
  }
}

async function initCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    statusText.textContent = "Browser tidak mendukung kamera.";
    return false;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 640 },
        height: { ideal: 480 }
      },
      audio: false
    });
    video.srcObject = stream;
    await video.play();
    return true;
  } catch (err) {
    statusText.textContent = `Akses kamera gagal: ${err.message}`;
    return false;
  }
}

async function initRecognizer() {
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );

  gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
      delegate: "GPU"
    },
    runningMode: "VIDEO",
    numHands: 1
  });
}

function loop() {
  if (
    gestureRecognizer &&
    video.readyState >= 2 &&
    video.currentTime !== lastVideoTime
  ) {
    lastVideoTime = video.currentTime;
    const now = performance.now();
    const result = gestureRecognizer.recognizeForVideo(video, now);

    const detected =
      result.gestures &&
      result.gestures.length > 0 &&
      result.gestures[0].length > 0
        ? result.gestures[0][0].categoryName
        : "None";

    setGestureMode(detected);
  }

  renderEffects();
  requestAnimationFrame(loop);
}

async function start() {
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  const cameraReady = await initCamera();
  if (!cameraReady) return;

  try {
    await initRecognizer();
    statusText.textContent = "Siap! Arahkan tangan ke kamera";
  } catch (err) {
    statusText.textContent = `Gagal memuat model: ${err.message}`;
  }

  requestAnimationFrame(loop);
}

start();
             
