import type { GameState } from "./types";

export type RoomId = "english" | "chem" | "history" | "math" | "art" | "gym" | "cafeteria" | "lobby";

export interface Period {
  key: string;
  kind: "class" | "lunch" | "after";
  label: string;
  time: string;
  room: RoomId;
  subject?: string;
  teacher?: string;
}

export const ROOM_LABEL: Record<RoomId, string> = {
  english: "Room 101 · English",
  math: "Room 102 · Math",
  chem: "Room 103 · Chemistry Lab",
  history: "Room 104 · History",
  art: "Art Studio",
  gym: "Gymnasium",
  cafeteria: "Cafeteria",
  lobby: "Front Doors",
};

export const ROSTERS: Record<string, string[]> = {
  English: ["maddie", "jasmine", "chloe", "liam", "ava", "riley"],
  Chemistry: ["ethan", "sophia", "tyler", "jake", "zoe", "chloe"],
  History: ["maddie", "marcus", "ethan", "liam", "zoe", "jasmine"],
  Math: ["sophia", "riley", "ava", "tyler", "marcus", "chloe"],
  Gym: ["tyler", "jake", "zoe", "marcus", "maddie", "ava"],
  Art: ["chloe", "liam", "riley", "jasmine", "ethan", "ava"],
};

export interface Table {
  id: string;
  label: string;
  members: string[];
}

export function lunchTables(s: GameState): Table[] {
  const avaJoins = s.flags.ava_lunch_with;
  const tables: Table[] = [
    { id: "popular", label: "Popular table", members: ["maddie", "tyler", "jake", "jasmine"] },
    { id: "athletes", label: "Athletes", members: ["zoe", "marcus"] },
    { id: "brains", label: "Robotics & student council", members: ["ethan", "sophia"] },
    { id: "creatives", label: "Art & theater kids", members: ["chloe", "liam", "riley"] },
    { id: "corner", label: "Corner table", members: avaJoins ? [] : ["ava"] },
  ];
  if (typeof avaJoins === "string") tables.find((t) => t.id === avaJoins)?.members.push("ava");
  return tables;
}

export function periods(s: GameState): Period[] {
  const odd = s.day % 2 === 1;
  return [
    { key: "p1", kind: "class", label: "1st Period", time: "8:00 AM", room: "english", subject: "English", teacher: "t_lopez" },
    { key: "p2", kind: "class", label: "2nd Period", time: "9:10 AM", room: "chem", subject: "Chemistry", teacher: "t_harris" },
    { key: "lunch", kind: "lunch", label: "Lunch", time: "11:30 AM", room: "cafeteria" },
    odd
      ? { key: "p3", kind: "class", label: "3rd Period", time: "12:20 PM", room: "history", subject: "History", teacher: "t_patel" }
      : { key: "p3", kind: "class", label: "3rd Period", time: "12:20 PM", room: "math", subject: "Math", teacher: "t_chen" },
    odd
      ? { key: "p4", kind: "class", label: "4th Period", time: "1:30 PM", room: "gym", subject: "Gym", teacher: "t_dunn" }
      : { key: "p4", kind: "class", label: "4th Period", time: "1:30 PM", room: "art", subject: "Art", teacher: "t_okafor" },
    { key: "after", kind: "after", label: "After School", time: "3:00 PM", room: "lobby" },
  ];
}

export const currentPeriod = (s: GameState): Period => periods(s)[Math.min(s.phase, 5)];

export function hallwayCrowd(s: GameState): string[] {
  const ids = ["maddie", "tyler", "jasmine", "ethan", "chloe", "marcus", "riley", "sophia", "jake", "ava", "liam", "zoe"];
  const seed = s.day * 7 + s.phase * 3;
  return ids.filter((_, i) => (i + seed) % 3 !== 0);
}
