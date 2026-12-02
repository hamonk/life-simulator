import "./style.css";
import { CAST, TEACHERS, fullName, npc, portrait } from "./game/cast";
import { apply, clearSave, markUsed, fmt, label, load, newGame, rel, relStatus, save, weekday, YEARS } from "./game/state";
import { currentPeriod, hallwayCrowd, lunchTables, ROOM_LABEL, ROSTERS } from "./game/schedule";
import { EVERY_SEMESTER, findEvent } from "./game/story";
import { matchChoice, freeReply } from "./game/typed";
import { activeQuests, QUESTS, resetSemesterQuests, stepText, updateQuests } from "./game/quests";
import { talkScene } from "./game/talk";
import { outingFor, type Outing } from "./game/outings";
import { afterScene, afterSchoolPlans, futureLines, genericClass, genericLunch, nextYear, semesterTitles } from "./game/scenes";
import { N, scene as mkScene } from "./game/dsl";
import type { EventCtx, Gender, GameState, Plan, Scene, StatKey, Trigger, Year } from "./game/types";
import { World, type Interact } from "./world/world";
import { Joystick } from "./ui/joystick";

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;
const IMG = (p: string) => `${import.meta.env.BASE_URL}img/${p}`;
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const screen = $("#screen");
const hud = $("#hud");
const actionBtn = $<HTMLButtonElement>("#action");

new MutationObserver(() => document.body.classList.toggle("overlay", screen.childElementCount > 0)).observe(screen, { childList: true });
const world = new World($("#game"), $("#labels"));
const stick = new Joystick($("#joystick"), $("#joystick .knob"), 50);
let s: GameState = null as unknown as GameState;

setInterval(() => {
  world.input.x = stick.x;
  world.input.y = stick.y;
}, 16);

world.onPrompt = (l) => {
  actionBtn.classList.toggle("hidden", !l);
  if (l) actionBtn.textContent = l;
};
actionBtn.addEventListener("click", () => world.interact());
world.onInteract = (i) => interact(i);
$("#zoom-in").addEventListener("click", () => world.zoomBy(-0.15));
$("#zoom-out").addEventListener("click", () => world.zoomBy(0.15));
$("#btn-phone").addEventListener("click", () => openPhone(activeQuests(s).length ? "quests" : "people"));
$("#btn-menu").addEventListener("click", openMenu);

function toast(lines: string[]) {
  const box = $("#toasts");
  for (const l of lines.slice(0, 4)) {
    const d = document.createElement("div");
    d.className = "toast";
    d.textContent = l;
    box.appendChild(d);
    setTimeout(() => d.remove(), 3000);
  }
  while (box.childElementCount > 4) box.firstElementChild!.remove();
}

// ---------------- Screens ----------------
function showTitle() {
  endOuting();
  hud.classList.add("hidden");
  world.paused = true;
  const saved = load();
  screen.innerHTML = `<div class="full" style="background-image:url(${IMG("scenes/school.jpg")})">
    <h1 class="logo">HALLWAYS</h1>
    <div class="tag">A high school life sim. Every choice follows you.</div>
    <button class="btn" id="new">New Game</button>
    ${saved ? `<button class="btn ghost" id="cont">Continue · Day ${saved.day}, ${saved.year}</button>` : ""}
  </div>`;
  $("#new").onclick = showCharacter;
  if (saved) $("#cont").onclick = () => begin(saved);
}

function showCharacter() {
  let g: Gender = "m";
  const names = { m: "Ryan", f: "Emma" };
  const render = () => {
    screen.innerHTML = `<div class="full" style="background-image:url(${IMG("scenes/school.jpg")})">
      <h2>Choose your character</h2>
      <div class="cards">
        ${(["m", "f"] as Gender[]).map((k) => `<button class="card ${g === k ? "sel" : ""}" data-g="${k}">
          <img src="${IMG(`portraits/player_${k}.jpg`)}" alt="">
          <div class="info"><h3>${k === "m" ? "Him" : "Her"}</h3><p>${k === "m" ? "Brown hair, green eyes." : "Blonde hair, brown eyes."}</p></div>
        </button>`).join("")}
      </div>
      <input class="name-input" id="pname" maxlength="16" value="${esc(names[g])}" aria-label="Your name">
      <button class="btn" id="next">Next</button>
    </div>`;
    screen.querySelectorAll<HTMLButtonElement>(".card").forEach((c) => (c.onclick = () => {
      names[g] = $<HTMLInputElement>("#pname").value;
      g = c.dataset.g as Gender;
      render();
    }));
    $("#next").onclick = () => showYear(g, $<HTMLInputElement>("#pname").value.trim() || names[g]);
  };
  render();
}

