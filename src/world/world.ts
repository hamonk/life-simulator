import * as THREE from "three";
import { CAST, PLAYER_LOOKS, TEACHERS, npcName } from "../game/cast";
import type { Gender } from "../game/types";
import type { RoomId } from "../game/schedule";
import type { Human } from "./human";
import { createPerson } from "./people";
import { buildSchool, inRoom, type Box, type School, type Seat } from "./school";
import { buildParty, buildPark, buildStadium, type Venue, type VenueId } from "./venues";

export type Interact = { kind: "npc"; id: string } | { kind: "seat"; seat: Seat } | { kind: "spot"; id: string };

interface Actor {
  id: string;
  h: Human;
  label?: HTMLDivElement;
  home: { x: number; z: number };
  target: { x: number; z: number } | null;
  wait: number;
  seat: Seat | null;
  active: boolean;
  stuck?: number;
}

const R = 0.28;

export class World {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  school: School;
  player: Human | null = null;
  playerSeat: Seat | null = null;
  actors = new Map<string, Actor>();
  input = { x: 0, y: 0 };
  keys = new Set<string>();
  paused = true;
  seatRoom: RoomId | null = null;
  seatTables = false;
  occupied = new Set<Seat>();
  onPrompt: (label: string | null) => void = () => {};
  current: Interact | null = null;
  talked = new Set<string>();
  venue: Venue | null = null;
  /** Actor who walks with the player. */
  follower: string | null = null;
  private venues = new Map<VenueId, Venue>();
  private hemi!: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private marker: THREE.Group;
  private markerOn = false;
  private arrow: HTMLDivElement;
  private zoom = 0.72;
  private clock = new THREE.Clock();

  constructor(private host: HTMLElement, private labels: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    this.scene.background = new THREE.Color(0xbcd3e6);
    this.scene.fog = new THREE.Fog(0xbcd3e6, 40, 90);

    this.hemi = new THREE.HemisphereLight(0xf4f1ea, 0x6b6250, 0.85);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff2dd, 2.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sc.near = 1; sc.far = 60;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.sun, this.sun.target);
    const fill = new THREE.PointLight(0xfff6e8, 0.6, 30);
    fill.position.set(0, 6, 0);
    this.scene.add(fill);

    this.school = buildSchool(this.scene);

