import type { Arc, GameState } from "./types";

/** The first semester you play uses the intro storyline; every later year has its own. */
export const arcOf = (s: GameState): Arc => (s.semestersDone === 0 || s.year === "freshman" ? "intro" : s.year);
