import { nanoid } from "nanoid";
import type { Action, Course } from "./model.js";

export type Player = { id: string; name: string };
type Team = {
  language?: "zh" | "ja" | "both";
  id: string;
  name: string;
  bio: string;
  members: Player[];
  requests: (Player & { bio: string })[];
  index: number;
  answered: boolean;
  hint: boolean;
  rank?: number;
  finished?: number;
  chat: { by: Player; text: string }[];
  history: { by: string; at: number }[];
};
export type Race = Omit<Course, "stages"> & {
  stages: (Course["stages"][number] & { code: string })[];
  host: string;
  id: string;
  teams: Team[];
  started?: number;
  paused: boolean;
  ended?: number;
  contacts: Record<string, string>;
  blocked: string[];
  notices: string[];
  log: { by: string; at: number; text: string }[];
};

export function createRace(host: string, course: Course): Race {
  return {
    ...course,
    host,
    id: nanoid(),
    teams: [],
    paused: false,
    contacts: {},
    blocked: [],
    notices: [],
    log: [],
    stages: course.stages.map((s) => ({ ...s, code: nanoid() })),
  };
}
export class RuleError extends Error {}
function requireRule(value: unknown, key = "invalid"): asserts value {
  if (!value) throw new RuleError(key);
}
function distance(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((a.lng - b.lng) * rad) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
}
function normalize(value: string) {
  return value.normalize("NFKC").trim().toLowerCase();
}
function blocked(r: Race, a: string, b: string) {
  return r.blocked.includes(a + ":" + b) || r.blocked.includes(b + ":" + a);
}
function status(r: Race, now: number): "open" | "live" | "paused" | "ended" {
  if (r.ended || now >= r.end) return "ended";
  return !r.started ? "open" : r.paused ? "paused" : "live";
}
function advance(r: Race, t: Team, id: string, now: number) {
  t.history.push({ by: id, at: now });
  t.index++;
  t.answered = false;
  t.hint = false;
  if (t.index === r.stages.length) {
    t.finished = now;
    t.rank = 1 + r.teams.filter((x) => x.rank).length;
  }
}

// Mutations run inside the SQLite write transaction, after reading the current snapshot.
export function play(r: Race, p: Player, a: Action, now: number) {
  const id = p.id;
  const host = id === r.host;
  const state = status(r, now);
  const mine = r.teams.find((t) => t.members.some((m) => m.id === id));
  const audit = (text: string) => r.log.push({ by: id, at: now, text });
  if (a.type === "start" || a.type === "pause" || a.type === "resume" || a.type === "end") {
    requireRule(host, "forbidden");
    if (a.type === "start") {
      requireRule(state === "open" && r.teams.length);
      requireRule(now >= r.start, "early");
      r.started = now;
      r.teams.forEach((t) => {
        t.requests = [];
      });
    } else if (a.type === "end") {
      requireRule(state !== "ended");
      r.ended = now;
    } else {
      requireRule(state === (a.type === "pause" ? "live" : "paused"));
      r.paused = a.type === "pause";
    }
    audit(a.type);
    return;
  }
  if (a.type === "announce") {
    requireRule(host, "forbidden");
    r.notices = [a.text, ...r.notices].slice(0, 10);
    return;
  }
  if (a.type === "replace") {
    requireRule(host && state !== "ended" && r.stages[a.index]);
    r.stages[a.index].code = nanoid();
    audit("replace " + (a.index + 1));
    return;
  }
  if (a.type === "verify") {
    const team = r.teams.find((t) => t.id === a.team);
    requireRule(
      host &&
        state === "live" &&
        team &&
        team.index === a.index &&
        team.answered &&
        r.stages[a.index]?.kind === "C"
    );
    audit(team.name + " #" + (a.index + 1) + " " + a.text);
    advance(r, team, id, now);
    return;
  }
  if (a.type === "create" || a.type === "apply") {
    requireRule(!host && !mine && state === "open");
    const target = a.type === "apply" ? r.teams.find((t) => t.id === a.team) : undefined;
    if (a.type === "apply") requireRule(target && target.members.length < r.capacity, "full");
    if (a.type === "create") requireRule(!r.teams.some((t) => t.name === a.name), "taken");
    r.teams.forEach((t) => {
      t.requests = t.requests.filter((m) => m.id !== id);
    });
    if (a.type === "create") {
      r.teams.push({
        id: nanoid(),
        name: a.name,
        bio: a.bio,
        language: a.language,
        members: [p],
        requests: [],
        index: 0,
        answered: false,
        hint: false,
        chat: [],
        history: [],
      });
    } else target!.requests.push({ ...p, bio: a.bio });
    return;
  }
  requireRule(mine, "forbidden");
  if (a.type === "leave") {
    requireRule(state === "open");
    mine.members = mine.members.filter((m) => m.id !== id);
    if (!mine.members.length) r.teams = r.teams.filter((t) => t !== mine);
    return;
  }
  if (a.type === "approve" || a.type === "reject") {
    requireRule(state === "open" && mine.members[0].id === id);
    const person = mine.requests.find((m) => m.id === a.user);
    requireRule(person);
    if (a.type === "approve") {
      requireRule(mine.members.length < r.capacity, "full");
      mine.members.push({ id: person.id, name: person.name });
    }
    mine.requests = mine.requests.filter((m) => m.id !== a.user);
    return;
  }
  if (a.type === "chat") {
    requireRule(state !== "ended");
    mine.chat = [...mine.chat, { by: p, text: a.text }].slice(-80);
    return;
  }
  if (a.type === "contact" || a.type === "block" || a.type === "report") {
    requireRule(a.user !== id && mine.members.some((m) => m.id === a.user));
    const key = id + ":" + a.user;
    if (a.type === "report") {
      audit("report " + a.user + " " + a.text);
      return;
    }
    if (a.type === "block") {
      if (!r.blocked.includes(key)) r.blocked.push(key);
      delete r.contacts[key];
      delete r.contacts[a.user + ":" + id];
      return;
    }
    requireRule((mine.rank || state === "ended") && !blocked(r, id, a.user));
    if (a.text) r.contacts[key] = a.text;
    else delete r.contacts[key];
    return;
  }
  requireRule(state === "live" && mine.index === a.index && !mine.rank, "order");
  const s = r.stages[mine.index];
  if (a.type === "hint") {
    mine.hint = true;
    return;
  }
  if (a.type === "answer") {
    requireRule(s.kind !== "A" && s.answers.some((v) => normalize(v) === normalize(a.text)), "wrong");
    mine.answered = true;
    return;
  }
  requireRule((s.kind === "A" || mine.answered) && s.code === a.code, "order");
  if (s.kind === "C") {
    requireRule(
      a.gps &&
        Math.abs(a.gps.at - now) <= 30000 &&
        a.gps.accuracy <= s.radius &&
        distance(s, a.gps) <= s.radius,
      "gps"
    );
  }
  advance(r, mine, id, now);
}

