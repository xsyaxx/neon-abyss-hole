const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const tierLabel = document.getElementById("tierLabel");
const massLabel = document.getElementById("massLabel");
const scoreLabel = document.getElementById("scoreLabel");
const comboLabel = document.getElementById("comboLabel");
const nextLabel = document.getElementById("nextLabel");
const progressBar = document.getElementById("progressBar");
const hint = document.getElementById("hint");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const finalTier = document.getElementById("finalTier");
const finalMass = document.getElementById("finalMass");
const finalScore = document.getElementById("finalScore");
const restartButton = document.getElementById("restartButton");

const TAU = Math.PI * 2;

const tiers = [
  { name: "\u4e8b\u4ef6\u89c6\u754c", mass: 0, next: "\u6708\u7ea7\u541e\u566c", unlock: "\u788e\u7247 / \u80fd\u91cf / \u5c0f\u884c\u661f" },
  { name: "\u6708\u7ea7\u541e\u566c", mass: 180, next: "\u884c\u661f\u7c89\u788e", unlock: "\u5f57\u661f / \u5de8\u578b\u5c0f\u884c\u661f" },
  { name: "\u884c\u661f\u7c89\u788e", mass: 520, next: "\u6052\u661f\u72e9\u730e", unlock: "\u884c\u661f / \u6c14\u6001\u5de8\u884c\u661f" },
  { name: "\u6052\u661f\u72e9\u730e", mass: 1200, next: "\u661f\u7cfb\u80c3\u53e3", unlock: "\u6052\u661f / \u9ad8\u80fd\u6838\u5fc3" },
  { name: "\u661f\u7cfb\u80c3\u53e3", mass: 2400, next: "\u65e0\u5c3d\u5947\u70b9", unlock: "\u541e\u566c\u4e00\u5207" }
];

const entityTypes = {
  shard: {
    label: "\u661f\u5c18\u788e\u7247",
    minTier: 0,
    mass: 5,
    score: 1,
    radius: [4, 8],
    speed: [10, 28],
    color: "#7df1ff",
    glow: "rgba(125, 241, 255, 0.65)",
    desired: [60, 55, 48, 40, 34]
  },
  orb: {
    label: "\u80fd\u91cf\u7403",
    minTier: 0,
    mass: 12,
    score: 2,
    radius: [6, 10],
    speed: [6, 18],
    color: "#ff6fe2",
    glow: "rgba(255, 111, 226, 0.72)",
    desired: [26, 24, 20, 16, 12]
  },
  asteroid: {
    label: "\u5c0f\u884c\u661f",
    minTier: 0,
    mass: 22,
    score: 4,
    radius: [11, 19],
    speed: [5, 16],
    color: "#9fb4d4",
    glow: "rgba(125, 241, 255, 0.34)",
    desired: [24, 28, 24, 18, 14]
  },
  comet: {
    label: "\u5f57\u661f\u6838",
    minTier: 1,
    mass: 44,
    score: 8,
    radius: [17, 28],
    speed: [15, 34],
    color: "#86f6ef",
    glow: "rgba(77, 230, 200, 0.54)",
    desired: [0, 12, 14, 12, 10]
  },
  planet: {
    label: "\u884c\u661f",
    minTier: 2,
    mass: 94,
    score: 16,
    radius: [28, 48],
    speed: [3, 12],
    color: "#ffb054",
    glow: "rgba(255, 176, 84, 0.5)",
    desired: [0, 0, 8, 10, 12]
  },
  giant: {
    label: "\u6c14\u6001\u5de8\u884c\u661f",
    minTier: 2,
    mass: 180,
    score: 28,
    radius: [48, 72],
    speed: [2, 8],
    color: "#ffd479",
    glow: "rgba(255, 212, 121, 0.48)",
    desired: [0, 0, 2, 5, 7]
  },
  star: {
    label: "\u6052\u661f",
    minTier: 3,
    mass: 340,
    score: 60,
    radius: [78, 118],
    speed: [1, 5],
    color: "#fff4b8",
    glow: "rgba(255, 232, 156, 0.72)",
    desired: [0, 0, 0, 3, 5]
  }
};

