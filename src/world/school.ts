import * as THREE from "three";
import type { RoomId } from "../game/schedule";
import { ROOM_LABEL } from "../game/schedule";

export interface Box { x0: number; x1: number; z0: number; z1: number }
export interface Seat { x: number; z: number; rot: number; y: number; table?: string }
export interface Room { id: RoomId; x0: number; x1: number; z0: number; z1: number; door: { x: number; z: number }; seats: Seat[]; teacherSpot: { x: number; z: number; rot: number } }
export interface CafTable { id: string; x: number; z: number; seats: Seat[] }
export interface CutWall { obj: THREE.Object3D; z: number; baseY: number; hide?: boolean }

export interface School {
  colliders: Box[];
  rooms: Record<RoomId, Room>;
  tables: CafTable[];
  cutWalls: CutWall[];
  hallSpots: { x: number; z: number }[];
  spawn: { x: number; z: number };
}

const WALL_H = 2.7;
const T = 0.2;

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

function noise(g: CanvasRenderingContext2D, w: number, h: number, a: number) {
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * a;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

const tileTex = (a: string, b: string, rep: [number, number]) =>
  canvasTex(256, 256, (g) => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        g.fillStyle = (x + y) % 2 ? a : b;
        g.fillRect(x * 64, y * 64, 64, 64);
      }
    noise(g, 256, 256, 14);
    g.strokeStyle = "rgba(0,0,0,0.12)";
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke();
    }
  }, rep);

const terrazzoTex = (rep: [number, number]) =>
  canvasTex(256, 256, (g) => {
    g.fillStyle = "#d9d0bf"; g.fillRect(0, 0, 256, 256);
    const cols = ["#8a7f70", "#b5a58c", "#f2ede2", "#6f6a62", "#a8473a"];
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = cols[i % cols.length];
      g.globalAlpha = 0.5 + Math.random() * 0.5;
      g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
    g.globalAlpha = 1;
    noise(g, 256, 256, 10);
  }, rep);

const woodTex = (rep: [number, number]) =>
  canvasTex(512, 512, (g) => {
    for (let i = 0; i < 16; i++) {
      const l = 150 + Math.random() * 30;
      g.fillStyle = `rgb(${l + 40},${l},${l - 50})`;
      g.fillRect(0, i * 32, 512, 32);
      g.fillStyle = "rgba(60,30,10,0.25)";
      g.fillRect(0, i * 32, 512, 1.5);
      g.fillRect(((i * 137) % 512), i * 32, 1.5, 32);
    }
    noise(g, 512, 512, 18);
  }, rep);

const lockerTex = () =>
  canvasTex(128, 256, (g) => {
    g.fillStyle = "#2f5d9a"; g.fillRect(0, 0, 128, 256);
    g.strokeStyle = "#1c3b66"; g.lineWidth = 4; g.strokeRect(2, 2, 124, 252);
    g.fillStyle = "#1c3b66";
    for (let i = 0; i < 5; i++) g.fillRect(34, 24 + i * 9, 60, 4);
    g.fillStyle = "#c8ccd4"; g.fillRect(100, 120, 10, 30);
    noise(g, 128, 256, 10);
  });

function signTex(text: string) {
  return canvasTex(512, 96, (g) => {
    g.fillStyle = "#1d2a3a"; g.fillRect(0, 0, 512, 96);
    g.fillStyle = "#f4efe2"; g.font = "bold 40px Helvetica, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, 256, 50);
  });
}

