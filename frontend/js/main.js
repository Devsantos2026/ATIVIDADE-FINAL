// Controlador principal: cena Three.js, controles de teclado, câmera e integração com a API.
import * as THREE from "three";
import { api } from "./api.js";
import { createAvatar } from "./avatar.js";
import { ROOM, SHELF, buildRoom, buildShelf, buildControlTerminal, refreshShelfItems, toShelfLocal } from "./warehouse.js";
import * as ui from "./ui.js";

// ---------- cena ----------
const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x879399);
scene.fog = new THREE.Fog(0x879399, 38, 78);

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);

scene.add(new THREE.AmbientLight(0xffffff, 0.48));
scene.add(new THREE.HemisphereLight(0xe8f4ff, 0x59636a, 0.85));
const sun = new THREE.DirectionalLight(0xfff2dc, 1.35);
sun.position.set(-10, 18, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -28; sun.shadow.camera.right = 28;
sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -24;
sun.shadow.bias = -0.0002;
scene.add(sun);

buildRoom(scene);
const controlTerminal = buildControlTerminal();
scene.add(controlTerminal);

const avatar = createAvatar();
avatar.object.position.set(0, 0, 0);
scene.add(avatar.object);

// ---------- estado ----------
let shelves = []; // dados vindos da API
const shelfObjs = new Map(); // id -> Group 3D
let nearShelf = null;
let openShelfId = null;
let nearTerminal = false;

async function loadAll() {
  shelves = await api.shelves();
  for (const s of shelves) {
    let obj = shelfObjs.get(s.id);
    if (!obj) {
      obj = buildShelf(s);
      shelfObjs.set(s.id, obj);
      scene.add(obj);
    } else {
      refreshShelfItems(obj, s.items);
    }
  }
  ui.renderSummary(await api.summary());
  if (openShelfId) ui.renderShelfPanel(shelves.find((s) => s.id === openShelfId));
}

// Executa uma ação da API, recarrega os dados e mostra o resultado.
async function act(fn, okMsg) {
  try {
    await fn();
    await loadAll();
    if (okMsg) ui.toast(okMsg);
    return true;
  } catch (err) {
    ui.toast(err.message, true);
    return false;
  }
}

ui.bindUI({
  onAdd: async (data) => {
    const ok = await act(() => api.createItem({ shelf_id: openShelfId, ...data }), "Item adicionado!");
    if (ok) ui.resetAddForm();
  },
  onMove: (id, kind, qty, price) =>
    act(() => api.move(id, kind, qty, price), kind === "entrada" ? "Entrada registrada." : "Saída registrada."),
  onRemove: (id) => {
    if (confirm("Remover este item da prateleira?")) act(() => api.removeItem(id), "Item removido.");
  },
  onCloseShelf: closeShelf,
  onOpenDash: openDash,
  onRefreshDash: openDash,
});

function openShelf(shelf) {
  openShelfId = shelf.id;
  keys.clear();
  ui.setPrompt(null);
  ui.renderShelfPanel(shelf);
}
function closeShelf() {
  openShelfId = null;
  ui.closeShelfPanel();
}
async function openDash() {
  try {
    const [summary, moves] = await Promise.all([api.summary(), api.movements(40)]);
    keys.clear();
    ui.renderDashboard(summary, moves);
  } catch (err) {
    ui.toast(err.message, true);
  }
}

// ---------- teclado ----------
const keys = new Set();
const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
const MOVE_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "q", "r", "shift", " "]);

addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "escape") {
    if (ui.isDashOpen()) ui.closeDashboard();
    else closeShelf();
    return;
  }
  if (typing() || ui.isDashOpen()) return;
  if (k === "e" && !e.repeat) {
    if (openShelfId) return;
    if (nearTerminal) { openDash(); return; }
    if (nearShelf) openShelf(nearShelf);
    return;
  }
  if (openShelfId) return;
  if (MOVE_KEYS.has(k)) {
    keys.add(k);
    if (k.startsWith("arrow") || k === " ") e.preventDefault();
  }
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
addEventListener("blur", () => keys.clear());