const state = {
  width: window.innerWidth,
  height: window.innerHeight,
  dpr: Math.min(window.devicePixelRatio || 1, 2),
  time: 0,
  lastFrame: 0,
  running: true,
  over: false,
  score: 0,
  devoured: 0,
  combo: 1,
  comboTimer: 0,
  shake: 0,
  flash: 0,
  pointerActive: false,
  pointerX: window.innerWidth / 2,
  pointerY: window.innerHeight / 2,
  keys: new Set(),
  cameraZoom: 1,
  player: null,
  entities: [],
  particles: [],
  starfield: [],
  nebulae: [],
  pulseRings: []
};

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function choose(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function resize() {
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  state.dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = state.width * state.dpr;
  canvas.height = state.height * state.dpr;
  canvas.style.width = `${state.width}px`;
  canvas.style.height = `${state.height}px`;
}

function currentTierIndex() {
  let index = 0;
  for (let i = 0; i < tiers.length; i += 1) {
    if (state.player.mass >= tiers[i].mass) {
      index = i;
    }
  }
  return index;
}

function currentTier() {
  return tiers[currentTierIndex()];
}

function nextTier() {
  const index = currentTierIndex();
  return tiers[Math.min(index + 1, tiers.length - 1)];
}

function worldToScreen(x, y) {
  return {
    x: state.width / 2 + (x - state.player.x) * state.cameraZoom,
    y: state.height / 2 + (y - state.player.y) * state.cameraZoom
  };
}

function screenToWorld(x, y) {
  return {
    x: state.player.x + (x - state.width / 2) / state.cameraZoom,
    y: state.player.y + (y - state.height / 2) / state.cameraZoom
  };
}

function resetState() {
  state.score = 0;
  state.devoured = 0;
  state.combo = 1;
  state.comboTimer = 0;
  state.shake = 0;
  state.flash = 0;
  state.over = false;
  state.running = true;
  state.player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    mass: 70,
    radius: 18,
    swirl: 0
  };
  state.entities = [];
  state.particles = [];
  state.pulseRings = [];
  state.starfield = Array.from({ length: 220 }, () => ({
    x: rand(-2600, 2600),
    y: rand(-2600, 2600),
    size: rand(0.7, 2.6),
    depth: rand(0.15, 0.9),
    alpha: rand(0.28, 0.9)
  }));
  state.nebulae = Array.from({ length: 10 }, () => ({
    x: rand(-2300, 2300),
    y: rand(-2300, 2300),
    radius: rand(180, 380),
    color: choose([
      "rgba(77, 230, 200, 0.16)",
      "rgba(125, 241, 255, 0.15)",
      "rgba(255, 111, 226, 0.12)",
      "rgba(255, 176, 84, 0.12)"
    ])
  }));
  overlay.classList.add("hidden");
  hint.style.opacity = "1";
  for (let i = 0; i < 110; i += 1) {
    spawnEntity(true);
  }
  updateHud();
}

function spawnEntity(initial = false) {
  const tierIndex = currentTierIndex();
  const pool = Object.entries(entityTypes).filter(([, type]) => type.minTier <= tierIndex);
  const weighted = [];

  for (const [key, type] of pool) {
    const desired = type.desired[tierIndex] || 0;
    const currentCount = state.entities.filter((entity) => entity.kind === key).length;
    const need = Math.max(1, desired - currentCount + 2);
    for (let i = 0; i < need; i += 1) {
      weighted.push(key);
    }
  }

  const kind = choose(weighted);
  const type = entityTypes[kind];
  const angle = rand(0, TAU);
  const distance = initial ? rand(180, 1600) : rand(680, 2100);
  const radius = rand(type.radius[0], type.radius[1]);
  const speed = rand(type.speed[0], type.speed[1]);
  const driftAngle = angle + rand(-1.2, 1.2) + Math.PI * 0.5;

  state.entities.push({
    kind,
    label: type.label,
    x: state.player.x + Math.cos(angle) * distance,
    y: state.player.y + Math.sin(angle) * distance,
    vx: Math.cos(driftAngle) * speed,
    vy: Math.sin(driftAngle) * speed,
    radius,
    mass: type.mass + radius * 0.9,
    score: type.score,
    color: type.color,
    glow: type.glow,
    wobble: rand(0, TAU),
    life: 1
  });
}