const YEAR_DESC: Record<Year, string> = {
  freshman: "Brand new. Nobody knows you yet, which means you can be anyone.",
  sophomore: "You know the halls. Now it's time to find your people.",
  junior: "Parties, prom, and the most drama of any year.",
  senior: "Last chance to make it legendary before graduation.",
};

function showYear(g: Gender, name: string) {
  screen.innerHTML = `<div class="full" style="background-image:url(${IMG("scenes/school.jpg")})">
    <h2>Which year do you start in?</h2>
    <div class="years">${YEARS.map((y) => `<button class="year" data-y="${y}"><h3>${y}</h3><p>${YEAR_DESC[y]}</p></button>`).join("")}</div>
    <button class="btn ghost" id="back" style="margin-top:18px">Back</button>
  </div>`;
  screen.querySelectorAll<HTMLButtonElement>(".year").forEach((b) => (b.onclick = () => begin(newGame(name, g, b.dataset.y as Year))));
  $("#back").onclick = showCharacter;
}

function begin(state: GameState) {
  s = state;
  world.setPlayer(s.player.gender);
  screen.innerHTML = "";
  hud.classList.remove("hidden");
  if (s.phase === 0 && !s.seen.length) startDay();
  else resumeDay();
}

// ---------------- Day flow ----------------
function startDay() {
  s.phase = 0;
  s.plans = [];
  s.talked = [];
  s.log = [];
  world.talked.clear();
  save(s);
  setupPhase();
  world.placePlayer(world.school.spawn.x, world.school.spawn.z);
  playAll("morning", passingCheck);
}

function playAll(at: Trigger, done: () => void) {
  const sc = pickEvent(at);
  if (sc) play(sc, () => playAll(at, done));
  else done();
}

function resumeDay() {
  world.talked = new Set(s.talked);
  if (s.phase >= 6) return endDay();
  if (s.phase >= 5) return afterSchool();
  setupPhase();
  world.placePlayer(world.school.spawn.x, world.school.spawn.z);
  world.paused = false;
}

function pickEvent(at: Trigger, ctx: EventCtx = {}): Scene | null {
  const ev = findEvent(s, at, ctx);
  if (!ev) return null;
  s.seen.push(ev.id);
  return ev.scene(s, ctx);
}

function setupPhase() {
  const p = currentPeriod(s);
  world.hideAll();
  toast(updateQuests(s));
  updateHud();
  if (p.kind === "after") return;
  const crowd = hallwayCrowd(s);
  const spots = world.school.hallSpots;
  let inside: string[] = [];
  if (p.kind === "class") {
    const room = world.school.rooms[p.room];
    inside = [...ROSTERS[p.subject!]];
    const order = [0, 2, 5, 7, 8, 10, 1, 3];
    inside.forEach((id, i) => world.seatActor(id, room.seats[order[i] % room.seats.length]));
    const ts = p.room === "gym" ? { x: 4, z: 9, rot: 0 } : room.teacherSpot;
    world.standAt(p.teacher!, ts.x, ts.z, ts.rot);
    world.seatRoom = p.room;
    world.seatTables = false;
    world.setMarker(room.door);
  } else {
    const tables = lunchTables(s);
    for (const t of tables) {
      const seats = world.school.tables.find((x) => x.id === t.id)!.seats;
      t.members.forEach((id, i) => world.seatActor(id, seats[[0, 4, 1, 3, 2, 5][i] % seats.length]));
      inside.push(...t.members);
    }
    world.seatRoom = "cafeteria";
    world.seatTables = true;
    world.setMarker(world.school.rooms.cafeteria.door);
  }
  crowd.filter((id) => !inside.includes(id)).forEach((id, i) => {
    const sp = spots[(i * 5 + s.day + s.phase) % spots.length];
    world.standAt(id, sp.x + (i % 2) * 0.8, sp.z, Math.random() * Math.PI * 2, true);
  });
}