    this.marker = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.9, 40), new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.85 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 16), new THREE.MeshStandardMaterial({ color: 0xffc94a, emissive: 0xffa400, emissiveIntensity: 0.6 }));
    cone.rotation.x = Math.PI;
    cone.position.y = 2.3;
    cone.name = "cone";
    this.marker.add(ring, cone);
    this.marker.visible = false;
    this.scene.add(this.marker);
    this.arrow = document.createElement("div");
    this.arrow.className = "edge-arrow";
    this.arrow.innerHTML = `<svg viewBox="0 0 24 24" width="34" height="34"><path d="M4 4 L20 12 L4 20 L8 12 Z" fill="currentColor"/></svg>`;
    labels.appendChild(this.arrow);

    for (const n of CAST) this.addActor(n.id, createPerson(n.id, n.look), true);
    for (const t of TEACHERS) this.addActor(t.id, createPerson(t.id, t.look), false);

    window.addEventListener("resize", () => this.resize());
    window.addEventListener("keydown", (e) => {
      this.keys.add(e.key.toLowerCase());
      if ((e.key === "e" || e.key === " " || e.key === "Enter") && !this.paused) this.interact();
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    host.addEventListener("wheel", (e) => (this.zoom = Math.max(0.45, Math.min(1.6, this.zoom + Math.sign(e.deltaY) * 0.08))), { passive: true });
    this.resize();
    this.renderer.setAnimationLoop(() => this.tick());
  }

  onInteract: (i: Interact) => void = () => {};

  interact() {
    if (this.current && !this.paused) this.onInteract(this.current);
  }

  zoomBy(d: number) {
    this.zoom = Math.max(0.45, Math.min(1.6, this.zoom + d));
  }

  private addActor(id: string, h: Human, label: boolean) {
    this.scene.add(h.root);
    h.root.visible = false;
    let el: HTMLDivElement | undefined;
    if (label) {
      el = document.createElement("div");
      el.className = "name-label";
      el.textContent = npcName(id);
      this.labels.appendChild(el);
    }
    this.actors.set(id, { id, h, label: el, home: { x: 0, z: 0 }, target: null, wait: 0, seat: null, active: false });
  }

  setPlayer(g: Gender) {
    if (this.player) this.scene.remove(this.player.root);
    this.player = createPerson(`player_${g}`, PLAYER_LOOKS[g]);
    this.scene.add(this.player.root);
  }

  resize() {
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 55 : 40;
    this.camera.updateProjectionMatrix();
  }

  hideAll() {
    for (const a of this.actors.values()) {
      a.active = false;
      a.h.root.visible = false;
      a.seat = null;
      if (a.label) a.label.style.display = "none";
    }
    this.occupied.clear();
  }

  standAt(id: string, x: number, z: number, rot: number, wander = false) {
    const a = this.actors.get(id)!;
    a.active = true;
    a.h.root.visible = true;
    a.h.setSitting(false);
    a.h.root.position.set(x, this.ground(x, z), z);
    a.h.root.rotation.y = rot;
    a.home = { x, z };
    a.target = null;
    a.wait = wander ? Math.random() * 4 : Infinity;
  }

  seatActor(id: string, seat: Seat) {
    const a = this.actors.get(id)!;
    a.active = true;
    a.h.root.visible = true;
    a.seat = seat;
    a.h.setSitting(true);
    a.h.root.position.set(seat.x, seat.y, seat.z);
    a.h.root.rotation.y = seat.rot;
    a.wait = Infinity;
    this.occupied.add(seat);
  }

  placePlayer(x: number, z: number, rot = Math.PI) {
    if (!this.player) return;
    this.standPlayer();
    this.player.root.position.set(x, this.ground(x, z), z);
    this.player.root.rotation.y = rot;
    this.snapCamera();
  }

  sitPlayer(seat: Seat) {
    if (!this.player) return;
    this.playerSeat = seat;
    this.player.setSitting(true);
    this.player.root.position.set(seat.x, seat.y, seat.z);
    this.player.root.rotation.y = seat.rot;
    this.occupied.add(seat);
  }

  standPlayer() {
    if (!this.player || !this.playerSeat) return;
    const s = this.playerSeat;
    this.occupied.delete(s);
    this.playerSeat = null;
    this.player.setSitting(false);
    this.player.root.position.set(s.x - Math.sin(s.rot) * 0.6, 0, s.z - Math.cos(s.rot) * 0.6);
  }

  nearestSeatedTo(seat: Seat): string | null {
    let best: string | null = null;
    let bd = Infinity;
    for (const a of this.actors.values()) {
      if (!a.seat || !CAST.some((c) => c.id === a.id)) continue;
      const d = Math.hypot(a.seat.x - seat.x, a.seat.z - seat.z);
      if (d < bd) {
        bd = d;
        best = a.id;
      }
    }
    return best;
  }

  setMarker(p: { x: number; z: number } | null) {
    this.markerOn = !!p;
    this.marker.visible = !!p;
    if (p) this.marker.position.set(p.x, 0, p.z);
  }

  facePlayer(id: string) {
    const a = this.actors.get(id);
    if (!a || a.seat || !this.player) return;
    const p = this.player.root.position;
    a.h.root.rotation.y = Math.atan2(p.x - a.h.root.position.x, p.z - a.h.root.position.z);
    this.player.root.rotation.y = Math.atan2(a.h.root.position.x - p.x, a.h.root.position.z - p.z);
  }

  /** Moves the player into a walkable after-school location (built on first use). */
  enterVenue(id: VenueId) {
    let v = this.venues.get(id);
    if (!v) {
      v = id === "stadium" ? buildStadium(this.scene) : id === "party" ? buildParty(this.scene) : buildPark(this.scene);
      this.venues.set(id, v);
    }
    this.hideAll();
    v.reset?.();
    this.venue = v;
    const sky = v.night ? 0x0d1424 : 0xbcd3e6;
    (this.scene.background as THREE.Color).setHex(sky);
    (this.scene.fog as THREE.Fog).color.setHex(sky);
    this.hemi.intensity = v.night ? 0.35 : 0.85;
    this.sun.intensity = v.night ? 0.5 : 2.4;
    this.placePlayer(v.spawn.x, v.spawn.z, v.spawn.rot);
    return v;
  }

  leaveVenue() {
    if (!this.venue) return;
    this.venue = null;
    this.follower = null;
    (this.scene.background as THREE.Color).setHex(0xbcd3e6);
    (this.scene.fog as THREE.Fog).color.setHex(0xbcd3e6);
    this.hemi.intensity = 0.85;
    this.sun.intensity = 2.4;
    this.hideAll();
    this.setMarker(null);
  }

  private ground(x: number, z: number) {
    return this.venue ? this.venue.heightAt(x, z) : 0;
  }

  private blocked(x: number, z: number, list: Box[]) {
    for (const b of list) if (x + R > b.x0 && x - R < b.x1 && z + R > b.z0 && z - R < b.z1) return true;
    return false;
  }

  private move(obj: THREE.Object3D, dx: number, dz: number, others = true) {
    const p = obj.position;
    const cols = this.venue?.colliders ?? this.school.colliders;
    if (this.blocked(p.x, p.z, cols)) {
      p.x += dx;
      p.z += dz;
      return;
    }
    const hitsActor = (x: number, z: number) => {
      if (!others) return false;
      for (const a of this.actors.values()) {
        if (!a.active || a.h.root === obj || a.id === this.follower) continue;
        const q = a.h.root.position;
        if (Math.hypot(q.x - x, q.z - z) < R * 1.8 && Math.hypot(q.x - p.x, q.z - p.z) >= Math.hypot(q.x - x, q.z - z)) return true;
      }
      return false;
    };
    if (!this.blocked(p.x + dx, p.z, cols) && !hitsActor(p.x + dx, p.z)) p.x += dx;
    if (!this.blocked(p.x, p.z + dz, cols) && !hitsActor(p.x, p.z + dz)) p.z += dz;
  }

  private snapCamera() {
    if (!this.player) return;
    const p = this.player.root.position;
    this.camera.position.set(p.x, 12 * this.zoom, p.z + 9.5 * this.zoom);
    this.camera.lookAt(p.x, 0.8, p.z);
  }

  private tick() {
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;
    if (!this.player) {
      this.renderer.render(this.scene, this.camera);
      return;
    }
    const pr = this.player.root;
    let ix = this.input.x, iz = this.input.y;
    if (this.keys.has("arrowleft") || this.keys.has("a")) ix -= 1;
    if (this.keys.has("arrowright") || this.keys.has("d")) ix += 1;
    if (this.keys.has("arrowup") || this.keys.has("w")) iz -= 1;
    if (this.keys.has("arrowdown") || this.keys.has("s")) iz += 1;
    const mag = Math.min(1, Math.hypot(ix, iz));
    let speed = 0;
    if (!this.paused && !this.playerSeat && mag > 0.1) {
      speed = 3.4 * mag;
      const nx = ix / Math.hypot(ix, iz), nz = iz / Math.hypot(ix, iz);
      this.move(pr, nx * speed * dt, nz * speed * dt);
      const want = Math.atan2(nx, nz);
      let d = want - pr.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      pr.rotation.y += d * Math.min(1, dt * 12);
    } else if (!this.paused && this.playerSeat && mag > 0.5) {
      this.standPlayer();
    }
    if (!this.playerSeat) pr.position.y += (this.ground(pr.position.x, pr.position.z) - pr.position.y) * Math.min(1, dt * 14);
    this.player.update(dt, speed);
    this.venue?.update(dt, t);

    for (const a of this.actors.values()) {
      if (!a.active) continue;
      let sp = 0;
      if (!a.seat && !this.paused) {
        if (a.id === this.follower) {
          const q = pr.position;
          a.home = { x: q.x, z: q.z };
          const d = Math.hypot(q.x - a.h.root.position.x, q.z - a.h.root.position.z);
          if ((d > 5 || (a.stuck ?? 0) > 0.8) && !this.blocked(q.x + 0.9, q.z + 0.4, this.venue?.colliders ?? this.school.colliders))
            (a.h.root.position.set(q.x + 0.9, q.y, q.z + 0.4), (a.stuck = 0));
          a.target = d > 1.6 ? { x: q.x + 0.9, z: q.z + 0.4 } : null;
          a.wait = Infinity;
        }
        if (a.target) {
          const q = a.h.root.position;
          const dx = a.target.x - q.x, dz = a.target.z - q.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.1) {
            a.target = null;
            a.wait = 2 + Math.random() * 5;
          } else {
            sp = a.id === this.follower ? 3 : 1.1;
            const before = q.clone();
            this.move(a.h.root, (dx / d) * sp * dt, (dz / d) * sp * dt);
            const stuck = before.distanceTo(q) < 1e-4;
            if (a.id === this.follower) a.stuck = stuck ? (a.stuck ?? 0) + dt : 0;
            if (stuck) a.target = null;
            a.h.root.rotation.y = Math.atan2(dx, dz);
          }
        } else if ((a.wait -= dt) <= 0) {
          a.target = this.venue
            ? { x: a.home.x + (Math.random() - 0.5) * 2.4, z: a.home.z + (Math.random() - 0.5) * 1.6 }
            : { x: a.home.x + (Math.random() - 0.5) * 3, z: Math.max(-2.2, Math.min(2.2, a.home.z + (Math.random() - 0.5) * 2)) };
        }
      }
      a.h.update(dt, sp);
      if (this.venue && !a.seat) {
        const q = a.h.root.position;
        const dance = this.venue.music && !sp && !this.paused ? Math.abs(Math.sin(t * 6 + q.x)) * 0.08 : 0;
        q.y = this.ground(q.x, q.z) + dance;
      }
    }

    // camera follow
    const f = this.venue?.camFocus;
    const p = f ? new THREE.Vector3(f.x, 0, f.z) : pr.position;
    const zoom = f ? f.zoom : this.zoom;
    const cy = 12 * zoom, cz = 9.5 * zoom;
    this.camera.position.lerp(new THREE.Vector3(p.x, cy + p.y, p.z + cz), Math.min(1, dt * 4));
    this.camera.lookAt(this.camera.position.x, 0.8 + this.camera.position.y - cy, this.camera.position.z - cz);
    this.sun.position.set(p.x + 8, 20, p.z + 6);
    this.sun.target.position.set(p.x, 0, p.z);

    if (!this.venue) for (const w of this.school.cutWalls) {
      const cut = w.z > p.z + 0.2 && Math.abs(w.obj.position.x - p.x) < 25;
      if (w.hide) {
        w.obj.visible = !cut;
        continue;
      }
      const sy = cut ? 0.1 : 1;
      w.obj.scale.y += (sy - w.obj.scale.y) * Math.min(1, dt * 10);
      w.obj.position.y = w.baseY * w.obj.scale.y;
    }

    if (this.markerOn) {
      const cone = this.marker.getObjectByName("cone")!;
      cone.position.y = 2.2 + Math.sin(t * 3) * 0.15;
      cone.rotation.y += dt * 2;
    }

    this.updateLabels();
    this.updatePrompt();
    this.renderer.render(this.scene, this.camera);
  }

  private project(x: number, y: number, z: number) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    const w = this.renderer.domElement.clientWidth, h = this.renderer.domElement.clientHeight;
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, on: v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 };
  }

  private updateLabels() {
    const p = this.player!.root.position;
    for (const a of this.actors.values()) {
      if (!a.label) continue;
      const q = a.h.root.position;
      const near = a.active && Math.hypot(q.x - p.x, q.z - p.z) < 10;
      if (!near) {
        a.label.style.display = "none";
        continue;
      }
      const s = this.project(q.x, (a.seat ? a.h.headY - 0.5 : a.h.headY) + 0.35, q.z);
      a.label.style.display = s.on ? "block" : "none";
      a.label.style.left = `${s.x}px`;
      a.label.style.top = `${s.y}px`;
      a.label.classList.toggle("talked", this.talked.has(a.id));
      a.label.classList.toggle("focus", this.current?.kind === "npc" && this.current.id === a.id);
    }
    if (this.markerOn && !this.paused) {
      const m = this.marker.position;
      const s = this.project(m.x, 1, m.z);
      if (s.on) this.arrow.style.display = "none";
      else {
        const w = this.renderer.domElement.clientWidth, h = this.renderer.domElement.clientHeight;
        const ang = Math.atan2(s.y - h / 2, s.x - w / 2);
        const top = Math.min(h / 2 - 20, w < 640 ? 150 : 110);
        const rx = Math.cos(ang) > 0 ? w / 2 - 80 : w / 2 - 40;
        const ry = Math.sin(ang) < 0 ? h / 2 - top : h / 2 - 40;
        const k = Math.min(Math.abs(rx / Math.cos(ang)), Math.abs(ry / Math.sin(ang)));
        this.arrow.style.display = "block";
        this.arrow.style.left = `${w / 2 + Math.cos(ang) * k}px`;
        this.arrow.style.top = `${h / 2 + Math.sin(ang) * k}px`;
        this.arrow.style.transform = `translate(-50%,-50%) rotate(${ang}rad)`;
      }
    } else this.arrow.style.display = "none";
  }

  private updatePrompt() {
    let next: Interact | null = null;
    let label: string | null = null;
    if (!this.paused && this.player && !this.playerSeat) {
      const p = this.player.root.position;
      let bd = 1.7;
      for (const a of this.actors.values()) {
        if (!a.active || !a.label) continue;
        const d = Math.hypot(a.h.root.position.x - p.x, a.h.root.position.z - p.z);
        if (d < bd) {
          bd = d;
          next = { kind: "npc", id: a.id };
          label = `Talk to ${npcName(a.id)}`;
        }
      }
      if (this.venue)
        for (const sp of this.venue.spots) {
          const d = Math.hypot(sp.x - p.x, sp.z - p.z);
          if (d < (sp.r ?? 1.2) && d < bd + 0.3) {
            bd = d;
            next = { kind: "spot", id: sp.id };
            label = sp.label;
          }
        }
      const seats = !this.venue && this.seatRoom && inRoom(this.school.rooms[this.seatRoom], p.x, p.z)
        ? this.seatTables ? this.school.tables.flatMap((t) => t.seats) : this.school.rooms[this.seatRoom].seats
        : [];
      let sd = 1.0;
      for (const s of seats) {
        if (this.occupied.has(s)) continue;
        const d = Math.hypot(s.x - p.x, s.z - p.z);
        if (d < sd && d < bd + 0.3) {
          sd = d;
          next = { kind: "seat", seat: s };
          label = s.table ? "Sit here" : "Take a seat";
        }
      }
    }
    const changed = JSON.stringify(next) !== JSON.stringify(this.current);
    this.current = next;
    if (changed) this.onPrompt(label);
  }
}