function desiredEntityCount() {
  const tierIndex = currentTierIndex();
  return [112, 118, 122, 126, 132][tierIndex];
}

function emitParticles(x, y, color, amount, scale = 1) {
  for (let i = 0; i < amount; i += 1) {
    const angle = rand(0, TAU);
    const speed = rand(20, 170) * scale;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: rand(2, 8) * scale,
      color,
      life: rand(0.35, 0.9),
      maxLife: 1
    });
  }
}

function emitRing(x, y, color, scale) {
  state.pulseRings.push({
    x,
    y,
    radius: 10,
    width: 5,
    scale,
    life: 0.9,
    color
  });
}

function consumeEntity(entity, index) {
  const gain = entity.mass;
  const multiplier = clamp(state.combo, 1, 4);
  state.player.mass += gain * 0.82;
  state.player.radius = 12 + Math.sqrt(state.player.mass) * 0.82;
  state.score += Math.round(entity.score * multiplier);
  state.devoured += 1;
  state.combo = clamp(state.combo + 0.12, 1, 4);
  state.comboTimer = 2.8;
  state.shake = Math.min(28, state.shake + entity.radius * 0.18);
  state.flash = Math.min(1, state.flash + entity.radius * 0.008);
  emitParticles(entity.x, entity.y, entity.color, Math.round(14 + entity.radius * 0.5), 1 + entity.radius / 46);
  emitRing(entity.x, entity.y, entity.color, 1 + entity.radius / 40);
  state.entities.splice(index, 1);
}

function collapseFrom(entity) {
  state.over = true;
  state.running = false;
  overlayTitle.textContent = "\u4f60\u7684\u5947\u70b9\u5760\u7f29\u4e86";
  overlayText.textContent = `${entity.label} \u592a\u8fc7\u5e9e\u5927\uff0c\u5728\u4f60\u6210\u957f\u524d\u8bf7\u5148\u7ed5\u5f00\u5b83\u3002`;
  finalTier.textContent = currentTier().name;
  finalMass.textContent = Math.round(state.player.mass).toLocaleString("zh-CN");
  finalScore.textContent = state.devoured.toLocaleString("zh-CN");
  overlay.classList.remove("hidden");
}

function updatePlayer(dt) {
  const player = state.player;
  const target = screenToWorld(state.pointerX, state.pointerY);
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const dist = Math.hypot(dx, dy);
  const keyboardX = (state.keys.has("KeyD") ? 1 : 0) - (state.keys.has("KeyA") ? 1 : 0);
  const keyboardY = (state.keys.has("KeyS") ? 1 : 0) - (state.keys.has("KeyW") ? 1 : 0);
  const speedBase = clamp(400 - player.radius * 1.45, 170, 380);

  if (state.pointerActive && dist > 6) {
    const pull = clamp(dist / 240, 0, 1);
    player.vx += (dx / dist) * speedBase * pull * dt;
    player.vy += (dy / dist) * speedBase * pull * dt;
  }

  if (keyboardX || keyboardY) {
    const len = Math.hypot(keyboardX, keyboardY) || 1;
    player.vx += (keyboardX / len) * speedBase * 0.82 * dt;
    player.vy += (keyboardY / len) * speedBase * 0.82 * dt;
  }

  player.vx *= 0.92;
  player.vy *= 0.92;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.swirl += dt * 2.8;

  const trailColor = choose(["#7df1ff", "#4de6c8", "#ff6fe2"]);
  if (Math.hypot(player.vx, player.vy) > 8) {
    state.particles.push({
      x: player.x - player.vx * 0.02,
      y: player.y - player.vy * 0.02,
      vx: -player.vx * 0.08 + rand(-18, 18),
      vy: -player.vy * 0.08 + rand(-18, 18),
      size: rand(3, 7),
      color: trailColor,
      life: rand(0.3, 0.6),
      maxLife: 1
    });
  }

  state.cameraZoom = lerp(state.cameraZoom, clamp(1.24 - player.radius * 0.0056, 0.48, 1.1), 0.1);
}

