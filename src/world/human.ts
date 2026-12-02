import * as THREE from "three";
import type { Look } from "../game/cast";

const mat = (color: number, rough = 0.8) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });

function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}

export interface Human {
  root: THREE.Group;
  update(dt: number, speed: number): void;
  setSitting(v: boolean): void;
  sitting: boolean;
  headY: number;
}

export function createHuman(look: Look): Human {
  const H = look.height;
  const f = look.build === "f";
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skin = mat(look.skin, 0.55);
  const top = mat(look.top, 0.85);
  const sleeve = mat(look.sleeves ?? look.top, 0.85);
  const pants = mat(look.pants, 0.9);
  const shoe = mat(look.shoes, 0.6);
  const hair = mat(look.hair, 0.45);

  const hipY = H * 0.52;
  const thighL = H * 0.25;
  const shinL = H * 0.24;
  const legR = f ? 0.062 : 0.07;
  const hipX = f ? 0.085 : 0.095;

  const legs: { thigh: THREE.Group; shin: THREE.Group }[] = [];
  for (const side of [-1, 1]) {
    const thigh = new THREE.Group();
    thigh.position.set(side * hipX, hipY, 0);
    thigh.add(mesh(new THREE.CapsuleGeometry(legR, thighL - legR, 6, 12), look.skirt ? skin : pants, 0, -thighL / 2, 0));
    const shin = new THREE.Group();
    shin.position.y = -thighL;
    shin.add(mesh(new THREE.CapsuleGeometry(legR * 0.85, shinL - legR, 6, 12), look.skirt ? skin : pants, 0, -shinL / 2, 0));
    const foot = mesh(new THREE.BoxGeometry(0.1, 0.07, 0.24), shoe, 0, -shinL - 0.005, 0.05);
    (foot.geometry as THREE.BoxGeometry).translate(0, 0, 0);
    shin.add(foot);
    thigh.add(shin);
    body.add(thigh);
    legs.push({ thigh, shin });
  }

  const torsoY = hipY + H * 0.16;
  const torso = mesh(new THREE.CapsuleGeometry(f ? 0.13 : 0.15, H * 0.16, 8, 16), top, 0, torsoY, 0);
  torso.scale.set(f ? 1.12 : 1.25, 1, 0.68);
  body.add(torso);
  const pelvis = mesh(new THREE.SphereGeometry(f ? 0.15 : 0.14, 16, 12), look.skirt ? top : pants, 0, hipY + 0.03, 0);
  pelvis.scale.set(1.15, 0.7, 0.75);
  body.add(pelvis);
  if (look.skirt) {
    const sk = mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.3, 20, 1, true), pants, 0, hipY - 0.08, 0);
    (sk.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    body.add(sk);
  }

  const shoulderY = torsoY + H * 0.1;
  const armL = H * 0.17;
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * (f ? 0.18 : 0.21), shoulderY, 0);
    arm.add(mesh(new THREE.CapsuleGeometry(f ? 0.045 : 0.052, armL, 6, 10), sleeve, 0, -armL / 2, 0));
    arm.add(mesh(new THREE.CapsuleGeometry(f ? 0.036 : 0.042, armL * 0.9, 6, 10), skin, 0, -armL * 1.45, 0.01));
    arm.add(mesh(new THREE.SphereGeometry(0.045, 10, 8), skin, 0, -armL * 2.05, 0.01));
    arm.rotation.z = side * 0.06;
    body.add(arm);
    arms.push(arm);
  }

  const neckY = shoulderY + 0.05;
  body.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 12), skin, 0, neckY, 0));
  const head = new THREE.Group();
  const headR = H * 0.062;
  head.position.y = neckY + 0.05 + headR;
  const skull = mesh(new THREE.SphereGeometry(headR, 24, 18), skin);
  skull.scale.set(0.88, 1.08, 0.95);
  head.add(skull);
  const jaw = mesh(new THREE.SphereGeometry(headR * 0.72, 16, 12), skin, 0, -headR * 0.42, headR * 0.12);
  jaw.scale.set(f ? 0.92 : 1, 0.8, 0.95);
  head.add(jaw);
  const eyeW = mat(0xf6f3ee, 0.3);
  const iris = mat(look.eyes, 0.25);
  const brow = mat(look.hair, 0.6);
  for (const side of [-1, 1]) {
    head.add(mesh(new THREE.SphereGeometry(headR * 0.16, 10, 8), eyeW, side * headR * 0.34, headR * 0.08, headR * 0.8));
    head.add(mesh(new THREE.SphereGeometry(headR * 0.09, 10, 8), iris, side * headR * 0.34, headR * 0.08, headR * 0.93));
    const b = mesh(new THREE.BoxGeometry(headR * 0.34, headR * 0.06, headR * 0.08), brow, side * headR * 0.34, headR * 0.3, headR * 0.86);
    b.rotation.z = side * -0.12;
    head.add(b);
    head.add(mesh(new THREE.SphereGeometry(headR * 0.18, 8, 8), skin, side * headR * 0.88, 0, 0));
  }
  const nose = mesh(new THREE.ConeGeometry(headR * 0.12, headR * 0.3, 8), skin, 0, -headR * 0.12, headR * 0.98);
  nose.rotation.x = Math.PI / 2.4;
  head.add(nose);
  head.add(mesh(new THREE.BoxGeometry(headR * 0.36, headR * 0.05, headR * 0.05), mat(f ? 0xb5525a : 0xa0605a, 0.4), 0, -headR * 0.45, headR * 0.86));

  addHair(head, look, headR, hair);
  if (look.glasses) {
    const g = mat(0x1a1a1a, 0.3);
    for (const side of [-1, 1]) {
      const ring = mesh(new THREE.TorusGeometry(headR * 0.22, headR * 0.03, 6, 16), g, side * headR * 0.34, headR * 0.08, headR * 0.98);
      head.add(ring);
    }
    head.add(mesh(new THREE.BoxGeometry(headR * 0.2, headR * 0.03, headR * 0.03), g, 0, headR * 0.1, headR * 1.0));
  }
  body.add(head);

  let t = Math.random() * 10;
  let sitting = false;
  const sitDrop = hipY - 0.47;
  const human: Human = {
    root,
    headY: head.position.y + headR,
    sitting,
    setSitting(v) {
      sitting = v;
      human.sitting = v;
      body.position.y = v ? -sitDrop : 0;
      for (const l of legs) {
        l.thigh.rotation.x = v ? -Math.PI / 2 : 0;
        l.shin.rotation.x = v ? Math.PI / 2 : 0;
      }
      for (const a of arms) a.rotation.x = v ? -0.7 : 0;
    },
    update(dt, speed) {
      t += dt;
      if (sitting) {
        torso.scale.y = 1 + Math.sin(t * 2) * 0.008;
        head.rotation.y = Math.sin(t * 0.5) * 0.25;
        return;
      }
      const moving = speed > 0.05;
      const w = moving ? t * (5 + speed * 1.3) : 0;
      const amp = moving ? Math.min(0.55, 0.2 + speed * 0.12) : 0;
      legs[0].thigh.rotation.x = Math.sin(w) * amp;
      legs[1].thigh.rotation.x = -Math.sin(w) * amp;
      legs[0].shin.rotation.x = Math.max(0, -Math.sin(w + 0.6)) * amp * 1.4;
      legs[1].shin.rotation.x = Math.max(0, Math.sin(w + 0.6)) * amp * 1.4;
      arms[0].rotation.x = -Math.sin(w) * amp * 0.8;
      arms[1].rotation.x = Math.sin(w) * amp * 0.8;
      body.position.y = moving ? Math.abs(Math.cos(w)) * 0.035 : 0;
      torso.scale.y = 1 + (moving ? 0 : Math.sin(t * 2) * 0.01);
      head.rotation.y = moving ? 0 : Math.sin(t * 0.4) * 0.2;
    },
  };
  return human;
}