export function summary(r: Race, now: number) {
  return {
    id: r.id,
    title: r.title,
    intro: r.intro,
    city: r.city,
    meeting: r.meeting,
    start: r.start,
    end: r.end,
    count: r.stages.length,
    capacity: r.capacity,
    requiresGps: r.stages.some((s) => s.kind === "C"),
    status: status(r, now),
    teams: r.teams.length,
  };
}
export function view(r: Race, id: string, now: number) {
  const host = r.host === id;
  const t = r.teams.find((team) => team.members.some((m) => m.id === id));
  const s = t && status(r, now) === "live" ? r.stages[t.index] : undefined;
  const board = r.teams
    .map((team) => ({
      id: team.id,
      name: team.name,
      bio: team.bio,
      language: team.language,
      size: team.members.length,
      index: team.index,
      rank: team.rank,
      elapsed: team.finished && r.started ? team.finished - r.started : undefined,
      applied: team.requests.some((m) => m.id === id),
      canVerify: host && team.answered && r.stages[team.index]?.kind === "C",
    }))
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || b.index - a.index);
  return {
    ...summary(r, now),
    board,
    started: r.started,
    notices: r.notices,
    manage: host ? { stages: r.stages, log: r.log } : undefined,
    mine: t
      ? {
          id: t.id,
          name: t.name,
          index: t.index,
          rank: t.rank,
          answered: t.answered,
          members: t.members.map((m) => ({
            ...m,
            blocked: blocked(r, id, m.id),
            offered: !!r.contacts[id + ":" + m.id],
            contact:
              !blocked(r, id, m.id) && r.contacts[id + ":" + m.id] ? r.contacts[m.id + ":" + id] : undefined,
          })),
          requests: t.members[0].id === id ? t.requests : [],
          chat: t.chat.filter((m) => !blocked(r, id, m.by.id)),
          history: t.history.map((h, i) => ({ ...h, place: r.stages[i].place })),
        }
      : undefined,
    stage: s
      ? {
          kind: s.kind,
          clue: s.clue,
          hasHint: !!s.hint,
          hint: t?.hint ? s.hint : undefined,
          target: t?.answered ? { place: s.place, lat: s.lat, lng: s.lng, radius: s.radius } : undefined,
        }
      : undefined,
  };
}
export type RaceView = ReturnType<typeof view>;
export type Summary = ReturnType<typeof summary>;
