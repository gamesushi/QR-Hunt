import type { FastifyInstance, FastifyRequest } from "fastify";
import { EventEmitter } from "node:events";
import { createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getDatabase } from "../../db/database.js";
import { actionSchema, courseSchema } from "../../city/model.js";
import { createRace, play, RuleError, summary, view, type Player, type Race } from "../../city/race.js";
import { requireAdminAuth } from "../middleware.js";
import { AUTH } from "../../config/constants.js";

const derive = promisify(scrypt);
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const token = (req: FastifyRequest) => digest(req.headers.authorization ?? "");
type Account = Player & { city: string | null };
function viewer(req: FastifyRequest) {
  return getDatabase()
    .prepare(
      `SELECT p.id,p.name,p.city FROM city_players p JOIN city_sessions s
    ON p.id=s.player WHERE s.token=? AND s.expires>?`
    )
    .get(token(req), Date.now()) as Account | undefined;
}
function read(id: string) {
  const row = getDatabase().prepare("SELECT snapshot FROM city_races WHERE id=?").get(id) as
    | { snapshot: string }
    | undefined;
  if (!row) throw new RuleError("missing");
  return JSON.parse(row.snapshot) as Race;
}
const login = z.object({
  name: z.string().trim().min(1).max(24),
  password: z.string().min(8).max(100),
  register: z.boolean(),
});
const grant = z.object({ id: z.string().min(1), city: z.string().trim().min(1).max(40) });
type Route = { Params: { id: string } };

export async function cityRoutes(app: FastifyInstance) {
  const changes = new EventEmitter();
  changes.setMaxListeners(500);
  app.addHook("onRequest", async (_req, reply) => {
    reply.header("Cache-Control", "private, no-store");
  });
  app.setErrorHandler((e, _req, reply) => {
    if (e instanceof RuleError) return reply.code(409).send({ error: e.message });
    if (e instanceof z.ZodError) return reply.code(400).send({ error: "invalid" });
    return reply.send(e);
  });
  app.post("/login", { config: { rateLimit: { max: 12, timeWindow: "1 minute" } } }, async (req, reply) => {
    const { name, password, register } = login.parse(req.body);
    const db = getDatabase();
    const existing = db.prepare("SELECT id,password FROM city_players WHERE name=?").get(name) as
      | { id: string; password: string }
      | undefined;
    const id = existing?.id ?? nanoid();
    const hash = (await derive(password, id, 64)) as Buffer;
    if (register) {
      if (
        existing ||
        !db
          .prepare("INSERT OR IGNORE INTO city_players (id,name,password) VALUES (?,?,?)")
          .run(id, name, hash.toString("hex")).changes
      )
        throw new RuleError("taken");
    } else if (!existing || !timingSafeEqual(hash, Buffer.from(existing.password, "hex"))) {
      return reply.code(401).send({ error: "login" });
    }
    const secret = nanoid(40);
    db.prepare("DELETE FROM city_sessions WHERE expires<=?").run(Date.now());
    db.prepare("INSERT INTO city_sessions VALUES (?,?,?)").run(
      digest("Bearer " + secret),
      id,
      Date.now() + 30 * 86400000
    );
    return { token: secret };
  });
  app.post("/logout", async (req) => {
    getDatabase().prepare("DELETE FROM city_sessions WHERE token=?").run(token(req));
    return { ok: true };
  });
  app.post("/grant", { preHandler: requireAdminAuth }, async (req) => {
    if (
      process.env.NODE_ENV === "production" &&
      (!process.env.ADMIN_CODE || process.env.ADMIN_CODE === AUTH.DEFAULT_ADMIN_CODE)
    )
      throw new RuleError("forbidden");
    const { id, city } = grant.parse(req.body);
    if (!getDatabase().prepare("UPDATE city_players SET city=? WHERE id=?").run(city, id).changes)
      throw new RuleError("missing");
    return { ok: true };
  });
  app.get("/events", async (req) => {
    const rows = getDatabase().prepare("SELECT snapshot FROM city_races ORDER BY rowid DESC").all() as {
      snapshot: string;
    }[];
    return {
      player: viewer(req) ?? null,
      events: rows.map((row) => summary(JSON.parse(row.snapshot), Date.now())),
    };
  });
  app.post("/events", async (req, reply) => {
    const player = viewer(req);
    const course = courseSchema.parse(req.body);
    if (!player?.city || player.city !== course.city) return reply.code(403).send({ error: "forbidden" });
    if (course.end <= Date.now()) throw new RuleError("invalid");
    const r = createRace(player.id, course);
    getDatabase().prepare("INSERT INTO city_races VALUES (?,?)").run(r.id, JSON.stringify(r));
    return { id: r.id };
  });
  app.get<Route>("/events/:id", async (req) => {
    const p = viewer(req);
    return view(read(req.params.id), p?.id ?? "", Date.now());
  });
  // Only signal a change. Private state is fetched using the player's bearer token.
  app.get<Route>("/events/:id/updates", async (req, reply) => {
    const id = req.params.id;
    read(id);
    reply.hijack();
    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    });
    const notify = () => reply.raw.write("data: update\n\n");
    const timer = setInterval(() => reply.raw.write(": ping\n\n"), 20000);
    changes.on(id, notify);
    reply.raw.on("close", () => {
      clearInterval(timer);
      changes.off(id, notify);
    });
    notify();
  });
  app.post<Route>(
    "/events/:id",
    { config: { rateLimit: { max: 60, timeWindow: "1 minute" } } },
    async (req, reply) => {
      const p = viewer(req);
      if (!p) return reply.code(401).send({ error: "login" });
      const a = actionSchema.parse(req.body);
      const db = getDatabase();
      const result = db
        .transaction(() => {
          const race = read(req.params.id);
          const now = Date.now();
          play(race, { id: p.id, name: p.name }, a, now);
          db.prepare("UPDATE city_races SET snapshot=? WHERE id=?").run(JSON.stringify(race), race.id);
          return view(race, p.id, now);
        })
        .immediate();
      changes.emit(req.params.id);
      return result;
    }
  );
}
