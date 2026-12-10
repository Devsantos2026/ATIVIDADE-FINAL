// Sala do estoque: piso de madeira, teto com luminárias, prateleiras e caixas dos itens.
import * as THREE from "three";

export const ROOM = { halfW: 22, halfD: 17, height: 7 };
export const SHELF = { hx: 3.3, hz: 0.85, width: 6.4, depth: 1.4, height: 4.5 };
const LEVEL_Y = [0.15, 1.6, 3.05]; // topo de cada tábua
const COLS_X = [-2.4, -0.8, 0.8, 2.4];

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

function floorTexture() {
  // Concreto industrial com variação discreta, sem aparência de piso de madeira.
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#777b7c";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 950; i++) {
      const x = (i * 73) % w, y = (i * 137) % h;
      const shade = 95 + ((i * 29) % 45);
      g.fillStyle = `rgba(${shade},${shade},${shade},0.16)`;
      g.fillRect(x, y, 2 + (i % 4), 2 + (i % 3));
    }
    g.strokeStyle = "rgba(35,40,42,.18)";
    g.lineWidth = 2;
    for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  }, [11, 8.5]);
}

function ceilingTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#343b40";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#59636a";
    g.lineWidth = 5;
    for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  }, [11, 8.5]);
}

function addFloorLine(scene, x1, z1, x2, z2, color = 0xe6b84b, width = 0.075, y = 0.025) {
  const length = Math.hypot(x2 - x1, z2 - z1);
  const line = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.012, length),
    new THREE.MeshBasicMaterial({ color })
  );
  line.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  line.rotation.y = Math.atan2(x2 - x1, z2 - z1);
  scene.add(line);
  return line;
}

function addPillar(scene, x, z, height) {
  const concrete = new THREE.MeshStandardMaterial({ color: 0x596168, roughness: 0.88 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xe0a52f, roughness: 0.65 });
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.48, height, 0.48), concrete);
  pillar.position.set(x, height / 2, z);
  pillar.castShadow = true; pillar.receiveShadow = true;
  scene.add(pillar);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.62), baseMat);
  base.position.set(x, 0.21, z);
  scene.add(base);
}

function labelTexture(lines, bg = "#f4ead8", fg = "#2b2014", w = 256, h = 128) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(0,0,0,.35)";
    g.lineWidth = 6;
    g.strokeRect(0, 0, w, h);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    lines.forEach((ln, i) => {
      g.font = `${ln.bold ? "700" : "500"} ${ln.size}px system-ui, sans-serif`;
      let txt = ln.text;
      while (g.measureText(txt).width > w - 20 && txt.length > 3) txt = txt.slice(0, -2);
      if (txt !== ln.text) txt += "…";
      g.fillText(txt, w / 2, ln.y);
    });
  });
}

function hashHue(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h % 360;
}

function disposeGroup(group) {
  for (const child of [...group.children]) {
    group.remove(child);
    child.traverse?.((o) => {
      o.geometry?.dispose?.();
      const m = o.material;
      if (m) {
        m.map?.dispose?.();
        m.dispose?.();
      }
    });
  }
}

