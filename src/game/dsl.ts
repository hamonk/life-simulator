import type { Choice, Cond, DNode, Effect, Scene, Text } from "./types";

export const N = (who: string, text: Text, choices?: Choice[], goto?: string, effects?: Effect[]): DNode => ({ who, text, choices, goto, effects });
export const C = (text: Text, effects?: Effect[], goto?: string, cond?: Cond): Choice => ({ text, effects, goto, if: cond });
export const F = (npc: string, friend = 0, romance = 0, extra: Omit<Effect, "npc" | "friend" | "romance"> = {}): Effect => ({ npc, friend, romance, ...extra });
export const S = (extra: Effect): Effect => extra;
export const scene = (id: string, nodes: Record<string, DNode>, bg?: string, title?: string): Scene => ({ id, nodes, bg, title, start: "start" });
export const pick = <T>(arr: T[], seed: number): T => arr[((seed % arr.length) + arr.length) % arr.length];