/** Applies effects, then checks quests so new/finished quests show up immediately. */
function act(effects: Parameters<typeof apply>[1]) {
  const lines = apply(s, effects);
  lines.push(...updateQuests(s));
  toast(lines);
  updateHud();
}

function updateHud() {
  const p = currentPeriod(s);
  $("#hud-day").textContent = `${weekday(s)} · Day ${s.day} · ${s.year}`;
  $("#hud-period").textContent = outing ? `Tonight · ${outing.plan.label}` : `${p.label} · ${p.time}`;
  const where = ROOM_LABEL[p.room];
  const step = outing && outing.o.steps[outing.i];
  $("#hud-objective").innerHTML =
    (step ? esc(step.text) : p.kind === "class" ? `Get to <b>${where}</b> and take a seat` : p.kind === "lunch" ? `Lunch! Go to the <b>Cafeteria</b> and pick a table` : "School's out") + questLine();
}

function questLine() {
  const a = activeQuests(s)[0];
  return a?.next ? `<small class="quest">★ ${esc(a.q.title)}: ${esc(stepText(s, a.next.text))}</small>` : "";
}

function passingCheck() {
  const sc = pickEvent("passing");
  if (sc) play(sc, () => {
    if (s.flags.skip_class) {
      delete s.flags.skip_class;
      advancePhase(true);
    }
  });
  else world.paused = false;
}

function advancePhase(skipped = false) {
  world.standPlayer();
  s.phase++;
  s.talked = [];
  world.talked.clear();
  save(s);
  if (s.phase >= 5) return afterSchool();
  setupPhase();
  toast([skipped ? "You skipped class." : "*RIIING* The bell rings.", `Next: ${currentPeriod(s).label}`]);
  passingCheck();
}

function interact(i: Interact) {
  const p = currentPeriod(s);
  if (outing) return outingInteract(i);
  if (i.kind === "spot") return;
  if (i.kind === "npc") {
    world.facePlayer(i.id);
    world.talked.add(i.id);
    if (!s.talked.includes(i.id)) s.talked.push(i.id);
    return play(talkScene(s, i.id));
  }
  world.sitPlayer(i.seat);
  if (p.kind === "class") {
    const neighbor = world.nearestSeatedTo(i.seat) ?? undefined;
    const ctx: EventCtx = { neighbor, subject: p.subject, teacher: p.teacher };
    const sc = pickEvent("class", ctx) ?? genericClass(s, ctx);
    sc.title = `${p.subject} · ${TEACHERS.find((t) => t.id === p.teacher)?.name}`;
    play(sc, () => advancePhase());
  } else if (p.kind === "lunch") {
    const table = i.seat.table!;
    const members = lunchTables(s).find((t) => t.id === table)?.members ?? [];
    s.flags.last_table = table;
    markUsed(s, `table:${table}`);
    const sc = pickEvent("lunch", { table }) ?? genericLunch(s, members, table);
    play(sc, () => advancePhase());
  }
}

