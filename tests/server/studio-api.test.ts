import Fastify from "fastify";
import { afterAll, beforeAll, expect, it } from "vitest";
import { studioRoutes } from "../../server/api/routes/studio";
import { initializeDatabase, closeDatabase } from "../../server/db/database";
import { AUTH } from "../../server/config/constants";
import { templates } from "../../app/studio/templates";

const app = Fastify();
const original = process.env.DATA_DIR;
beforeAll(async () => {
  process.env.DATA_DIR = "./tests/test-data-studio-api";
  await initializeDatabase();
  await app.register(studioRoutes);
});
afterAll(async () => {
  await app.close();
  closeDatabase();
  if (original === undefined) delete process.env.DATA_DIR;
  else process.env.DATA_DIR = original;
});

it("counts each town checkpoint once per session and keeps the two partner codes distinct", async () => {
  const headers = { "x-admin-code": process.env.ADMIN_CODE || AUTH.DEFAULT_ADMIN_CODE };
  const { id, codes } = (
    await app.inject({ method: "POST", url: "/releases", headers, payload: templates()[2] })
  ).json();
  expect(codes[1]).toBeTruthy();
  expect(codes[3]).toBeTruthy();
  const visit = async (token = "", index?: number, value = "") =>
    app.inject({
      method: "POST",
      url: "/visit/" + id,
      headers: { authorization: "Bearer " + token },
      payload: index === undefined ? { action: "open" } : { action: "submit", index, value },
    });
  const { token } = (await visit()).json();
  const other = (await visit()).json().token;
  await visit(other, 0, "8325");
  await visit(other);
  expect((await visit(other, 1, codes[3])).statusCode).toBe(422);
  for (const [i, value] of ["8325", codes[1], "1", codes[3], "1476"].entries()) {
    expect((await visit(token, i, value)).statusCode).toBe(200);
  }
  const row = (await app.inject({ url: "/releases", headers }))
    .json()
    .find((r: { id: string }) => r.id === id);
  expect(row).toMatchObject({ visits: 2, completions: 1 });
  expect(row.trail.map((s: { passed: number }) => s.passed)).toEqual([2, 1, 1, 1, 1]);
  expect(row.trail[1].partner.ja).toBe("川辺染工房");
  await app.inject({ method: "DELETE", url: "/releases/" + id, headers });
});

it("keeps published routes separate and verifies each checkpoint in order", async () => {
  const headers = { "x-admin-code": process.env.ADMIN_CODE || AUTH.DEFAULT_ADMIN_CODE };
  const url = "/releases";
  const payload = templates()[1];
  expect((await app.inject({ url })).statusCode).toBe(403);
  expect((await app.inject({ method: "POST", url, payload })).statusCode).toBe(403);
  expect(
    (await app.inject({ method: "POST", url, payload: { ...payload, steps: [] }, headers })).statusCode
  ).toBe(400);
  const publish = async () => (await app.inject({ method: "POST", url, payload, headers })).json();
  const one = await publish(),
    two = await publish();
  const visit = (id: string, token = "", index?: number, value = "") =>
    app.inject({
      method: "POST",
      url: "/visit/" + id,
      headers: { authorization: "Bearer " + token },
      payload: index === undefined ? { action: "open" } : { action: "submit", index, value },
    });
  const { token, visit: first } = (await visit(one.id)).json();
  expect(first.index).toBe(0);
  expect((await visit(one.id, token, 1, "1")).statusCode).toBe(409);
  expect((await visit(two.id, token, 0, "1224")).statusCode).toBe(409);
  expect((await visit(one.id, token, 0, "1212")).statusCode).toBe(422);
  const choice = (await visit(one.id, token, 0, "１２２４")).json();
  expect(choice.visit.current).not.toHaveProperty("correct");
  expect(choice.journal).toHaveLength(1);
  expect((await visit(one.id, token, 0, "1224")).statusCode).toBe(409);
  expect((await visit(one.id, token)).json().visit.index).toBe(1);
  expect((await visit(one.id, token, 1, "1")).body).not.toContain(one.codes[2]);
  expect((await visit(one.id, token, 2, two.codes[2])).statusCode).toBe(422);
  expect((await visit(one.id, token, 2, one.codes[2])).statusCode).toBe(200);
  expect((await visit(one.id, token, 3, "442")).json().visit.finish).toEqual(payload.finish);
  const list = (await app.inject({ url, headers })).json();
  expect(list.find((r: { id: string }) => r.id === one.id)).toMatchObject({ visits: 1, completions: 1 });
  for (const { id } of [one, two]) {
    expect((await app.inject({ url: url + "/" + id, method: "DELETE", headers })).statusCode).toBe(200);
    expect((await visit(id, token)).statusCode).toBe(404);
  }
});
