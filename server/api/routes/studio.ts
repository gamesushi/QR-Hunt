import { nanoid } from "nanoid";
import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { authService } from "../../domain/services/AuthService.js";
import { getDatabase } from "../../db/database.js";
import { projectSchema, publicStep, solves, validate, type Project } from "../../studio/model.js";
import { AUTH } from "../../config/constants.js";

type Release = { id: string; plan: string; codes: string; published: number };
type Route = { Params: { id: string } };
const attempt = z.discriminatedUnion("action", [
  z.object({ action: z.literal("open") }),
  z.object({ action: z.literal("submit"), index: z.number().int().min(0), value: z.string().max(100) }),
]);
async function manager(req: FastifyRequest, reply: FastifyReply) {
  const code = req.headers["x-admin-code"];
  if (
    typeof code !== "string" ||
    !authService.validateAdminCode(code) ||
    (process.env.NODE_ENV === "production" && code === AUTH.DEFAULT_ADMIN_CODE)
  )
    return reply.code(403).send({ error: "denied" });
}
export async function studioRoutes(app: FastifyInstance) {
  app.addHook("onRequest", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  app.post("/releases", { preHandler: manager, bodyLimit: 4 * 1024 * 1024 }, async (req, reply) => {
    const result = projectSchema.safeParse(req.body);
    if (!result.success || validate(result.data).length) return reply.code(400).send({ error: "invalid" });
    const id = nanoid();
    const plan = result.data;
    const codes = plan.steps.map((s) => (s.mode === "qr" ? nanoid() : null));
    getDatabase()
      .prepare("INSERT INTO venue_releases VALUES (?,?,?,?)")
      .run(id, JSON.stringify(plan), JSON.stringify(codes), Date.now());
    return { id, codes };
  });
  app.get("/releases", { preHandler: manager }, async () => {
    const db = getDatabase();
    const rows = db.prepare("SELECT * FROM venue_releases ORDER BY published DESC").all() as Release[];
    const buckets = db
      .prepare("SELECT release, position, COUNT(*) AS sessions FROM venue_visits GROUP BY release, position")
      .all() as { release: string; position: number; sessions: number }[];
    const progress = new Map<string, number[]>();
    for (const { release, position, sessions } of buckets) {
      const counts = progress.get(release) ?? [];
      counts[position] = sessions;
      progress.set(release, counts);
    }
    return rows.map(({ id, plan, codes, published }) => {
      const p: Project = JSON.parse(plan);
      const counts = progress.get(id) ?? [];
      // A session at position k has passed precisely the first k checkpoints.
      const passed: number[] = [];
      let total = 0;
      for (let i = p.steps.length; i > 0; i--) {
        total += counts[i] ?? 0;
        passed[i - 1] = total;
      }
      return {
        id,
        title: p.title,
        codes: JSON.parse(codes),
        spots: p.steps.map((s) => s.spot),
        published,
        visits: total + (counts[0] ?? 0),
        completions: counts[p.steps.length] ?? 0,
        trail:
          p.type === "town"
            ? p.steps.map((s, i) => ({ partner: s.partner, directions: s.directions, passed: passed[i] }))
            : undefined,
      };
    });
  });
  app.delete<Route>("/releases/:id", { preHandler: manager }, async (req) => {
    getDatabase().prepare("DELETE FROM venue_releases WHERE id=?").run(req.params.id);
    return { ok: true };
  });
  app.post<Route>(
    "/visit/:id",
    { config: { rateLimit: { max: 90, timeWindow: "1 minute" } } },
    async (req, reply) => {
      const parsed = attempt.safeParse(req.body);
      if (!parsed.success) return reply.code(400).send({ error: "invalid" });
      const input = parsed.data;
      const id = req.params.id;
      const db = getDatabase();
      const release = db.prepare("SELECT plan,codes FROM venue_releases WHERE id=?").get(id) as
        | Release
        | undefined;
      if (!release) return reply.code(404).send({ error: "closed" });
      const p: Project = JSON.parse(release.plan);
      let token = req.headers.authorization?.replace(/^Bearer /, "") || "";
      const session = db
        .prepare("SELECT position FROM venue_visits WHERE token=? AND release=?")
        .get(token, id) as { position: number } | undefined;
      let index = session?.position ?? 0;
      if (input.action === "open") {
        if (!session) {
          token = nanoid(36);
          db.prepare("INSERT INTO venue_visits(token, release, updated) VALUES(?,?,?)").run(
            token,
            id,
            Date.now()
          );
        }
      } else {
        if (!session || index !== input.index || !p.steps[index])
          return reply.code(409).send({ error: "stale" });
        if (!solves(p.steps[index], input.value, JSON.parse(release.codes)[index]))
          return reply.code(422).send({ error: "wrong" });
        if (
          !db
            .prepare(
              "UPDATE venue_visits SET position=position+1,updated=? WHERE token=? AND release=? AND position=?"
            )
            .run(Date.now(), token, id, index).changes
        )
          return reply.code(409).send({ error: "stale" });
        index++;
      }
      return {
        token,
        visit: publicStep(p, index),
        journal: p.steps.slice(0, index).map((s) => ({ title: s.title, explain: s.explain })),
      };
    }
  );
}