function updateEntities(dt) {
  for (let i = state.entities.length - 1; i >= 0; i -= 1) {
    const entity = state.entities[i];
    const dx = state.player.x - entity.x;
    const dy = state.player.y - entity.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    const canConsume = state.player.radius > entity.radius * 1.12;
    const pullRadius = 160 + state.player.radius * 7.6;
    const absorbRadius = Math.max(state.player.radius * 0.44 + entity.radius * 0.5, entity.radius * 0.86);

    if (dist < pullRadius) {
      const pullStrength = (1 - dist / pullRadius) * clamp(state.player.radius / (entity.radius + 1), 0.28, 3.8);
      const directionX = dx / dist;
      const directionY = dy / dist;
      const pullFactor = canConsume ? 260 : 70;
      entity.vx += directionX * pullStrength * pullFactor * dt;
      entity.vy += directionY * pullStrength * pullFactor * dt;
    }

    entity.vx *= entity.kind === "comet" ? 0.998 : 0.992;
    entity.vy *= entity.kind === "comet" ? 0.998 : 0.992;
    entity.x += entity.vx * dt;
    entity.y += entity.vy * dt;
    entity.wobble += dt * (0.4 + entity.radius * 0.01);

    if (canConsume && dist < absorbRadius) {
      consumeEntity(entity, i);
      continue;
    }

    if (!canConsume && dist < state.player.radius * 0.52 + entity.radius * 0.7) {
      collapseFrom(entity);
      break;
    }

    if (dist > 3600) {
      state.entities.splice(i, 1);
    }
  }

  if (!state.running) {
    return;
  }

  while (state.entities.length < desiredEntityCount()) {
    spawnEntity();
  }
}

function updateParticles(dt) {
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const particle = state.particles[i];
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.98;
    particle.vy *= 0.98;
    if (particle.life <= 0) {
      state.particles.splice(i, 1);
    }
  }

  for (let i = state.pulseRings.length - 1; i >= 0; i -= 1) {
    const ring = state.pulseRings[i];
    ring.life -= dt;
    ring.radius += dt * 220 * ring.scale;
    ring.width *= 0.986;
    if (ring.life <= 0) {
      state.pulseRings.splice(i, 1);
    }
  }
}

function updateHud() {
  const tier = currentTier();
  const next = nextTier();
  const tierIndex = currentTierIndex();
  const nextMass = next.mass === tier.mass ? state.player.mass : next.mass;
  const span = Math.max(1, nextMass - tier.mass);
  const ratio = next.mass === tier.mass ? 1 : clamp((state.player.mass - tier.mass) / span, 0, 1);

  tierLabel.textContent = tier.name;
  massLabel.textContent = Math.round(state.player.mass).toLocaleString("zh-CN");
  scoreLabel.textContent = state.devoured.toLocaleString("zh-CN");
  comboLabel.textContent = `x${state.combo.toFixed(1)}`;
  nextLabel.textContent = tierIndex >= tiers.length - 1 ? "\u5df2\u8fbe\u7ec8\u6781\u5f62\u6001" : `${next.name} \u00b7 \u89e3\u9501 ${next.unlock}`;
  progressBar.style.width = `${ratio * 100}%`;
}

function update(dt) {
  if (!state.running) {
    state.shake *= 0.92;
    state.flash *= 0.9;
    return;
  }

  hint.style.opacity = state.time > 10 ? "0.25" : "1";

  state.comboTimer -= dt;
  if (state.comboTimer <= 0) {
    state.combo = lerp(state.combo, 1, 0.08);
  }

  state.shake *= 0.9;
  state.flash *= 0.92;

  updatePlayer(dt);
  updateEntities(dt);
  updateParticles(dt);
  updateHud();
}