export function buildRoom(scene) {
  const { halfW, halfD, height } = ROOM;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(halfW * 2, halfD * 2),
    new THREE.MeshStandardMaterial({ map: floorTexture(), color: 0xd6d8d8, roughness: 0.92 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(halfW * 2, halfD * 2),
    new THREE.MeshStandardMaterial({ map: ceilingTexture(), roughness: 0.94, side: THREE.DoubleSide })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = height;
  scene.add(ceiling);

  // Paredes de galpão com faixa inferior de proteção e estrutura metálica.
  const wallMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide });
  const walls = [
    [halfW * 2, [0, height / 2, -halfD], 0, 0x68747a],
    [halfW * 2, [0, height / 2, halfD], 0, 0x566168],
    [halfD * 2, [-halfW, height / 2, 0], Math.PI / 2, 0x657178],
    [halfD * 2, [halfW, height / 2, 0], Math.PI / 2, 0x566168],
  ];
  for (const [w, pos, ry, color] of walls) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(w, height), wallMat(color));
    wall.position.set(...pos); wall.rotation.y = ry; wall.receiveShadow = true; scene.add(wall);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w, 0.72, 0.12), wallMat(0x303a40));
    stripe.position.set(pos[0], 0.36, pos[2]);
    if (Math.abs(ry) > 0.1) stripe.rotation.y = ry;
    scene.add(stripe);
  }

  // Colunas estruturais posicionadas junto às paredes, fora das rotas de circulação.
  for (const x of [-20.8, 20.8]) for (const z of [-15.8, 0, 15.8]) addPillar(scene, x, z, height);

  // Faixas amarelas delimitam corredores e áreas de segurança sem bloquear o avatar.
  for (const x of [-16, -8, 0, 8, 16]) {
    addFloorLine(scene, x, -15.2, x, 15.2, 0xe5b63f, 0.055, 0.018);
  }
  // Corredor central de circulação e área de recebimento/expedição.
  addFloorLine(scene, -20, -1, 20, -1, 0xf0c24d, 0.09, 0.02);
  addFloorLine(scene, -20, 1, 20, 1, 0xf0c24d, 0.09, 0.02);
  const zoneMat = new THREE.MeshBasicMaterial({ color: 0x3e9b91, transparent: true, opacity: 0.12, side: THREE.DoubleSide });
  const receiving = new THREE.Mesh(new THREE.PlaneGeometry(7, 4), zoneMat);
  receiving.rotation.x = -Math.PI / 2; receiving.position.set(-17, 0.014, 9); scene.add(receiving);
  const dispatch = receiving.clone(); dispatch.position.set(17, 0.014, 9); scene.add(dispatch);

  // Portão de carga ao fundo: moldura, folhas e sinalização.
  const doorFrame = new THREE.MeshStandardMaterial({ color: 0x26343b, metalness: 0.45, roughness: 0.65 });
  const doorPanel = new THREE.MeshStandardMaterial({ color: 0x9aa5aa, metalness: 0.25, roughness: 0.7 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(7, 4.7, 0.22), doorPanel);
  door.position.set(0, 2.35, -16.82); scene.add(door);
  for (const x of [-3.65, 3.65]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.1, 0.35), doorFrame);
    post.position.set(x, 2.55, -16.7); scene.add(post);
  }
  const header = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.28, 0.35), doorFrame);
  header.position.set(0, 4.95, -16.7); scene.add(header);
  for (let y = 0.55; y < 4.5; y += 0.55) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.035, 0.24), doorFrame);
    seam.position.set(0, y, -16.68); scene.add(seam);
  }

  // Luminárias lineares e vigas aparentes de um centro de distribuição.
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x39444a, metalness: 0.55, roughness: 0.6 });
  for (const z of [-13, -5, 5, 13]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 - 1, 0.16, 0.18), beamMat);
    beam.position.set(0, height - 0.35, z); scene.add(beam);
  }
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeaf4ff, emissiveIntensity: 1.8 });
  for (const x of [-14, -7, 0, 7, 14]) {
    for (const z of [-11, -3, 5, 12]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.42), lightMat);
      bar.position.set(x, height - 0.2, z); scene.add(bar);
    }
  }

  // Paletes e caixas de apoio junto às zonas de recebimento, sem invadir os corredores.
  const palletMat = new THREE.MeshStandardMaterial({ color: 0x987047, roughness: 0.9 });
  const cartonMat = new THREE.MeshStandardMaterial({ color: 0xb78a55, roughness: 0.95 });
  for (const x of [-18, 18]) {
    for (const z of [6.5, 11.5]) {
      const pallet = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 1.35), palletMat);
      pallet.position.set(x, 0.08, z); scene.add(pallet);
      for (const dx of [-0.65, 0, 0.65]) {
        const carton = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.58), cartonMat);
        carton.position.set(x + dx, 0.6, z); carton.castShadow = true; scene.add(carton);
      }
    }
  }
}

// Computador industrial fixado na parede lateral, acessível pelo jogador.
export function buildControlTerminal() {
  const group=new THREE.Group(); group.position.set(-21.35,0,-7.2);
  const dark=new THREE.MeshStandardMaterial({color:0x202a30,metalness:0.55,roughness:0.38});
  const frame=new THREE.MeshStandardMaterial({color:0x59666c,metalness:0.72,roughness:0.3});
  const screenMat=new THREE.MeshStandardMaterial({color:0x102a36,emissive:0x167ca0,emissiveIntensity:0.75,roughness:0.25});
  const body=new THREE.Mesh(new THREE.BoxGeometry(0.42,1.05,1.25),dark); body.position.set(0,1.55,0); group.add(body);
  const bezel=new THREE.Mesh(new THREE.BoxGeometry(0.10,0.68,0.92),frame); bezel.position.set(0.25,1.67,0); group.add(bezel);
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(0.82,0.58),screenMat); screen.rotation.y=Math.PI/2; screen.position.set(0.307,1.69,0); group.add(screen);
  const keyboard=new THREE.Mesh(new THREE.BoxGeometry(0.72,0.055,0.42),frame); keyboard.position.set(0.43,1.20,0.12); keyboard.rotation.z=-0.12; group.add(keyboard);
  for(let i=0;i<4;i++){const key=new THREE.Mesh(new THREE.BoxGeometry(0.045,0.018,0.045),dark);key.position.set(0.47,1.24,-0.02+i*0.09);group.add(key);}
  const led=new THREE.Mesh(new THREE.SphereGeometry(0.055,12,8),new THREE.MeshStandardMaterial({color:0x48e08b,emissive:0x16a65a,emissiveIntensity:1.2}));led.position.set(0.27,1.12,-0.47);group.add(led);
  const c=document.createElement("canvas");c.width=512;c.height=128;const ctx=c.getContext("2d");ctx.fillStyle="#14232a";ctx.fillRect(0,0,512,128);ctx.fillStyle="#f4c542";ctx.font="bold 42px Arial";ctx.textAlign="center";ctx.fillText("CENTRAL DE ESTOQUE",256,80);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Mesh(new THREE.PlaneGeometry(1.45,0.36),new THREE.MeshBasicMaterial({map:tex}));label.rotation.y=Math.PI/2;label.position.set(0.31,2.32,0);group.add(label);
  group.userData.isControlTerminal=true;return group;
}

