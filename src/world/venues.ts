import * as THREE from "three";
import type { HairStyle, Look } from "../game/cast";
import { createHuman, type Human } from "./human";
import type { Box } from "./school";

export type VenueId = "stadium" | "party" | "park";
export interface Spot { id: string; label: string; x: number; z: number; r?: number }
export interface Pose { x: number; z: number; rot: number }

/** A walkable after-school location, built away from the school in the same scene. */
export interface Venue {
  id: VenueId;
  group: THREE.Group;
  colliders: Box[];
  spawn: Pose;
  spots: Spot[];
  npcSpots: Pose[];
  night: boolean;
  music: boolean;
  heightAt(x: number, z: number): number;
  update(dt: number, t: number): void;
  /** Plays a scripted moment (e.g. "touchdown"); returns its length in seconds. */
  play(name: string): number;
  /** Puts scripted moments back to their start for a new visit. */
  reset?(): void;
  /** Where the camera should look during a scripted moment. */
  camFocus: { x: number; z: number; zoom: number } | null;
}

const mat = (color: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
function box(g: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, shadow = true) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = shadow;
  b.receiveShadow = true;
  g.add(b);
  return b;
}
const solid = (c: Box[], ox: number, x0: number, x1: number, z0: number, z1: number) => c.push({ x0: ox + x0, x1: ox + x1, z0, z1 });
function walls(c: Box[], ox: number, x0: number, x1: number, z0: number, z1: number) {
  solid(c, ox, x0 - 1, x1 + 1, z0 - 1, z0);
  solid(c, ox, x0 - 1, x1 + 1, z1, z1 + 1);
  solid(c, ox, x0 - 1, x0, z0, z1);
  solid(c, ox, x1, x1 + 1, z0, z1);
}

const HAIRS: HairStyle[] = ["short", "messy", "long", "ponytail", "curly", "bob", "fade", "bun", "buzz", "curlyLong"];
const HAIR_COLORS = [0x2a1a10, 0x5a3a20, 0xc9a25a, 0x111111, 0x8e3b1e];
function fan(i: number, top: number): Look {
  const f = i % 2 === 0;
  return { build: f ? "f" : "m", height: f ? 1.64 : 1.8, skin: SKINS[i % SKINS.length], hair: HAIR_COLORS[i % HAIR_COLORS.length], hairStyle: HAIRS[(i * 3) % HAIRS.length], eyes: 0x4a3a2a, top, pants: [0x2b3a55, 0x222222, 0x6b5a45][i % 3], shoes: 0x202020 };
}
const SKINS = [0xf1c7a5, 0xd9a07a, 0xa86b45, 0x6e4229, 0xe8b894];
const rnd = (i: number) => ((Math.sin(i * 127.1) * 43758.5453) % 1 + 1) % 1;