function drawBackground() {
  ctx.fillStyle = "#040814";
  ctx.fillRect(0, 0, state.width, state.height);

  const bgGradient = ctx.createRadialGradient(
    state.width * 0.5,
    state.height * 0.48,
    0,
    state.width * 0.5,
    state.height * 0.48,
    Math.max(state.width, state.height) * 0.7
  );
  bgGradient.addColorStop(0, "rgba(20, 36, 82, 0.75)");
  bgGradient.addColorStop(0.45, "rgba(6, 16, 40, 0.64)");
  bgGradient.addColorStop(1, "rgba(2, 4, 10, 0.96)");
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, state.width, state.height);

  for (const star of state.starfield) {
    const sx = ((star.x - state.player.x * star.depth * 0.18) * 0.35) % (state.width + 200);
    const sy = ((star.y - state.player.y * star.depth * 0.18) * 0.35) % (state.height + 200);
    const x = (sx + state.width + 100) % (state.width + 200) - 100;
    const y = (sy + state.height + 100) % (state.height + 200) - 100;

    ctx.beginPath();
    ctx.fillStyle = `rgba(255,255,255,${star.alpha})`;
    ctx.arc(x, y, star.size, 0, TAU);
    ctx.fill();
  }
}

function drawWorldGlow() {
  for (const nebula of state.nebulae) {
    const pos = worldToScreen(nebula.x, nebula.y);
    const gradient = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, nebula.radius * state.cameraZoom);
    gradient.addColorStop(0, nebula.color);
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, nebula.radius * state.cameraZoom, 0, TAU);
    ctx.fill();
  }
}

function drawEntities() {
  for (const entity of state.entities) {
    const pos = worldToScreen(entity.x, entity.y);
    const radius = entity.radius * state.cameraZoom;

    if (entity.kind === "comet") {
      ctx.beginPath();
      ctx.strokeStyle = "rgba(125, 241, 255, 0.22)";
      ctx.lineWidth = Math.max(1, radius * 0.55);
      ctx.moveTo(pos.x - entity.vx * 0.55 * state.cameraZoom, pos.y - entity.vy * 0.55 * state.cameraZoom);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    }

    if (entity.kind === "star") {
      const corona = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, radius * 2.2);
      corona.addColorStop(0, "rgba(255, 244, 184, 0.92)");
      corona.addColorStop(0.45, "rgba(255, 196, 84, 0.4)");
      corona.addColorStop(1, "rgba(255, 196, 84, 0)");
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius * 2.2, 0, TAU);
      ctx.fill();
    }

    ctx.shadowBlur = radius * 1.5;
    ctx.shadowColor = entity.glow;
    const fill = ctx.createRadialGradient(
      pos.x - radius * 0.3,
      pos.y - radius * 0.3,
      radius * 0.15,
      pos.x,
      pos.y,
      radius
    );
    fill.addColorStop(0, "#ffffff");
    fill.addColorStop(0.18, entity.color);
    fill.addColorStop(1, entity.kind === "star" ? "#ff9b39" : "rgba(8, 12, 28, 0.92)");
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;

    if (entity.kind === "planet" || entity.kind === "giant") {
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = Math.max(1, radius * 0.14);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius * 0.72, Math.sin(entity.wobble) * 0.8, Math.sin(entity.wobble) * 0.8 + Math.PI);
      ctx.stroke();
    }
  }
}