function addHair(head: THREE.Group, look: Look, r: number, hair: THREE.Material) {
  const style = look.hairStyle;
  const capR = style === "buzz" || style === "fade" ? r * 1.03 : r * 1.1;
  const theta = style === "bob" || style === "long" || style === "curlyLong" ? 2.1 : style === "buzz" ? 1.55 : 1.75;
  const cap = mesh(new THREE.SphereGeometry(capR, 24, 16, 0, Math.PI * 2, 0, theta), hair, 0, r * 0.08, -r * 0.05);
  cap.scale.set(0.92, 1.08, 1);
  cap.rotation.x = -0.35;
  head.add(cap);
  const blob = (x: number, y: number, z: number, s: number) => head.add(mesh(new THREE.SphereGeometry(r * s, 10, 8), hair, x, y, z));
  switch (style) {
    case "messy":
      for (let i = 0; i < 9; i++) blob(Math.cos(i * 0.7) * r * 0.55, r * (0.85 + (i % 3) * 0.05), Math.sin(i * 0.7) * r * 0.5, 0.32);
      blob(0, r * 0.7, r * 0.55, 0.3);
      break;
    case "short":
      blob(0, r * 0.75, r * 0.45, 0.32);
      break;
    case "fade":
      blob(0, r * 0.8, 0, 0.55);
      break;
    case "curly":
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        blob(Math.cos(a) * r * 0.75, r * (0.55 + (i % 2) * 0.25), Math.sin(a) * r * 0.75, 0.3);
      }
      blob(0, r * 1.0, 0, 0.45);
      break;
    case "long": {
      const back = mesh(new THREE.CapsuleGeometry(r * 0.75, r * 2.2, 6, 12), hair, 0, -r * 1.1, -r * 0.45);
      back.scale.set(1.25, 1, 0.5);
      head.add(back);
      for (const s of [-1, 1]) {
        const side = mesh(new THREE.CapsuleGeometry(r * 0.22, r * 2.0, 4, 8), hair, s * r * 0.85, -r * 0.8, r * 0.1);
        head.add(side);
      }
      break;
    }
    case "curlyLong":
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const y = r * (0.6 - (i % 4) * 0.55);
        if (Math.sin(a) > 0.55 && y < 0) continue;
        blob(Math.cos(a) * r * 0.95, y, Math.sin(a) * r * 0.8 - r * 0.15, 0.38);
      }
      blob(0, r * 0.95, 0, 0.55);
      break;
    case "ponytail": {
      blob(0, r * 0.35, -r * 1.0, 0.28);
      const tail = mesh(new THREE.CapsuleGeometry(r * 0.2, r * 1.6, 4, 8), hair, 0, -r * 0.6, -r * 1.15);
      tail.rotation.x = 0.25;
      head.add(tail);
      break;
    }
    case "bob":
      for (const s of [-1, 1]) {
        const side = mesh(new THREE.SphereGeometry(r * 0.55, 12, 10), hair, s * r * 0.62, -r * 0.35, -r * 0.1);
        side.scale.set(0.6, 1.2, 1.2);
        head.add(side);
      }
      blob(0, -r * 0.3, -r * 0.6, 0.65);
      break;
    case "braid":
      for (let i = 0; i < 7; i++) blob(r * 0.7, -r * (0.4 + i * 0.32), r * 0.05 + (i < 2 ? -r * 0.3 : 0), 0.24 - i * 0.012);
      blob(0, -r * 0.2, -r * 0.6, 0.6);
      break;
    case "bun":
      blob(0, r * 0.75, -r * 0.75, 0.42);
      break;
  }
}