// ---------- câmera: órbita pelo mouse ----------
let camYaw = 0;
let camPitch = 0.20;
let camDist = 6.5;
let cameraSensitivity = 0.006;
let invertCameraY = false;
let draggingCamera = false;
let lastPointerX = 0;
let lastPointerY = 0;
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== 2 || openShelfId || ui.isDashOpen()) return;
  draggingCamera = true; lastPointerX = e.clientX; lastPointerY = e.clientY;
  canvas.setPointerCapture?.(e.pointerId); canvas.classList.add("camera-dragging"); e.preventDefault();
});
canvas.addEventListener("pointermove", (e) => {
  if (!draggingCamera) return;
  const dx=e.clientX-lastPointerX, dy=e.clientY-lastPointerY;
  lastPointerX=e.clientX; lastPointerY=e.clientY;
  camYaw -= dx*cameraSensitivity;
  camPitch = THREE.MathUtils.clamp(camPitch + dy*cameraSensitivity*0.58*(invertCameraY ? -1 : 1), -0.12, 0.72);
});
function stopCameraDrag(){ draggingCamera=false; canvas.classList.remove("camera-dragging"); }
canvas.addEventListener("pointerup", stopCameraDrag);
canvas.addEventListener("pointercancel", stopCameraDrag);
addEventListener("blur", stopCameraDrag);
canvas.addEventListener("wheel", (e) => {
  camDist=THREE.MathUtils.clamp(camDist+Math.sign(e.deltaY)*0.55,3.8,11); e.preventDefault();
},{passive:false});

const camPos = new THREE.Vector3(0, 6, 9);
const camLook = new THREE.Vector3(0, 1.4, 0);
let viewShift = 0; // desloca a cena para a esquerda quando o painel está aberto

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

function updateCamera(dt) {
  const p = avatar.object.position;
  let wantPos, wantLook;
  const open = openShelfId && shelves.find((s) => s.id === openShelfId);
  if (open) {
    // enquadra a prateleira aberta de frente
    const fx = Math.sin(open.rotation), fz = Math.cos(open.rotation);
    wantPos = new THREE.Vector3(open.pos_x + fx * 8.5, 3.4, open.pos_z + fz * 8.5);
    wantLook = new THREE.Vector3(open.pos_x, 2.1, open.pos_z);
  } else {
    const horizontal = Math.cos(camPitch) * camDist;
    wantPos = new THREE.Vector3(p.x + Math.sin(camYaw) * horizontal, 1.55 + camDist * (0.22 + Math.sin(camPitch) * 0.62), p.z + Math.cos(camYaw) * horizontal);
    wantPos.x = THREE.MathUtils.clamp(wantPos.x, -ROOM.halfW + 0.6, ROOM.halfW - 0.6);
    wantPos.z = THREE.MathUtils.clamp(wantPos.z, -ROOM.halfD + 0.6, ROOM.halfD - 0.6);
    wantLook = new THREE.Vector3(p.x, 1.15, p.z);
  }
  const k = 1 - Math.exp(-6 * dt);
  camPos.lerp(wantPos, k);
  camLook.lerp(wantLook, k);
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  const wantShift = open ? Math.min(220, innerWidth * 0.2) : 0;
  viewShift += (wantShift - viewShift) * k;
  if (Math.abs(viewShift) > 0.5) camera.setViewOffset(innerWidth, innerHeight, viewShift, 0, innerWidth, innerHeight);
  else camera.clearViewOffset();
}

// ---------- movimento e colisão ----------
// O personagem usa uma cápsula aproximada por um círculo no chão (1 unidade = 1 metro).
const PLAYER_RADIUS = 0.34;
const playerVelocity = new THREE.Vector2();
const WALK_SPEED = 2.55;
const RUN_SPEED = 4.35;
const WALK_ACCELERATION = 10.5;
const RUN_ACCELERATION = 12.5;
const BRAKE_ACCELERATION = 17.5;