export function buildStadium(scene: THREE.Scene, ox = 220): Venue {
  const g = new THREE.Group();
  const colliders: Box[] = [];
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(70, 46), mat(0x2f7a32));
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(ox, 0.01, -3);
  grass.receiveShadow = true;
  g.add(grass);
  const white = mat(0xffffff, { roughness: 0.5 });
  for (let i = -5; i <= 5; i++) box(g, 0.12, 0.02, 24, ox + i * 4.4, 0.03, 0, white, false);
  for (const s of [-1, 1]) {
    box(g, 4.4, 0.02, 24, ox + s * 24.2, 0.025, 0, mat(s < 0 ? 0x1d3f8f : 0xb31b1b), false);
    const post = mat(0xffd23a, { metalness: 0.4, roughness: 0.4 });
    box(g, 0.15, 3, 0.15, ox + s * 26.5, 1.5, 0, post);
    box(g, 0.12, 0.12, 5, ox + s * 26.5, 3, 0, post);
    for (const z of [-2.5, 2.5]) box(g, 0.1, 3, 0.1, ox + s * 26.5, 4.5, z, post);
    solid(colliders, ox, s * 26.5 - 0.2, s * 26.5 + 0.2, -0.2, 0.2);
  }
  // Bleachers on the near side, facing the field: six rows you can walk up and down.
  const steps = 6;
  const concrete = mat(0x9a9a9a);
  const bench = mat(0xc9ccd1, { metalness: 0.6, roughness: 0.35 });
  for (let i = 0; i < steps; i++) {
    const h = (i + 1) * 0.4;
    box(g, 40, h, 1, ox, h / 2, 14.5 + i, concrete);
    box(g, 40, 0.08, 0.35, ox, h + 0.42, 14.8 + i, bench);
  }
  box(g, 41, 0.9, 0.12, ox, 2.4 + 0.45, 20.3, mat(0x23324d));
  // Fans in the stands
  const crowd: { h: Human; base: number; ph: number }[] = [];
  const shirts = [0x1d3f8f, 0xffffff, 0xffd23a, 0x1d3f8f, 0x333333, 0xb31b1b];
  for (let i = 0; i < 26; i++) {
    const row = Math.floor(rnd(i) * steps);
    const x = -18 + rnd(i + 99) * 36;
    if (Math.abs(x) < 4.5 && row < 4) continue;
    const h = createHuman(fan(i, shirts[i % shirts.length]));
    h.setSitting(true);
    const base = (row + 1) * 0.4;
    h.root.position.set(ox + x, base, 14.75 + row);
    h.root.rotation.y = Math.PI;
    g.add(h.root);
    crowd.push({ h, base, ph: rnd(i + 7) * 6 });
  }
  // Players on the field
  const players: { h: Human; o: THREE.Group; home: THREE.Vector3; team: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const team = i < 6 ? 0 : 1;
    const h = createHuman({ ...fan(i * 2 + 1, team ? 0xffffff : 0x1d3f8f), pants: team ? 0xb31b1b : 0xffd23a });
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), mat(team ? 0xb31b1b : 0xffd23a, { roughness: 0.25, metalness: 0.3 }));
    helmet.scale.set(1, 1.05, 1.15);
    helmet.position.y = h.headY - 0.08;
    h.root.add(helmet);
    const home = new THREE.Vector3(ox + (team ? 1.2 : -1.2), 0, -7.5 + (i % 6) * 3);
    h.root.position.copy(home);
    h.root.rotation.y = team ? -Math.PI / 2 : Math.PI / 2;
    g.add(h.root);
    players.push({ h, o: h.root, home, team });
  }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), mat(0x7a3d17));
  ball.scale.set(1.6, 1, 1);
  g.add(ball);
  // Lights and scoreboard
  for (const [x, z] of [[-30, -15], [30, -15], [-30, 19], [30, 19]]) {
    box(g, 0.4, 14, 0.4, ox + x, 7, z, mat(0x555555));
    const l = new THREE.PointLight(0xfff4d6, 60, 60, 1.4);
    l.position.set(ox + x * 0.8, 13, z * 0.8);
    g.add(l);
    box(g, 2.4, 1.2, 0.4, ox + x, 14, z, mat(0xffffff, { emissive: 0xfff4d6, emissiveIntensity: 2 }), false);
  }
  const boardCanvas = document.createElement("canvas");
  boardCanvas.width = 256;
  boardCanvas.height = 96;
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshBasicMaterial({ map: boardTex }));
  board.position.set(ox, 8, -15.5);
  g.add(board);
  box(g, 0.4, 7, 0.4, ox, 3.5, -15.7, mat(0x333333));
  const score = { home: 21, away: 24 };
  const drawBoard = () => {
    const c = boardCanvas.getContext("2d")!;
    c.fillStyle = "#111";
    c.fillRect(0, 0, 256, 96);
    c.fillStyle = "#ffd23a";
    c.font = "bold 22px sans-serif";
    c.fillText("HAWKS", 20, 30);
    c.fillText("VISITORS", 140, 30);
    c.font = "bold 46px monospace";
    c.fillStyle = "#ff5a3c";
    c.fillText(String(score.home), 30, 82);
    c.fillText(String(score.away), 160, 82);
    boardTex.needsUpdate = true;
  };
  drawBoard();
  // Snack stand
  box(g, 4, 2.6, 2, ox - 27, 1.3, -11, mat(0xb8562f));
  box(g, 4.4, 0.2, 2.4, ox - 27, 2.7, -11, mat(0xffffff));
  solid(colliders, ox, -29, -25, -12, -10);
  walls(colliders, ox, -31, 31, -15, 20.2);
  scene.add(g);

  let tdT = -1;
  const v: Venue = {
    id: "stadium", group: g, colliders, night: true, music: false, camFocus: null,
    spawn: { x: ox - 22, z: 12.8, rot: Math.PI / 2 },
    spots: [
      { id: "seat", label: "Sit in the bleachers", x: ox, z: 16.2, r: 2.2 },
      { id: "snack", label: "Grab nachos", x: ox - 27, z: -9.4 },
      { id: "endzone", label: "Celebrate with the team", x: ox + 23.5, z: 0, r: 2.5 },
    ],
    npcSpots: [
      { x: ox - 2, z: 16.4, rot: Math.PI }, { x: ox + 2.2, z: 16.4, rot: Math.PI }, { x: ox + 3.4, z: 17.4, rot: Math.PI }, { x: ox - 3.5, z: 15.4, rot: Math.PI },
      { x: ox + 24, z: 2, rot: -1.5 }, { x: ox - 24, z: 12.5, rot: 0.5 },
    ],
    heightAt(x, z) {
      const lx = x - ox;
      if (lx < -20 || lx > 20 || z < 14) return 0;
      return (Math.min(steps - 1, Math.floor(z - 14)) + 1) * 0.4;
    },
    update(dt, t) {
      const td = tdT >= 0 ? (tdT += dt) : -1;
      const party = td >= 2.5 && td < 8;
      v.camFocus = td >= 0 && td < 4.5 ? { x: Math.min(players[2].o.position.x, ox + 20), z: 4, zoom: 1.5 } : null;
      for (const c of crowd) {
        if (c.h.sitting === party) c.h.setSitting(!party);
        c.h.root.position.y = c.base + (party ? Math.abs(Math.sin(t * 8 + c.ph)) * 0.3 : 0);
        c.h.update(dt, 0);
      }
      players.forEach((p, i) => {
        if (td < 0 || td > 9) {
          p.o.position.x = p.home.x + Math.sin(t * 1.3 + i) * 0.15;
          p.o.position.z = p.home.z;
          p.o.position.y = 0;
          return;
        }
        if (i === 2) {
          const k = Math.min(1, td / 3);
          p.o.position.x = p.home.x + k * 24;
          p.o.position.z = p.home.z + Math.sin(k * 6) * 1.5;
          p.o.position.y = td > 3 ? Math.abs(Math.sin(td * 8)) * 0.4 : 0;
          p.o.rotation.y = Math.PI / 2;
        } else if (p.team === 1) {
          const k = Math.min(1, td / 3.4);
          p.o.rotation.y = Math.PI / 2;
          p.o.position.x = p.home.x + k * 18;
          p.o.position.z = p.home.z + (players[2].o.position.z - p.home.z) * k * 0.6;
        } else if (td > 3) {
          p.o.position.x += (players[2].o.position.x - 1.5 - p.o.position.x) * Math.min(1, dt * 1.5);
          p.o.position.y = Math.abs(Math.sin(td * 7 + i)) * 0.3;
        } else p.o.position.x = p.home.x + Math.min(1, td / 3) * 10;
      });
      for (const p of players) {
        const moved = p.o.position.distanceTo(p.home);
        p.h.update(dt, td >= 0 && td < 3.4 && moved > 0.3 ? 5 : 0);
      }
      const carrier = players[2].o.position;
      ball.position.set(carrier.x + 0.25, 1, carrier.z);
      if (td > 3 && score.home < 27) ((score.home = 27), drawBoard());
    },
    reset() {
      tdT = -1;
      v.camFocus = null;
      score.home = 21;
      drawBoard();
    },
    play(name) {
      if (name !== "touchdown") return 0;
      tdT = 0;
      return 5.5;
    },
  };
  return v;
}

