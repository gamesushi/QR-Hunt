import Fastify from "fastify";
import { afterAll, beforeAll, expect, it } from "vitest";
import { nanoid } from "nanoid";
import { cityRoutes } from "../../server/api/routes/city";
import { initializeDatabase, closeDatabase, getDatabase } from "../../server/db/database";

const app = Fastify();
const original = process.env.DATA_DIR;
beforeAll(async () => {
  process.env.DATA_DIR = "./tests/test-data-city-api";
  await initializeDatabase();
  await app.register(cityRoutes);
});
afterAll(async () => {
  await app.close();
  closeDatabase();
  if (original === undefined) delete process.env.DATA_DIR;
  else process.env.DATA_DIR = original;
});

it("publishes a bilingual race and commits only one finish per team", async () => {
  async function register() {
    const res = await app.inject({
      method: "POST",
      url: "/login",
      payload: { name: nanoid(), password: nanoid(), register: true },
    });
    expect(res.statusCode).toBe(200);
    return { authorization: "Bearer " + res.json().token };
  }
  const [host, a, b] = await Promise.all([register(), register(), register()]);
  const hostId = (await app.inject({ url: "/events", headers: host })).json().player.id;
  getDatabase().prepare("UPDATE city_players SET city='東京' WHERE id=?").run(hostId);
  const title = { zh: "浅草之谜", ja: "浅草の謎" };
  const payload = {
    title,
    city: "東京",
    meeting: "集合",
    intro: title,
    capacity: 3,
    start: Date.now() - 500,
    end: Date.now() + 90000,
    stages: [{ kind: "A", clue: title, place: "雷門", lat: 35, lng: 139, radius: 40, answers: [] }],
  };
  const publish = (headers: typeof host) => app.inject({ method: "POST", url: "/events", headers, payload });
  expect((await publish(a)).statusCode).toBe(403);
  const url = "/events/" + (await publish(host)).json().id;
  const post = (headers: typeof host, action: object) =>
    app.inject({ method: "POST", url, headers, payload: action });
  for (const [name, headers] of [
    ["甲", a],
    ["乙", b],
  ] as const) {
    expect((await post(headers, { type: "create", name, bio: "hello", language: "both" })).statusCode).toBe(
      200
    );
  }
  const control = await post(host, { type: "start" });
  const code = control.json().manage.stages[0].code;
  const publicState = (await app.inject({ url })).body;
  expect(publicState).not.toContain("雷門");
  expect(publicState).not.toContain(code);
  expect((await post(a, { type: "pause" })).statusCode).toBe(409);
  const scan = { type: "scan", code, index: 0 };
  const results = await Promise.all([post(a, scan), post(a, scan), post(b, scan)]);
  expect(results.map((r) => r.statusCode).sort()).toEqual([200, 200, 409]);
  closeDatabase();
  await initializeDatabase();
  const board = (await app.inject({ url })).json().board;
  expect(board.map((team: { rank: number }) => team.rank)).toEqual([1, 2]);
});