// ---------------- Dialogue ----------------
function play(sc0: Scene, done?: () => void) {
  let sc = sc0;
  world.paused = true;
  actionBtn.classList.add("hidden");
  const finish = () => {
    screen.innerHTML = "";
    world.paused = false;
    save(s);
    done?.();
  };
  const show = (key: string | undefined): void => {
    if (key === "@hub" && sc.rebuild) {
      sc = sc.rebuild();
      return show(sc.start ?? "start");
    }
    const node = key ? sc.nodes[key] : undefined;
    if (!node) return finish();
    if (node.effects) act(node.effects);
    const text = fmt(node.text, s);
    if (!text) return show(node.goto);
    const isPerson = node.who !== "narrator";
    const isNpc = CAST.some((c) => c.id === node.who);
    const who = isPerson ? `${esc(fullName(node.who))}${isNpc ? `<small>${relStatus(s, node.who)}</small>` : ""}` : "";
    const choices = (node.choices ?? []).filter((c) => !c.if || c.if(s));
    const bg = sc.bg ? `style="background-image:linear-gradient(rgba(0,0,0,.05),rgba(0,0,0,.45)),url(${IMG(`scenes/${sc.bg}.jpg`)})"` : "";
    screen.innerHTML = `<div class="dialog-wrap ${sc.bg ? "" : "dim"}" ${bg}>
      ${sc.title ? `<div class="scene-title">${esc(sc.title)}</div>` : ""}
      <div class="dialog">
        ${isPerson ? `<img class="portrait" src="${portrait(node.who)}" alt="">` : ""}
        <div class="body">
          ${who ? `<div class="who">${who}</div>` : ""}
          <div class="text ${isPerson ? "" : "narr"}">${esc(text).replace(/\*([^*]+)\*/g, "<em>$1</em>")}</div>
          <div class="choices">
            ${choices.length ? choices.map((c, k) => `<button class="choice" data-k="${k}">${esc(fmt(c.text, s))}</button>`).join("") : `<button class="choice cont" data-k="-1">Continue</button>`}
          </div>
          ${choices.length ? `<form class="typed"><input maxlength="140" placeholder="Or type your own answer..." aria-label="Type your answer"><button class="choice">Say</button></form>` : ""}
        </div>
      </div>
    </div>`;
    const pickChoice = (k: number) => {
      const c = choices[k];
      act(c.effects);
      show(c.goto);
    };
    screen.querySelectorAll<HTMLButtonElement>(".choices .choice").forEach((b) => (b.onclick = () => {
      const k = Number(b.dataset.k);
      if (k < 0) return show(node.goto);
      pickChoice(k);
    }));
    const form = screen.querySelector<HTMLFormElement>("form.typed");
    if (form) form.onsubmit = (e) => {
      e.preventDefault();
      const typed = form.querySelector("input")!.value.replace(/[*<>]/g, "").trim();
      if (!typed) return;
      const k = matchChoice(s, typed, choices);
      if (k >= 0) {
        toast([`You: "${typed}"`]);
        return pickChoice(k);
      }
      const speaker = isPerson ? node.who : "narrator";
      const r = isPerson ? freeReply(s, speaker, typed) : { line: "*Nobody quite knows what to say to that.*", effects: [] };
      sc.nodes.__typed = N(speaker, `*You: "${typed}"* ${r.line}`, undefined, key, r.effects);
      show("__typed");
    };
  };
  show(sc.start ?? "start");
}

// ---------------- After school & day end ----------------
function afterSchool() {
  world.paused = true;
  updateHud();
  const plans = afterSchoolPlans(s);
  screen.innerHTML = `<div class="full" style="background-image:url(${IMG("scenes/school.jpg")})">
    <div class="panel"><h2>After school</h2><p style="opacity:.8;margin-top:0">The final bell rings. What are you doing tonight?</p>
    ${plans.map((p, k) => `<button class="plan" data-k="${k}">${esc(p.label)}<small>${planHint(p.kind)}</small></button>`).join("")}
    </div></div>`;
  screen.querySelectorAll<HTMLButtonElement>(".plan").forEach((b) => (b.onclick = () => {
    const p = plans[Number(b.dataset.k)];
    const o = outingFor(s, p);
    if (o) startOuting(o, p);
    else play(afterScene(s, p), endDay);
  }));
}

// ---------------- Walkable after-school outings ----------------
let outing: { o: Outing; plan: Plan; i: number; busy?: boolean } | null = null;

function startOuting(o: Outing, plan: Plan) {
  outing = { o, plan, i: 0 };
  screen.innerHTML = "";
  hud.classList.remove("hidden");
  const v = world.enterVenue(o.venue);
  for (const [id, k] of o.guests) {
    const at = v.npcSpots[k % v.npcSpots.length];
    world.standAt(id, at.x, at.z, at.rot, true);
  }
  world.paused = false;
  toast([plan.label]);
  outingStep();
}

function outingStep() {
  if (!outing) return;
  const step = outing.o.steps[outing.i];
  const v = world.venue!;
  const spot = step.spot && v.spots.find((x) => x.id === step.spot);
  const who = step.npc && world.actors.get(step.npc)?.h.root.position;
  world.setMarker(spot ? { x: spot.x, z: spot.z } : who ? { x: who.x, z: who.z } : null);
  updateHud();
}

function outingDone() {
  if (!outing) return;
  const step = outing.o.steps[outing.i];
  if (step.done) toast([step.done]);
  if (step.npc && step.npc === outing.o.follow) world.follower = step.npc;
  outing.i++;
  if (outing.i < outing.o.steps.length) return outingStep();
  const { plan } = outing;
  world.setMarker(null);
  play(afterScene(s, plan), () => {
    endOuting();
    endDay();
  });
}

