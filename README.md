# Hallways — a high school life sim

A browser game about one thing: surviving (and owning) high school.

- Pick your character (brown hair / green eyes, or blonde hair / brown eyes) and your starting year: freshman, sophomore, junior or senior.
- Walk the school in a tilted top-down 3D view with the on-screen joystick (or WASD / arrow keys). Find your class, take a seat, and see what happens.
- Twelve students with their own personalities and realistic portraits. Talk, joke, flirt, roast, make friends, make enemies, start rivalries.
- Your choices are remembered: what you say on day 1 shows up on day 3, at the Friday party, at the dance, and in your "ten years later" epilogue.
- Lunch: pick your table, pick your people.
- After school: hangouts with friends, dates, parties, clubs, Friday night football, and Homecoming / Prom.

Progress is saved automatically in the browser.

## Play

Hosted on GitHub Pages: https://hamonk.github.io/life-simulator/ (enable it once in **Settings → Pages → Source: GitHub Actions**).

## Develop

```bash
npm install
npm run dev     # http://localhost:5173/life-simulator/
npm test
npm run build
```

Realistic 3D people are MakeHuman models (`public/models/people/*.glb`, credits in `public/models/people/CREDITS.md`).
To regenerate them you need Blender 4.2 + the MPFB extension and the asset packs (see `tools/characters/NOTES.md`), then run
`tools/characters/build_all.sh` (or `build_all.sh <id>` for one character). `pose.html` (dev server only) previews walk/sit poses.

Code map:

- `src/world/people.ts` — loads the 3D people and animates their bones (walk, idle, sit)
- `src/game/cast.ts` — students, teachers, their looks, lines and conversation topics
- `src/game/story.ts` — story events across the 10-day semester (rumors, the party, the election, the dance...)
- `src/game/scenes.ts` — class, lunch and after-school scenes, yearbook titles and the future epilogue
- `src/game/talk.ts` — conversations when you walk up to someone
- `src/world/` — the 3D school (three.js), characters and camera
- `public/img/` — AI-generated portraits and scene backgrounds