// Cria o objeto 3D de uma prateleira (estrutura fixa + grupo dinâmico de caixas).
export function buildShelf(data) {
  const g = new THREE.Group();
  g.position.set(data.pos_x, 0, data.pos_z);
  g.rotation.y = data.rotation;

  const wood = new THREE.MeshStandardMaterial({ color: 0xb98652, roughness: 0.8 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x8a7258, roughness: 0.5, metalness: 0.3 });
  const { width, depth, height } = SHELF;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, height, 0.12), steel);
      post.position.set(sx * (width / 2 - 0.06), height / 2, sz * (depth / 2 - 0.06));
      g.add(post);
    }
  }
  for (const y of [...LEVEL_Y.map((v) => v - 0.05), height - 0.05]) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.1, depth), wood);
    plank.position.set(0, y, 0);
    g.add(plank);
  }

  // placa de identificação nos dois lados
  const tex = labelTexture(
    [{ text: data.code, size: 54, bold: true, y: 44 }, { text: data.name, size: 30, y: 98 }],
    "#ffc928",
    "#1a1409"
  );
  const signMat = new THREE.MeshBasicMaterial({ map: tex });
  for (const side of [1, -1]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), signMat);
    sign.position.set(0, height + 0.85, side * 0.1);
    if (side < 0) sign.rotation.y = Math.PI;
    g.add(sign);
  }

  // zona de interação no chão (anel)
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.1, 40),
    new THREE.MeshBasicMaterial({ color: 0xffc928, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.03, 2.1);
  g.add(ring);

  const itemsGroup = new THREE.Group();
  g.add(itemsGroup);
  g.userData = { itemsGroup, ring, id: data.id };
  fillItems(itemsGroup, data.items);
  g.traverse((node) => {
    if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; }
  });
  return g;
}

function fillItems(itemsGroup, items) {
  for (const it of items) {
    const level = Math.floor(it.slot / 4);
    const col = it.slot % 4;
    const h = 0.7 + Math.min(0.4, Math.log10(Math.max(1, it.quantity)) * 0.2);
    const hue = hashHue(it.name);
    const empty = it.quantity === 0;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, h, 0.95),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(hue / 360, empty ? 0.1 : 0.55, empty ? 0.35 : 0.5),
        roughness: 0.7,
      })
    );
    box.position.set(COLS_X[col], LEVEL_Y[level] + h / 2, 0);
    box.castShadow = true; box.receiveShadow = true;
    itemsGroup.add(box);

    const tex = labelTexture(
      [{ text: it.name, size: 26, bold: true, y: 36 }, { text: `${it.quantity} un.`, size: 40, bold: true, y: 88 }],
      empty ? "#f2c9c3" : "#f4ead8",
      empty ? "#7a1d12" : "#2b2014"
    );
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.52), new THREE.MeshBasicMaterial({ map: tex }));
    label.position.set(COLS_X[col], LEVEL_Y[level] + h / 2, 0.48);
    itemsGroup.add(label);
  }
}

export function refreshShelfItems(shelfObj, items) {
  disposeGroup(shelfObj.userData.itemsGroup);
  fillItems(shelfObj.userData.itemsGroup, items);
}

// Coordenadas do ponto no referencial local da prateleira (para colisão/interação).
export function toShelfLocal(data, x, z) {
  const dx = x - data.pos_x;
  const dz = z - data.pos_z;
  const c = Math.cos(data.rotation);
  const s = Math.sin(data.rotation);
  return { lx: dx * c - dz * s, lz: dx * s + dz * c };
}