export function buildSchool(scene: THREE.Scene): School {
  const colliders: Box[] = [];
  const cutWalls: CutWall[] = [];
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.95 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x5b6b7c, roughness: 0.8 });

  const add = (o: THREE.Object3D) => (scene.add(o), o);
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, cast = true) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    o.castShadow = cast;
    o.receiveShadow = true;
    return add(o) as THREE.Mesh;
  };
  const solid = (x0: number, x1: number, z0: number, z1: number) => colliders.push({ x0, x1, z0, z1 });

  const hwall = (z: number, x0: number, x1: number, gaps: [number, number][] = []) => {
    let cur = x0;
    const segs: [number, number][] = [];
    for (const [g0, g1] of [...gaps].sort((a, b) => a[0] - b[0])) {
      if (g0 > cur) segs.push([cur, g0]);
      cur = g1;
    }
    if (cur < x1) segs.push([cur, x1]);
    for (const [a, b] of segs) {
      const m = box(b - a, WALL_H, T, wallMat, (a + b) / 2, WALL_H / 2, z);
      m.geometry.translate(0, 0, 0);
      cutWalls.push({ obj: m, z, baseY: WALL_H / 2 });
      box(b - a, 0.12, T + 0.02, trimMat, (a + b) / 2, 0.06, z, false);
      solid(a, b, z - T / 2, z + T / 2);
    }
  };
  const vwall = (x: number, z0: number, z1: number, gaps: [number, number][] = []) => {
    let cur = z0;
    const segs: [number, number][] = [];
    for (const [g0, g1] of gaps) {
      if (g0 > cur) segs.push([cur, g0]);
      cur = g1;
    }
    if (cur < z1) segs.push([cur, z1]);
    for (const [a, b] of segs) {
      box(T, WALL_H, b - a, wallMat, x, WALL_H / 2, (a + b) / 2);
      solid(x - T / 2, x + T / 2, a, b);
    }
  };
  const floor = (x0: number, x1: number, z0: number, z1: number, tex: THREE.Texture, rough = 0.6) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ map: tex, roughness: rough }));
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    m.receiveShadow = true;
    add(m);
  };

  // Ground outside
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x5d7a45, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  add(ground);

  floor(-32, 32, -3, 3, tileTex("#d9d4c7", "#c9c2b2", [16, 1.5]), 0.35);
  floor(-32, 0, -15, -3, tileTex("#cfc9bb", "#d8d2c4", [8, 3]));
  floor(0, 16, -15, -3, tileTex("#e2e2de", "#bfc3c6", [4, 3]));
  floor(16, 32, -15, -3, woodTex([2, 2]));
  floor(-32, -20, 3, 15, terrazzoTex([4, 4]), 0.25);
  floor(-20, -6, 3, 15, tileTex("#d8d0c0", "#c2b8a6", [3.5, 3]));
  floor(-6, 14, 3, 15, woodTex([3, 2]), 0.35);
  floor(14, 32, 3, 15, tileTex("#e8e1cf", "#9fb6a5", [4.5, 3]));

  // Outer walls
  hwall(-15, -32, 32);
  hwall(15, -32, 32, [[-28, -24]]);
  vwall(-32, -15, 15);
  vwall(32, -15, 15);
  // Hallway walls with doors
  const northDoors: [number, number][] = [[-25.2, -22.8], [-9.2, -6.8], [6.8, 9.2], [22.8, 25.2]];
  hwall(-3, -32, 32, northDoors);
  hwall(3, -32, 32, [[-32, -20], [-14.2, -11.8], [2.8, 5.2], [21.8, 24.2]]);
  for (const x of [-16, 0, 16]) vwall(x, -15, -3);
  for (const x of [-20, -6, 14]) vwall(x, 3, 15);

  // Lockers along the hallway
  const lt = lockerTex();
  const lockerMat = new THREE.MeshStandardMaterial({ map: lt, roughness: 0.45, metalness: 0.3 });
  const lockerRun = (x0: number, x1: number, z: number, face: number) => {
    for (let x = x0; x < x1 - 0.5; x += 0.62) {
      const l = box(0.6, 1.9, 0.45, lockerMat, x + 0.31, 0.95, z + face * 0.23);
      cutWalls.push({ obj: l, z: -3, baseY: 0.95 });
    }
    solid(x0, x1, Math.min(z, z + face * 0.46), Math.max(z, z + face * 0.46));
  };
  for (const [a, b] of [[-31.8, -25.6], [-22.4, -16.4], [-15.6, -9.6], [-6.4, -0.4], [0.4, 6.4], [9.6, 15.6], [16.4, 22.4], [25.6, 31.8]]) lockerRun(a, b, -3.1, 1);

  // Windows on outer walls
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfd9ee, emissive: 0x6d93b5, emissiveIntensity: 0.35, roughness: 0.1, metalness: 0.2 });
  for (let x = -30; x <= 30; x += 4) box(2.2, 1.2, 0.05, glass, x, 1.7, -14.88, false);

  // Door signs
  const rooms = {} as Record<RoomId, Room>;
  const mkRoom = (id: RoomId, x0: number, x1: number, z0: number, z1: number, doorX: number, doorZ: number) => {
    const north = z1 <= -3;
    const seats: Seat[] = [];
    const front = north ? z0 + 2.2 : z1 - 2.2;
    rooms[id] = { id, x0, x1, z0, z1, door: { x: doorX, z: doorZ + (id === "lobby" ? 0 : north ? 1.3 : -1.3) }, seats, teacherSpot: { x: (x0 + x1) / 2, z: front - (north ? 0.8 : -0.8), rot: north ? 0 : Math.PI } };
    if (id !== "lobby") {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.48), new THREE.MeshBasicMaterial({ map: signTex(ROOM_LABEL[id]) }));
      s.position.set(doorX, 2.35, doorZ + (north ? 0.12 : -0.12));
      if (!north) s.rotation.y = Math.PI;
      add(s);
      cutWalls.push({ obj: s, z: doorZ, baseY: 2.35, hide: true });
    }
    return rooms[id];
  };
  mkRoom("english", -32, -16, -15, -3, -24, -3);
  mkRoom("math", -16, 0, -15, -3, -8, -3);
  mkRoom("chem", 0, 16, -15, -3, 8, -3);
  mkRoom("history", 16, 32, -15, -3, 24, -3);
  mkRoom("lobby", -32, -20, 3, 15, -26, 3);
  mkRoom("art", -20, -6, 3, 15, -13, 3);
  mkRoom("gym", -6, 14, 3, 15, 4, 3);
  mkRoom("cafeteria", 14, 32, 3, 15, 23, 3);

  // Classroom furniture
  const deskTop = new THREE.MeshStandardMaterial({ map: woodTex([1, 1]), roughness: 0.5 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.4, metalness: 0.6 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x2a5f8a, roughness: 0.6 });
  const board = new THREE.MeshStandardMaterial({ color: 0xf8f8f6, roughness: 0.2 });
  const desk = (x: number, z: number, faceNorth: boolean, lab = false) => {
    const d = faceNorth ? -1 : 1;
    box(lab ? 1.3 : 0.9, 0.05, 0.6, lab ? new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.3 }) : deskTop, x, 0.74, z);
    for (const [ox, oz] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) box(0.04, 0.72, 0.04, metal, x + ox * (lab ? 1.4 : 1), 0.36, z + oz, false);
    box(0.44, 0.05, 0.42, chairMat, x, 0.45, z - d * 0.62);
    box(0.44, 0.45, 0.05, chairMat, x, 0.7, z - d * 0.84);
    solid(x - 0.5, x + 0.5, z - 0.32, z + 0.32);
    return { x, z: z - d * 0.62, rot: faceNorth ? Math.PI : 0, y: 0 } as Seat;
  };
  for (const id of ["english", "math", "chem", "history", "art"] as RoomId[]) {
    const r = rooms[id];
    const north = r.z1 <= -3;
    const cx = (r.x0 + r.x1) / 2;
    const wallZ = north ? r.z0 : r.z1;
    const b = box(5, 1.3, 0.06, board, cx, 1.5, wallZ + (north ? 0.14 : -0.14), false);
    b.castShadow = false;
    box(1.6, 0.8, 0.7, deskTop, cx + 2.5, 0.4, r.teacherSpot.z + (north ? -0.6 : 0.6));
    solid(cx + 1.7, cx + 3.3, r.teacherSpot.z + (north ? -0.95 : 0.25), r.teacherSpot.z + (north ? -0.25 : 0.95));
    const rowsZ = north ? [-10.6, -8.2, -5.8] : [6.2, 8.6, 11.0];
    for (const rz of rowsZ) for (const ox of [-3.6, -1.2, 1.2, 3.6]) r.seats.push(desk(cx + ox, rz + (north ? -0.3 : 0.3), north, id === "chem"));
  }
  // Gym: hoops + benches
  const gym = rooms.gym;
  for (const x of [-5.4, 13.4]) {
    box(0.08, 1.1, 1.8, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, transparent: true, opacity: 0.8 }), x, 3.0, 9, false);
    box(0.5, 0.04, 0.5, new THREE.MeshStandardMaterial({ color: 0xe8631c }), x + (x < 0 ? 0.35 : -0.35), 2.6, 9, false);
  }
  const bench = new THREE.MeshStandardMaterial({ map: woodTex([2, 1]), roughness: 0.5 });
  for (const bz of [5.0, 13.4]) {
    box(14, 0.08, 0.5, bench, 4, 0.45, bz);
    solid(-3, 11, bz - 0.25, bz + 0.25);
    for (let i = 0; i < 6; i++) gym.seats.push({ x: -1.5 + i * 2.2, z: bz + (bz < 9 ? 0.05 : -0.05), rot: bz < 9 ? 0 : Math.PI, y: 0 });
  }
  // Cafeteria tables
  const tables: CafTable[] = [];
  const tableMat = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.4 });
  const ids = ["popular", "athletes", "brains", "creatives", "corner"];
  const spots = [[19, 7], [27, 7], [19, 11.5], [27, 11.5], [30.5, 13.6]];
  ids.forEach((id, i) => {
    const [x, z] = spots[i];
    const len = id === "corner" ? 1.4 : 3.4;
    box(len, 0.05, 0.9, tableMat, x, 0.74, z);
    box(len - 0.2, 0.7, 0.1, metal, x, 0.37, z, false);
    solid(x - len / 2, x + len / 2, z - 0.45, z + 0.45);
    const seats: Seat[] = [];
    const n = id === "corner" ? 1 : 3;
    for (const side of [-1, 1]) {
      box(len, 0.05, 0.35, chairMat, x, 0.45, z + side * 0.75);
      for (let k = 0; k < n; k++) seats.push({ x: x - len / 2 + len * ((k + 0.5) / n), z: z + side * 0.75, rot: side < 0 ? 0 : Math.PI, y: 0, table: id });
    }
    tables.push({ id, x, z, seats });
  });
  // Lunch counter
  box(6, 1, 0.8, new THREE.MeshStandardMaterial({ color: 0xa8b0b8, roughness: 0.3, metalness: 0.5 }), 22, 0.5, 4.2);
  solid(19, 25, 3.8, 4.6);
  // Lobby: trophy case + plants
  box(3, 1.8, 0.5, new THREE.MeshStandardMaterial({ color: 0x8fb0c8, roughness: 0.1, transparent: true, opacity: 0.6 }), -30, 0.9, 6);
  solid(-31.5, -28.5, 5.75, 6.25);
  const leaf = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.8 });
  const pot = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.8 });
  for (const [x, z] of [[-21, 14], [-31, 14], [-31, -2.4], [31, 2.4]]) {
    box(0.5, 0.5, 0.5, pot, x, 0.25, z);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), leaf);
    p.position.set(x, 1.0, z);
    p.castShadow = true;
    add(p);
    solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3);
  }
  const hallSpots: { x: number; z: number }[] = [];
  for (let x = -29; x <= 29; x += 3.4) hallSpots.push({ x, z: (Math.round(x) % 2 ? -1.6 : 1.5) });

  return { colliders, rooms, tables, cutWalls, hallSpots, spawn: { x: -26, z: 12 } };
}

export function inRoom(r: Room, x: number, z: number) {
  return x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
}
