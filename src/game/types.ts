export type Year = "freshman" | "sophomore" | "junior" | "senior";
export type Gender = "m" | "f";
export type StatKey = "popularity" | "kindness" | "grades" | "drama";

export interface Rel {
  friend: number;
  romance: number;
}

export type PlanKind = "hangout" | "date" | "party" | "club" | "game" | "dance" | "home";

export interface Plan {
  kind: PlanKind;
  npc?: string;
  label: string;
  scene?: string;
}

export interface GameState {
  version: 1;
  player: { name: string; gender: Gender };
  year: Year;
  day: number;
  phase: number;
  stats: Record<StatKey, number>;
  rels: Record<string, Rel>;
  flags: Record<string, number | string | boolean>;
  seen: string[];
  dating: string | null;
  plans: Plan[];
  log: string[];
  talked: string[];
  semestersDone: number;
}

export interface Effect {
  npc?: string;
  friend?: number;
  romance?: number;
  popularity?: number;
  kindness?: number;
  grades?: number;
  drama?: number;
  set?: Record<string, number | string | boolean>;
  log?: string;
  plan?: Plan;
  date?: string | null;
}

export type Text = string | ((s: GameState) => string);
export type Cond = (s: GameState) => boolean;

export interface Choice {
  text: Text;
  effects?: Effect[];
  goto?: string;
  if?: Cond;
}

export interface DNode {
  who: string;
  text: Text;
  choices?: Choice[];
  goto?: string;
  effects?: Effect[];
}

export interface Scene {
  id: string;
  bg?: string;
  title?: string;
  start?: string;
  nodes: Record<string, DNode>;
}

export type Trigger = "morning" | "passing" | "class" | "lunch" | "talk" | "after";

export interface StoryEvent {
  id: string;
  at: Trigger;
  npc?: string;
  subject?: string;
  phase?: string;
  when?: Cond;
  priority?: number;
  scene: (s: GameState, ctx: EventCtx) => Scene;
}

export interface EventCtx {
  neighbor?: string;
  table?: string;
  subject?: string;
  teacher?: string;
}