function endOuting() {
  outing = null;
  world.leaveVenue();
}

function outingInteract(i: Interact) {
  const o = outing!;
  const step = o.o.steps[o.i];
  if (i.kind === "seat") return;
  if (i.kind === "npc") {
    world.facePlayer(i.id);
    world.talked.add(i.id);
    return play(talkScene(s, i.id), () => step.npc === i.id && outingDone());
  }
  if (step.spot !== i.id) {
    if (o.o.extras[i.id] && !world.talked.has(`spot:${i.id}`)) {
      world.talked.add(`spot:${i.id}`);
      toast([o.o.extras[i.id]]);
    }
    return;
  }
  if (step.anim) {
    if (o.busy) return;
    o.busy = true;
    const secs = world.venue!.play(step.anim);
    world.setMarker(null);
    toast(["Kickoff! Watch the field..."]);
    const at = o.i;
    setTimeout(() => {
      o.busy = false;
      if (outing === o && o.i === at) outingDone();
    }, secs * 1000);
    return;
  }
  outingDone();
}

const planHint = (k: string) => ({ hangout: "Friends hangout", date: "Romance", party: "Party", game: "Friday night", dance: "The big night", club: "Club / practice", home: "Rest, homework, texting" })[k] ?? "";

function statBars() {
  return (["popularity", "kindness", "grades", "drama"] as StatKey[]).map((k) => `<div class="stat">${label(k)} <b style="float:right">${s.stats[k]}</b><div class="bar"><i style="width:${s.stats[k]}%"></i></div></div>`).join("");
}

function endDay() {
  world.paused = true;
  s.phase = 6;
  save(s);
  const lines = s.log.length ? s.log : ["A pretty normal day. In high school, that's rare."];
  screen.innerHTML = `<div class="full" style="background-image:url(${IMG("scenes/bedroom.jpg")})">
    <div class="panel"><h2>End of Day ${s.day}</h2>
      <h3 style="margin-bottom:4px">What happened today</h3><ul class="loglist">${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
      ${statBars()}
      <div class="row"><button class="btn" id="sleep">${s.day % 10 === 0 ? "End of semester" : "Sleep → next day"}</button></div>
    </div></div>`;
  $("#sleep").onclick = () => {
    if (s.day % 10 === 0) return semesterEnd();
    s.day++;
    screen.innerHTML = "";
    startDay();
  };
}

function semesterEnd() {
  const ny = nextYear(s);
  const titles = semesterTitles(s);
  screen.innerHTML = `<div class="full" style="background-image:url(${IMG("scenes/dance.jpg")})">
    <div class="panel"><h2>${s.year === "senior" ? "Graduation!" : "Semester complete"}</h2>
      <p style="opacity:.85">The yearbook remembers you as:</p>
      <div class="titles">${titles.map((t) => `<span>${esc(t)}</span>`).join("")}</div>
      ${peopleList(true)}
      <div class="row">
        ${ny ? `<button class="btn" id="ny">Start ${ny} year</button>` : ""}
        <button class="btn ghost" id="future">${s.year === "senior" ? "See your future" : "Peek at your future"}</button>
        <button class="btn ghost" id="restart">New game</button>
      </div>
    </div></div>`;
  if (ny) $("#ny").onclick = () => {
    s.year = ny;
    s.day = 1;
    s.semestersDone++;
    for (const k of ["dance_date", "dance_asked", "invited_party", "party_host", "confessed", "kissed_at_party", "crowned"]) delete s.flags[k];
    const every = EVERY_SEMESTER();
    s.seen = s.seen.filter((id) => !every.has(id));
    resetSemesterQuests(s);
    screen.innerHTML = "";
    startDay();
  };
  $("#future").onclick = showFuture;
  $("#restart").onclick = () => (clearSave(), showTitle());
}

function showFuture() {
  screen.innerHTML = `<div class="full" style="background-image:url(${IMG("scenes/park.jpg")})">
    <div class="panel"><h2>Ten years later...</h2><ul class="loglist">${futureLines(s).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
    <div class="row"><button class="btn" id="back">Back</button></div></div></div>`;
  $("#back").onclick = semesterEnd;
}