function drawParticles() {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (const particle of state.particles) {
    const pos = worldToScreen(particle.x, particle.y);
    ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, particle.size * state.cameraZoom, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  for (const ring of state.pulseRings) {
    const pos = worldToScreen(ring.x, ring.y);
    ctx.globalAlpha = ring.life;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.width * state.cameraZoom;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, ring.radius * state.cameraZoom, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawPlayer() {
  const centerX = state.width / 2;
  const centerY = state.height / 2;
  const radius = state.player.radius * state.cameraZoom;
  const pulse = 1 + Math.sin(state.time * 5.4) * 0.035;

  const aura = ctx.createRadialGradient(centerX, centerY, radius * 0.2, centerX, centerY, radius * 3.4);
  aura.addColorStop(0, "rgba(0, 0, 0, 0.96)");
  aura.addColorStop(0.22, "rgba(33, 10, 74, 0.78)");
  aura.addColorStop(0.48, "rgba(125, 241, 255, 0.18)");
  aura.addColorStop(0.8, "rgba(255, 111, 226, 0.05)");
  aura.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 3.4 * pulse, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = "rgba(125, 241, 255, 0.36)";
  ctx.lineWidth = Math.max(2, radius * 0.15);
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * (1.18 + Math.sin(state.time * 2.8) * 0.03), 0, TAU);
  ctx.stroke();

  const accretion = typeof ctx.createConicGradient === "function"
    ? ctx.createConicGradient(state.player.swirl, centerX, centerY)
    : ctx.createRadialGradient(centerX, centerY, radius * 0.2, centerX, centerY, radius * 1.2);
  accretion.addColorStop(0, "rgba(255, 111, 226, 0)");
  accretion.addColorStop(0.18, "rgba(255, 111, 226, 0.86)");
  accretion.addColorStop(0.42, "rgba(125, 241, 255, 0.92)");
  accretion.addColorStop(0.66, "rgba(255, 176, 84, 0.86)");
  accretion.addColorStop(0.9, "rgba(77, 230, 200, 0.2)");
  accretion.addColorStop(1, "rgba(255, 111, 226, 0)");
  ctx.strokeStyle = accretion;
  ctx.lineWidth = Math.max(5, radius * 0.35);
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.92, 0, TAU);
  ctx.stroke();

  const hole = ctx.createRadialGradient(centerX, centerY, radius * 0.05, centerX, centerY, radius);
  hole.addColorStop(0, "#000000");
  hole.addColorStop(0.7, "#01040b");
  hole.addColorStop(1, "rgba(9, 14, 30, 0.65)");
  ctx.fillStyle = hole;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.78, 0, TAU);
  ctx.fill();
}

function render() {
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  ctx.clearRect(0, 0, state.width, state.height);

  drawBackground();
  drawWorldGlow();

  const shakeX = (Math.random() - 0.5) * state.shake;
  const shakeY = (Math.random() - 0.5) * state.shake;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawParticles();
  drawEntities();
  drawPlayer();
  ctx.restore();

  if (state.flash > 0.01) {
    ctx.fillStyle = `rgba(125, 241, 255, ${state.flash * 0.08})`;
    ctx.fillRect(0, 0, state.width, state.height);
  }
}

function frame(now) {
  const seconds = now * 0.001;
  const dt = clamp(seconds - state.lastFrame || 0.016, 0.001, 0.033);
  state.lastFrame = seconds;
  state.time += dt;
  update(dt);
  render();
  window.requestAnimationFrame(frame);
}

canvas.addEventListener("mousemove", (event) => {
  state.pointerActive = true;
  state.pointerX = event.clientX;
  state.pointerY = event.clientY;
});

canvas.addEventListener("mouseleave", () => {
  state.pointerActive = false;
});

canvas.addEventListener("touchstart", (event) => {
  const touch = event.touches[0];
  if (!touch) {
    return;
  }
  state.pointerActive = true;
  state.pointerX = touch.clientX;
  state.pointerY = touch.clientY;
}, { passive: true });

canvas.addEventListener("touchmove", (event) => {
  const touch = event.touches[0];
  if (!touch) {
    return;
  }
  state.pointerActive = true;
  state.pointerX = touch.clientX;
  state.pointerY = touch.clientY;
}, { passive: true });

canvas.addEventListener("touchend", () => {
  state.pointerActive = false;
}, { passive: true });

window.addEventListener("keydown", (event) => {
  state.keys.add(event.code);
  if (event.code === "KeyR" && state.over) {
    resetState();
  }
});

window.addEventListener("keyup", (event) => {
  state.keys.delete(event.code);
});

window.addEventListener("resize", resize);

restartButton.addEventListener("click", resetState);

resize();
resetState();
window.requestAnimationFrame(frame);
