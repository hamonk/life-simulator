import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { Look } from "../game/cast";
import { createHuman, type Human } from "./human";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const SEAT_Y = 0.47;
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

export const modelUrl = (id: string) => `${import.meta.env.BASE_URL}models/people/${id}.glb`;

function fixMaterials(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    const eye = /high-poly|low-poly/i.test(m.name);
    const fringe = /hair|eyebrow|eyelash/i.test(m.name) || /hair|short0|long0|bob|braid|ponytail|curly|side_do|bun/i.test(String((m.material as THREE.Material).name));
    for (const mat of ([] as THREE.Material[]).concat(m.material)) {
      const s = mat as THREE.MeshStandardMaterial;
      if (eye) {
        m.renderOrder = 2;
        s.transparent = true;
        s.depthWrite = false;
        continue;
      }
      s.transparent = false;
      s.depthWrite = true;
      s.alphaTest = fringe ? 0.55 : 0;
      s.side = THREE.FrontSide;
      s.roughness = Math.max(s.roughness ?? 0.8, 0.55);
      s.metalness = 0;
    }
  });
}

/** Skinned bounds come from the bind pose; pad them so walking/sitting limbs are never culled. */
function padBounds(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh) return;
    m.computeBoundingSphere();
    m.boundingSphere!.radius += 0.4;
  });
}

type Rig = Record<string, THREE.Bone>;

class Poser {
  private rest = new Map<THREE.Bone, THREE.Quaternion>();
  private q = new THREE.Quaternion();
  private p = new THREE.Quaternion();
  private r = new THREE.Quaternion();
  constructor(private model: THREE.Object3D, bones: THREE.Bone[]) {
    for (const b of bones) this.rest.set(b, b.quaternion.clone());
  }
  reset() {
    for (const [b, q] of this.rest) b.quaternion.copy(q);
  }
  /** Rotate a bone about an axis expressed in model space (applied after its parents' current pose). */
  turn(b: THREE.Bone | undefined, axis: THREE.Vector3, angle: number) {
    if (!b || !angle) return;
    this.model.updateMatrixWorld(true);
    b.parent!.getWorldQuaternion(this.p);
    this.model.getWorldQuaternion(this.q);
    this.p.premultiply(this.q.invert());
    this.r.setFromAxisAngle(axis, angle);
    this.q.copy(this.p).invert().multiply(this.r).multiply(this.p);
    b.quaternion.premultiply(this.q);
  }
}

/** A realistic MakeHuman character driven by procedural bone animation. */
function animate(model: THREE.Object3D, rig: Rig, inner: THREE.Group) {
  const poser = new Poser(model, Object.values(rig));
  const pos = (n: string) => rig[n]?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3();
  model.updateMatrixWorld(true);
  const armDrop = (side: "l" | "r") => {
    const a = pos(`upperarm_${side}`), b = pos(`lowerarm_${side}`);
    return Math.atan2(Math.abs(b.x - a.x), a.y - b.y) - 0.12;
  };
  const drop = { l: armDrop("l"), r: armDrop("r") };
  const hipY = pos("thigh_l").y;
  let t = Math.random() * 10;
  let sitting = false;

  const pose = (walk: number, amp: number, idle: number) => {
    poser.reset();
    poser.turn(rig.upperarm_l, Z, -drop.l);
    poser.turn(rig.upperarm_r, Z, drop.r);
    if (sitting) {
      inner.position.y = SEAT_Y - hipY + 0.06;
      for (const s of ["l", "r"]) {
        poser.turn(rig[`thigh_${s}`], X, -Math.PI / 2);
        poser.turn(rig[`calf_${s}`], X, Math.PI / 2);
        poser.turn(rig[`upperarm_${s}`], X, -0.35);
        poser.turn(rig[`lowerarm_${s}`], X, -0.95);
      }
      poser.turn(rig.spine_02, X, 0.06 + Math.sin(t * 2) * 0.01);
      poser.turn(rig.head, Y, Math.sin(t * 0.5) * 0.3);
      poser.turn(rig.head, X, 0.12);
      return;
    }
    const sw = Math.sin(walk) * amp;
    inner.position.y = amp ? Math.abs(Math.cos(walk)) * 0.03 * (amp / 0.5) : 0;
    poser.turn(rig.thigh_l, X, -sw);
    poser.turn(rig.thigh_r, X, sw);
    poser.turn(rig.calf_l, X, Math.max(0, Math.sin(walk + 0.6)) * amp * 1.5);
    poser.turn(rig.calf_r, X, Math.max(0, -Math.sin(walk + 0.6)) * amp * 1.5);
    poser.turn(rig.foot_l, X, -Math.max(0, Math.sin(walk + 0.6)) * amp * 0.4);
    poser.turn(rig.foot_r, X, -Math.max(0, -Math.sin(walk + 0.6)) * amp * 0.4);
    poser.turn(rig.upperarm_l, X, sw * 0.8);
    poser.turn(rig.upperarm_r, X, -sw * 0.8);
    poser.turn(rig.lowerarm_l, X, -0.25 - Math.max(0, sw) * 0.4);
    poser.turn(rig.lowerarm_r, X, -0.25 - Math.max(0, -sw) * 0.4);
    poser.turn(rig.spine_01, Y, sw * 0.12);
    poser.turn(rig.spine_02, X, idle * 0.012);
    poser.turn(rig.head, Y, amp ? 0 : Math.sin(t * 0.4) * 0.22);
  };

  return {
    setSitting(v: boolean) {
      sitting = v;
      pose(0, 0, 0);
    },
    update(dt: number, speed: number) {
      t += dt;
      const moving = speed > 0.05;
      pose(moving ? t * (5 + speed * 1.3) : 0, moving ? Math.min(0.5, 0.18 + speed * 0.11) : 0, Math.sin(t * 2));
    },
  };
}

export function createPerson(id: string, look: Look): Human {
  const fallback = createHuman(look);
  const root = new THREE.Group();
  root.add(fallback.root);
  let impl: { update(dt: number, speed: number): void; setSitting(v: boolean): void } = fallback;
  const human: Human = {
    root,
    headY: fallback.headY,
    sitting: false,
    setSitting(v) {
      human.sitting = v;
      impl.setSitting(v);
    },
    update(dt, speed) {
      impl.update(dt, speed);
    },
  };
  loader.load(
    modelUrl(id),
    (gltf) => {
      const model = gltf.scene;
      fixMaterials(model);
      const rig: Rig = {};
      model.traverse((o) => {
        if ((o as THREE.Bone).isBone) rig[o.name] = o as THREE.Bone;
      });
      if (!rig.thigh_l || !rig.upperarm_l) return;
      const inner = new THREE.Group();
      inner.add(model);
      const box = new THREE.Box3().setFromObject(model);
      human.headY = box.max.y;
      const anim = animate(model, rig, inner);
      root.remove(fallback.root);
      root.add(inner);
      impl = anim;
      anim.setSitting(human.sitting);
      padBounds(model);
    },
    undefined,
    () => {},
  );
  return human;
}