function circleHitsRect(x, z, cx, cz, halfX, halfZ, radius) {
  const dx = Math.max(Math.abs(x - cx) - halfX, 0);
  const dz = Math.max(Math.abs(z - cz) - halfZ, 0);
  return dx * dx + dz * dz < radius * radius;
}

function blocked(x, z) {
  // Limites internos das paredes, com margem para o corpo e os pés.
  if (Math.abs(x) > ROOM.halfW - PLAYER_RADIUS - 0.16 ||
      Math.abs(z) > ROOM.halfD - PLAYER_RADIUS - 0.16) return true;

  // Colisão arredondada com prateleiras: evita a caixa excessiva nos cantos,
  // que antes fazia o operador parar mesmo havendo espaço para contornar.
  for (const shelf of shelves) {
    const { lx, lz } = toShelfLocal(shelf, x, z);
    const dx = Math.max(Math.abs(lx) - SHELF.hx, 0);
    const dz = Math.max(Math.abs(lz) - SHELF.hz, 0);
    if (dx * dx + dz * dz < PLAYER_RADIUS * PLAYER_RADIUS) return true;
  }

  // Colunas e bases estruturais.
  for (const px of [-20.8, 20.8]) {
    for (const pz of [-15.8, 0, 15.8]) {
      if (Math.hypot(x - px, z - pz) < PLAYER_RADIUS + 0.38) return true;
    }
  }

  // Paletes e caixas das áreas de recebimento/expedição.
  for (const px of [-18, 18]) {
    for (const pz of [6.5, 11.5]) {
      if (circleHitsRect(x, z, px, pz, 1.05, 0.68, PLAYER_RADIUS)) return true;
    }
  }
  return false;
}

function approachVector(current, target, maxDelta) {
  const dx = target.x - current.x;
  const dz = target.y - current.y;
  const distance = Math.hypot(dx, dz);
  if (distance <= maxDelta || distance === 0) {
    current.set(target.x, target.y);
  } else {
    current.x += dx / distance * maxDelta;
    current.y += dz / distance * maxDelta;
  }
}

function moveWithCollision(dx, dz) {
  const p = avatar.object.position;
  // Subpassos impedem atravessar obstáculos quando o FPS cai ou correndo.
  const distance = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(distance / 0.075));
  const sx = dx / steps;
  const sz = dz / steps;
  for (let i = 0; i < steps; i++) {
    const nextX = p.x + sx;
    if (!blocked(nextX, p.z)) p.x = nextX;
    else playerVelocity.x = 0;

    const nextZ = p.z + sz;
    if (!blocked(p.x, nextZ)) p.z = nextZ;
    else playerVelocity.y = 0;
  }
}

