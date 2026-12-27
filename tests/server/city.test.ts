import { describe, expect, it } from "vitest";
import { createRace, play, view, type Race } from "../../server/city/race";
import { courseSchema, type Action } from "../../server/city/model";

const text = { zh: "灯", ja: "灯り" };
const course = {
  title: text,
  intro: text,
  city: "東京",
  meeting: "集合",
  capacity: 3,
  start: 100,
  end: 100000,
  stages: ["A", "B", "C"].map((kind, i) => ({
    kind,
    clue: { zh: "谜面" + i, ja: "問題" + i },
    hint: text,
    place: "hidden" + i,
    lat: 35,
    lng: 139,
    radius: 50,
    answers: i ? ["东京", "東京", "Tokyo"] : [],
  })),
};
function setup() {
  const race = createRace("host", courseSchema.parse(course));
  const act = (id: string, action: Action) => play(race, { id, name: id }, action, 200);
  act("a", { type: "create", name: "甲", bio: "hi" });
  act("b", { type: "create", name: "乙", bio: "hi" });
  act("c", { type: "apply", team: race.teams[0].id, bio: "hello" });
  act("a", { type: "approve", user: "c" });
  return { race, act, scan: (i: number) => ({ type: "scan" as const, index: i, code: race.stages[i].code }) };
}

describe("city race", () => {
  it("requires both languages and answers only where required", () => {
    expect(courseSchema.safeParse({ ...course, title: { ...text, ja: " " } }).success).toBe(false);
    expect(
      courseSchema.safeParse({ ...course, stages: [{ ...course.stages[1], answers: [] }] }).success
    ).toBe(false);
  });
  it("keeps future clues, targets, answers and tokens private across languages", () => {
    const { race, act, scan } = setup();
    expect(JSON.stringify(view(race, "c", 200))).not.toContain("問題0");
    expect(() => act("c", scan(0))).toThrow();
    act("host", { type: "start" });
    const data = JSON.stringify(view(race, "a", 200));
    for (const secret of ["問題1", "hidden0", "Tokyo", race.stages[0].code])
      expect(data).not.toContain(secret);
    expect(() => act("b", scan(2))).toThrow();
    act("a", scan(0));
    expect(() => act("c", scan(1))).toThrow();
    act("c", { type: "answer", index: 1, text: " ＴＯＫＹＯ " });
    expect(view(race, "a", 200).stage?.target?.place).toBe("hidden1");
    expect(view(race, "b", 200).stage?.target).toBeUndefined();
    act("a", scan(1));
    expect(() => act("a", scan(1))).toThrow();
    expect(race.teams[0].index).toBe(2);
  });
  it("checks proximity and ranks once, even within one millisecond", () => {
    const { race, act, scan } = setup();
    act("host", { type: "start" });
    for (const id of ["b", "a"]) {
      act(id, scan(0));
      act(id, { type: "answer", index: 1, text: "东京" });
      act(id, scan(1));
      act(id, { type: "answer", index: 2, text: "東京" });
      const gps = { lat: 35, lng: 139, accuracy: 10, at: 200 };
      for (const bad of [undefined, { ...gps, lat: 34 }, { ...gps, accuracy: 500 }, { ...gps, at: 60000 }]) {
        expect(() => act(id, { ...scan(2), gps: bad })).toThrow();
      }
      act(id, { ...scan(2), gps });
      expect(() => act(id, { ...scan(2), gps })).toThrow();
    }
    const copy: Race = JSON.parse(JSON.stringify(race));
    expect(view(copy, "c", 200).board.map((t) => t.name)).toEqual(["乙", "甲"]);
    expect(view(copy, "c", 200).mine?.rank).toBe(2);
  });
  it("keeps chat private and requires mutual contact consent", () => {
    const { race, act } = setup();
    act("a", { type: "chat", text: "private" });
    expect(JSON.stringify(view(race, "b", 200))).not.toContain("private");
    expect(() => act("b", { type: "start" })).toThrow();
    act("host", { type: "start" });
    act("host", { type: "end" });
    act("a", { type: "contact", user: "c", text: "contactA" });
    expect(JSON.stringify(view(race, "c", 200))).not.toContain("contactA");
    act("c", { type: "contact", user: "a", text: "contactC" });
    expect(JSON.stringify(view(race, "c", 200))).toContain("contactA");
    act("a", { type: "block", user: "c" });
    expect(JSON.stringify(view(race, "c", 200))).not.toContain("contactA");
  });
});