export function buildParty(scene: THREE.Scene, ox = 320): Venue {
  const g = new THREE.Group();
  const colliders: Box[] = [];
  const floor = mat(0x8a6a4a, { roughness: 0.6 });
  box(g, 22, 0.1, 14, ox, -0.05, -2, floor, false);
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), mat(0x3d6b35));
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(ox, 0, 12);
  yard.receiveShadow = true;
  g.add(yard);
  const wall = mat(0xe8e0d4);
  box(g, 22, 3, 0.3, ox, 1.5, -9, wall);
  box(g, 0.3, 3, 14, ox - 11, 1.5, -2, wall);
  box(g, 0.3, 3, 14, ox + 11, 1.5, -2, wall);
  box(g, 0.3, 3, 9, ox + 1, 1.5, -4.5, wall);
  // Living room
  const couch = mat(0x40506b);
  box(g, 4, 0.8, 1.2, ox - 6, 0.4, -7.8, couch);
  box(g, 1.2, 0.8, 3, ox - 9.6, 0.4, -4.5, couch);
  box(g, 2, 0.4, 1, ox - 6, 0.2, -5.5, mat(0x5a3b22));
  box(g, 3.2, 1.8, 0.1, ox - 6, 1.8, -8.8, mat(0x111111, { emissive: 0x4466ff, emissiveIntensity: 0.6 }), false);
  solid(colliders, ox, -8, -4, -8.5, -7.2);
  solid(colliders, ox, -10.4, -9, -6, -3);
  solid(colliders, ox, -7, -5, -6, -5);
  // Kitchen
  box(g, 6, 1, 1.2, ox + 6, 0.5, -7.8, mat(0xd9d4cc));
  box(g, 3, 1, 1.4, ox + 6, 0.5, -3.5, mat(0x2f2f2f));
  const cups: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.16, 8), mat(0xd61f2b));
    c.position.set(ox + 5 + (i % 4) * 0.4, 1.1, -3.7 + Math.floor(i / 4) * 0.4);
    g.add(c);
    cups.push(c);
  }
  solid(colliders, ox, 3, 9, -8.5, -7.2);
  solid(colliders, ox, 4.5, 7.5, -4.2, -2.8);
  solid(colliders, ox, 0.85, 1.15, -9, 0);
  // Pool and string lights in the yard
  const pool = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 4), new THREE.MeshStandardMaterial({ color: 0x2ab7e0, emissive: 0x0e6c99, emissiveIntensity: 0.6, roughness: 0.1 }));
  pool.position.set(ox + 4, 0.02, 11);
  g.add(pool);
  solid(colliders, ox, 0, 8, 9, 13);
  const bulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 24; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: [0xffd27a, 0xff7ab8, 0x7ad6ff][i % 3] }));
    b.position.set(ox - 11 + i * (22 / 23), 2.8 + Math.sin((i / 23) * Math.PI) * -0.5, 6);
    g.add(b);
    bulbs.push(b);
  }
  const disco = new THREE.PointLight(0xff3cac, 25, 14, 1.5);
  disco.position.set(ox - 5, 2.6, -4);
  g.add(disco);
  const warm = new THREE.PointLight(0xffd8a8, 20, 18, 1.5);
  warm.position.set(ox + 6, 2.6, -4);
  g.add(warm);
  walls(colliders, ox, -11, 11, -9, 18);
  scene.add(g);
  return {
    id: "party", group: g, colliders, night: true, music: true, camFocus: null,
    spawn: { x: ox + 7, z: 4, rot: Math.PI },
    spots: [
      { id: "drink", label: "Grab a drink", x: ox + 6, z: -2.2 },
      { id: "circle", label: "Join the circle", x: ox - 6, z: -3.8, r: 1.6 },
      { id: "pool", label: "Hang out by the pool", x: ox + 4, z: 8.3, r: 2 },
    ],
    npcSpots: [
      { x: ox - 3.5, z: -2, rot: 0.3 }, { x: ox - 7.5, z: -6.4, rot: 0 }, { x: ox - 4.5, z: -6.4, rot: 0 }, { x: ox + 4, z: -5.5, rot: Math.PI },
      { x: ox + 8, z: -5.5, rot: Math.PI }, { x: ox + 1, z: 7.5, rot: 0 }, { x: ox + 7, z: 7.5, rot: 0 }, { x: ox - 5, z: 3, rot: 0.5 },
    ],
    heightAt: () => 0,
    update(_dt, t) {
      disco.color.setHSL((t * 0.15) % 1, 0.9, 0.55);
      disco.position.x = ox - 5 + Math.sin(t * 1.7) * 2;
      bulbs.forEach((b, i) => (b.visible = Math.sin(t * 3 + i) > -0.6));
    },
    play: () => 0,
  };
}