function updatePlayer(dt) {
  if (openShelfId || ui.isDashOpen()) {
    playerVelocity.set(0, 0);
    return avatar.update(dt, false, false);
  }

  if (keys.has("q")) camYaw += 1.8 * dt;
  if (keys.has("r")) camYaw -= 1.8 * dt;

  let f = 0, side = 0;
  if (keys.has("w") || keys.has("arrowup")) f += 1;
  if (keys.has("s") || keys.has("arrowdown")) f -= 1;
  if (keys.has("d") || keys.has("arrowright")) side += 1;
  if (keys.has("a") || keys.has("arrowleft")) side -= 1;

  const hasInput = f !== 0 || side !== 0;
  const runningInput = keys.has("shift");
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
  const rightX = -fz, rightZ = fx;
  const inputLength = Math.hypot(f, side) || 1;
  const worldX = (fx * f + rightX * side) / inputLength;
  const worldZ = (fz * f + rightZ * side) / inputLength;
  const speed = runningInput ? RUN_SPEED : WALK_SPEED;
  const targetVelocity = new THREE.Vector2(
    hasInput ? worldX * speed : 0,
    hasInput ? worldZ * speed : 0
  );

  // Aceleração e frenagem progressivas, em vez de iniciar/parar instantaneamente.
  const accel = hasInput
    ? (runningInput ? RUN_ACCELERATION : WALK_ACCELERATION)
    : BRAKE_ACCELERATION;
  approachVector(playerVelocity, targetVelocity, accel * dt);
  if (!hasInput && playerVelocity.length() < 0.045) playerVelocity.set(0, 0);

  moveWithCollision(playerVelocity.x * dt, playerVelocity.y * dt);

  const actualSpeed = playerVelocity.length();
  const moving = actualSpeed > 0.12;
  const running = actualSpeed > WALK_SPEED + 0.45;

  if (moving) {
    // Gira o corpo gradualmente para acompanhar a direção real, sem trancos.
    const targetYaw = Math.atan2(playerVelocity.x, playerVelocity.y);
    let diff = targetYaw - avatar.object.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    avatar.object.rotation.y += diff * (1 - Math.exp(-10 * dt));
  }

  // Converte a velocidade real para os eixos locais da câmera para escolher
  // a animação correta inclusive durante a desaceleração.
  const animForward = playerVelocity.x * fx + playerVelocity.y * fz;
  const animSide = playerVelocity.x * rightX + playerVelocity.y * rightZ;
  const animMagnitude = actualSpeed || 1;
  avatar.update(dt, moving, running, {
    forward: animForward / animMagnitude,
    side: animSide / animMagnitude,
    jump: keys.has(" "),
  });
}

function updateInteraction(time) {
  const p = avatar.object.position;
  let best = null, bestD = Infinity;
  for (const s of shelves) {
    const { lx, lz } = toShelfLocal(s, p.x, p.z);
    const dx = Math.max(0, Math.abs(lx) - SHELF.hx);
    const dz = Math.max(0, Math.abs(lz) - SHELF.hz);
    const d = Math.hypot(dx, dz);
    if (d < 1.65 && d < bestD) { best = s; bestD = d; }
  }
  nearShelf = best;
  const terminalPos = controlTerminal.position;
  nearTerminal = Math.hypot(p.x-terminalPos.x,p.z-terminalPos.z)<2.35;
  for (const [id, obj] of shelfObjs) {
    const near = best && best.id === id;
    obj.userData.ring.material.opacity = near ? 0.65 + Math.sin(time * 5) * 0.25 : 0.3;
  }
  if (!openShelfId && !ui.isDashOpen()) {
    ui.setPrompt(nearTerminal ? "Pressione E para acessar o computador de controle do estoque" : best ? `Pressione E para abrir a prateleira ${best.code} — ${best.name}` : null);
  }
}

// ---------- loop ----------
const clock = new THREE.Clock();
let gameStarted = false;
window.addEventListener("pronto:game-start", () => {
  if (gameStarted) return;
  gameStarted = true;
  clock.start();
  frame();
});
window.addEventListener("pronto:settings", (event) => {
  const settings = event.detail || {};
  cameraSensitivity = (Number(settings.sensitivity) || 6) / 1000;
  invertCameraY = Boolean(settings.invertY);
  const ratio = settings.quality === "low" ? 0.85 : settings.quality === "high" ? Math.min(devicePixelRatio, 2) : Math.min(devicePixelRatio, 1.35);
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight, false);
});
function frame() {
  if (!gameStarted) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  updatePlayer(dt);
  updateInteraction(clock.elapsedTime);
  updateCamera(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

loadAll()
  .then(() => {
    document.getElementById("loading").remove();
    camPos.set(0, 5.5, 8.5);
  })
  .catch((err) => {
    document.getElementById("loading").textContent = "Erro ao carregar o estoque: " + err.message;
  });
