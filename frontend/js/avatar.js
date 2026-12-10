// Personagem FBX com esqueleto humano e animações do Male Locomotion Pack.
import * as THREE from "three";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";

const MODEL_URL = "/models/operador.fbx";
const ANIMATION_PATH = "/models/animations/";
const MODEL_HEIGHT = 1.85;
const ANIMATION_FILES = {
  idle: "idle.fbx",
  walk: "walking.fbx",
  run: "standard run.fbx",
  strafeLeft: "left strafe walking.fbx",
  strafeRight: "right strafe walking.fbx",
  jump: "jump.fbx",
};

const makeMaterial = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.82 });

export function createAvatar() {
  const root = new THREE.Group();
  const fallback = new THREE.Group();
  root.add(fallback);

  // Avatar provisório enquanto o modelo FBX carrega ou em caso de erro.
  const shirt = makeMaterial(0x315f91), pants = makeMaterial(0x26384e);
  const skin = makeMaterial(0xc99570), helmet = makeMaterial(0xf0c419);
  const legs = [], arms = [];
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.32), shirt);
  torso.position.y = 1.25; fallback.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skin);
  head.position.y = 1.78; fallback.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), helmet);
  cap.position.y = 1.83; fallback.add(cap);
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * 0.15, 0.91, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.48, 4, 8), pants);
    thigh.position.y = -0.29;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.29), makeMaterial(0x242424));
    boot.position.set(0, -0.58, 0.05); leg.add(thigh, boot); fallback.add(leg); legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(side * 0.36, 1.53, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.43, 4, 8), shirt);
    upper.position.y = -0.25;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), skin);
    hand.position.y = -0.55; arm.add(upper, hand); fallback.add(arm); arms.push(arm);
  }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.48, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.015; root.add(shadow);

  const loader = new FBXLoader();
  let mixer = null, currentAction = null, currentName = "", fallbackTime = 0, jumpWasDown = false;
  const actions = {};
  function loadFBX(url) {
    return new Promise((resolve, reject) => loader.load(url, resolve, undefined, reject));
  }
  function normalizeModel(object) {
    object.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = true; node.receiveShadow = true; node.frustumCulled = false;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) if (m) { if ("roughness" in m) m.roughness = 0.78; if ("metalness" in m) m.metalness = 0.05; }
    });
    object.updateMatrixWorld(true);
    let bounds = new THREE.Box3().setFromObject(object);
    const size = bounds.getSize(new THREE.Vector3());
    if (size.y > 0) object.scale.multiplyScalar(MODEL_HEIGHT / size.y);
    object.updateMatrixWorld(true);
    bounds = new THREE.Box3().setFromObject(object);
    const center = bounds.getCenter(new THREE.Vector3());
    object.position.x -= center.x; object.position.z -= center.z; object.position.y -= bounds.min.y;
  }
  function chooseAction(name) {
    const next = actions[name];
    if (!next || name === currentName) return;
    next.reset(); next.enabled = true; next.setEffectiveTimeScale(name === "run" ? 1.05 : (name === "jump" ? 1 : 0.88)); next.setEffectiveWeight(1);
    if (name === "jump") { next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = true; }
    else { next.setLoop(THREE.LoopRepeat, Infinity); next.clampWhenFinished = false; }
    next.fadeIn(0.2).play();
    if (currentAction) currentAction.fadeOut(0.2);
    currentAction = next; currentName = name;
  }
  async function loadAnimations() {
    await Promise.all(Object.entries(ANIMATION_FILES).map(async ([name, file]) => {
      try {
        const fbx = await loadFBX(ANIMATION_PATH + encodeURIComponent(file));
        if (!fbx.animations?.length) throw new Error("Nenhum clipe encontrado");
        const clip = fbx.animations[0].clone(); clip.name = name;
        // Remove deslocamento horizontal do quadril/raiz nos FBX de caminhada.
        // O deslocamento no mundo é controlado pelo controlador do jogador;
        // manter os dois ao mesmo tempo causa deslizes, saltos e travamentos.
        for (const track of clip.tracks) {
          if (!/\.(position)$/i.test(track.name) || !/(hips|root|armature)/i.test(track.name)) continue;
          const values = track.values;
          if (values.length < 3) continue;
          const firstX = values[0], firstZ = values[2];
          for (let i = 0; i + 2 < values.length; i += 3) {
            values[i] = firstX;
            values[i + 2] = firstZ;
          }
        }
        actions[name] = mixer.clipAction(clip);
        console.info(`Animação carregada: ${name}`);
      } catch (error) { console.warn(`Falha na animação ${file}:`, error); }
    }));
    chooseAction(actions.idle ? "idle" : "walk");
    console.info(`Animações disponíveis: ${Object.keys(actions).join(", ")}`);
  }

  loadFBX(MODEL_URL).then(async (fbx) => {
    normalizeModel(fbx); root.add(fbx); fallback.visible = false;
    mixer = new THREE.AnimationMixer(fbx);
    mixer.addEventListener("finished", (event) => {
      if (event.action === actions.jump) { currentAction = null; currentName = ""; }
    });
    await loadAnimations();
    console.info("Modelo Ch17 carregado com rig e animações.");
  }).catch((error) => console.error("Não foi possível carregar operador.fbx; mantendo avatar provisório.", error));

  return {
    object: root,
    update(dt, moving, running, direction = {}) {
      if (mixer) {
        const jumpStarted = Boolean(direction.jump) && !jumpWasDown;
        jumpWasDown = Boolean(direction.jump);
        let desired = currentName === "jump" ? "jump" : (jumpStarted && actions.jump ? "jump" : "idle");
        if (desired !== "jump" && moving) {
          if (running && actions.run) desired = "run";
          else if (Math.abs(direction.side || 0) > Math.abs(direction.forward || 0)) {
            desired = (direction.side < 0) ? "strafeLeft" : "strafeRight";
          } else desired = "walk";
        }
        if (!actions[desired]) desired = moving ? (actions.walk ? "walk" : "idle") : "idle";
        chooseAction(desired); mixer.update(dt);
      } else {
        fallbackTime += dt;
        const phase = fallbackTime * (running ? 11 : 7);
        const step = Math.sin(phase) * (moving ? (running ? 0.85 : 0.58) : 0);
        legs[0].rotation.x = THREE.MathUtils.damp(legs[0].rotation.x, step, 14, dt);
        legs[1].rotation.x = THREE.MathUtils.damp(legs[1].rotation.x, -step, 14, dt);
        arms[0].rotation.x = THREE.MathUtils.damp(arms[0].rotation.x, -step * 0.75, 14, dt);
        arms[1].rotation.x = THREE.MathUtils.damp(arms[1].rotation.x, step * 0.75, 14, dt);
        torso.position.y = THREE.MathUtils.damp(torso.position.y, 1.25 + (moving ? Math.abs(Math.cos(phase * 2)) * 0.035 : 0), 12, dt);
      }
    },
  };
}