// ---------------- Phone & menu ----------------
function peopleList(compact = false) {
  const sorted = [...CAST].sort((a, b) => rel(s, b.id).friend + rel(s, b.id).romance - (rel(s, a.id).friend + rel(s, a.id).romance));
  return sorted.map((c) => {
    const r = rel(s, c.id);
    const st = relStatus(s, c.id);
    const fw = Math.abs(r.friend) / 2;
    return `<div class="person"><img src="${portrait(c.id)}" alt="">
      <div class="meta"><b>${esc(c.name)}</b><span class="status ${st.split(" ")[0]}">${st}</span>
        ${compact ? "" : `<div class="vibe">${esc(c.vibe)}</div>`}
        <div class="bar f"><i class="${r.friend < 0 ? "neg" : ""}" style="left:${r.friend < 0 ? 50 - fw : 50}%;width:${fw}%"></i></div>
        ${r.romance > 0 ? `<div class="bar r"><i style="width:${r.romance}%"></i></div>` : ""}
      </div></div>`;
  }).join("");
}

type PhoneTab = "people" | "quests" | "stats" | "today";
function questList() {
  const order = { active: 0, done: 1, failed: 2 } as const;
  const qs = QUESTS.filter((q) => s.quests[q.id]).sort((a, b) => order[s.quests[a.id]] - order[s.quests[b.id]]);
  if (!qs.length) return `<p style="opacity:.75">No quests yet. Talk to people. Something's always going on.</p>`;
  return qs.map((q) => {
    const st = s.quests[q.id];
    return `<div class="quest-card ${st}"><b>${esc(q.title)}</b> <span class="qs">${st === "active" ? "In progress" : st === "done" ? "Complete" : "Failed"}</span>
      <div class="vibe">${esc(fmt(q.blurb, s))}</div>
      <ul>${q.steps.map((x) => `<li class="${x.done(s) ? "ok" : ""}">${esc(stepText(s, x.text))}</li>`).join("")}</ul></div>`;
  }).join("");
}

function openPhone(tab: PhoneTab) {
  world.paused = true;
  const body = tab === "quests" ? questList() : tab === "people" ? `<p style="font-size:12px;opacity:.7;margin:0">Green bar: friendship (left of center = rivalry). Pink bar: romance.</p>${peopleList()}`
    : tab === "stats" ? `${statBars()}<p style="opacity:.75;font-size:14px">${s.dating ? `Dating ${npc(s.dating).first}.` : "Single."} ${s.plans.length ? `Plans tonight: ${s.plans.map((p) => p.label).join(", ")}.` : ""}</p>`
    : `<ul class="loglist">${(s.log.length ? s.log : ["Nothing big yet today."]).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`;
  screen.innerHTML = `<div class="full"><div class="panel">
    <div class="tabs">${(["quests", "people", "stats", "today"] as const).map((t) => `<button data-t="${t}" class="${t === tab ? "on" : ""}">${{ quests: "Quests", people: "People", stats: "You", today: "Today" }[t]}</button>`).join("")}
    <button id="close" style="margin-left:auto">✕</button></div>${body}</div></div>`;
  screen.querySelectorAll<HTMLButtonElement>(".tabs button[data-t]").forEach((b) => (b.onclick = () => openPhone(b.dataset.t as PhoneTab)));
  $("#close").onclick = () => {
    screen.innerHTML = "";
    world.paused = false;
  };
}

function openMenu() {
  world.paused = true;
  screen.innerHTML = `<div class="full"><div class="panel" style="text-align:center"><h2>Paused</h2>
    <p style="opacity:.8">Move with the joystick, WASD or arrow keys. Talk / sit with the yellow button, E or Space. Your game saves automatically.</p>
    <div class="row"><button class="btn" id="resume">Resume</button><button class="btn ghost" id="title">Save &amp; quit to title</button><button class="btn ghost" id="restart">Delete save &amp; restart</button></div></div></div>`;
  $("#resume").onclick = () => ((screen.innerHTML = ""), (world.paused = false));
  $("#title").onclick = () => (save(s), showTitle());
  $("#restart").onclick = () => (clearSave(), showTitle());
}

if (import.meta.env.DEV) Object.assign(window, { __world: world, __state: () => s, __outing: (p: Plan) => startOuting(outingFor(s, p)!, p), __new: (g: Gender, y: Year) => begin(newGame("Sam", g, y)) });
showTitle();