export function buildPark(scene: THREE.Scene, ox = 420): Venue {
  const g = new THREE.Group();
  const colliders: Box[] = [];
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(50, 36), mat(0x4f8a3a));
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(ox, 0, 0);
  grass.receiveShadow = true;
  g.add(grass);
  box(g, 46, 0.03, 2.4, ox, 0.02, 0, mat(0xcbb999), false);
  box(g, 2.4, 0.03, 30, ox, 0.021, 0, mat(0xcbb999), false);
  const stone = mat(0xbdbab2);
  const fountain = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.7, 28), stone);
  fountain.position.set(ox, 0.35, 0);
  fountain.castShadow = true;
  g.add(fountain);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.1, 28), new THREE.MeshStandardMaterial({ color: 0x5ec4e8, roughness: 0.1 }));
  water.position.set(ox, 0.68, 0);
  g.add(water);
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.6, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: 0.6 }));
  jet.position.set(ox, 1.5, 0);
  g.add(jet);
  solid(colliders, ox, -2.3, 2.3, -2.3, 2.3);
  const wood = mat(0x7a5434);
  for (const [x, z, r] of [[-6, -2.2, 0], [6, -2.2, 0], [-6, 2.2, Math.PI], [6, 2.2, Math.PI]]) {
    const b = box(g, 2, 0.45, 0.6, ox + x, 0.45, z, wood);
    b.rotation.y = r;
    solid(colliders, ox, x - 1, x + 1, z - 0.3, z + 0.3);
  }
  for (let i = 0; i < 18; i++) {
    const x = -22 + rnd(i) * 44, z = -15 + rnd(i + 40) * 30;
    if (Math.abs(x) < 4 || Math.abs(z) < 3.5) continue;
    const trunk = box(g, 0.4, 2, 0.4, ox + x, 1, z, wood);
    trunk.castShadow = true;
    const top = new THREE.Mesh(new THREE.SphereGeometry(1.6 + rnd(i + 3) * 0.6, 14, 10), mat(0x2f6b2a));
    top.position.set(ox + x, 3, z);
    top.castShadow = true;
    g.add(top);
    solid(colliders, ox, x - 0.3, x + 0.3, z - 0.3, z + 0.3);
  }
  box(g, 5, 2.6, 2.2, ox + 12, 1.4, -6, mat(0xe5543a));
  box(g, 1.6, 0.8, 0.1, ox + 12, 1.8, -4.85, mat(0x222222), false);
  solid(colliders, ox, 9.5, 14.5, -7.1, -4.9);
  walls(colliders, ox, -24, 24, -17, 17);
  scene.add(g);
  return {
    id: "park", group: g, colliders, night: false, music: false, camFocus: null,
    spawn: { x: ox - 16, z: 0.5, rot: Math.PI / 2 },
    spots: [
      { id: "fountain", label: "Walk to the fountain", x: ox, z: 3, r: 1.6 },
      { id: "truck", label: "Order from the food truck", x: ox + 12, z: -4, r: 1.4 },
      { id: "bench", label: "Sit on the bench", x: ox + 6, z: -1.2, r: 1.2 },
    ],
    npcSpots: [{ x: ox - 14, z: 1.5, rot: Math.PI / 2 }, { x: ox + 3, z: 3.2, rot: 0 }, { x: ox - 8, z: -5, rot: 0 }, { x: ox + 15, z: 6, rot: 0 }],
    heightAt: () => 0,
    update(_dt, t) {
      jet.scale.y = 1 + Math.sin(t * 4) * 0.08;
    },
    play: () => 0,
  };
}
