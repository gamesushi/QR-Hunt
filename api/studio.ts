import { createHmac, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { get, put, del, list, BlobPreconditionFailedError } from "@vercel/blob";
import { nanoid } from "nanoid";
import { z } from "zod";
import { projectSchema, publicStep, validate, solves, type Project } from "../server/studio/model.js";

const drafts = "studio/drafts.json";
const releases = "studio/releases/";
const progress = (id: string) => "studio/progress/" + id + ".json";
const saveSchema = z
  .object({
    revision: z.string().max(256).nullable(),
    shelf: z.object({
      projects: z.array(projectSchema).min(1).max(100),
      selected: z.number().int().min(0),
    }),
  })
  .refine(({ shelf }) => shelf.selected < shelf.projects.length);
const attempt = z.discriminatedUnion("action", [
  z.object({ action: z.literal("open") }),
  z.object({
    action: z.literal("submit"),
    index: z.number().int().min(0),
    value: z.string().max(100),
  }),
]);
type Release = {
  id: string;
  published: number;
  plan: Project;
  codes: (string | null)[];
};
type Positions = Record<string, number>;
async function read<T>(file: string) {
  const result = await get(file, { access: "private", useCache: false });
  if (!result) return null;
  if (result.statusCode !== 200) throw Error("storage");
  return {
    value: (await new Response(result.stream).json()) as T,
    revision: result.blob.etag,
  };
}
async function write(file: string, value: unknown, revision?: string | null) {
  const result = await put(file, JSON.stringify(value), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: !!revision,
    ifMatch: revision ?? undefined,
  });
  return result.etag;
}
async function reports() {
  const items = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: releases, cursor, limit: 8 });
    const rows = await Promise.all(
      page.blobs.map(async ({ pathname }) => {
        const release = await read<Release>(pathname);
        if (!release) return;
        const { id, plan, codes, published } = release.value;
        const stats = await read<Positions>(progress(id));
        const positions = Object.values(stats?.value ?? {});
        return {
          id,
          title: plan.title,
          codes,
          published,
          spots: plan.steps.map((s) => s.spot),
          visits: positions.length,
          completions: positions.filter((n) => n === plan.steps.length).length,
          trail:
            plan.type === "town"
              ? plan.steps.map((s, i) => ({
                  partner: s.partner,
                  directions: s.directions,
                  passed: positions.filter((n) => n > i).length,
                }))
              : undefined,
        };
      })
    );
    for (const row of rows) if (row) items.push(row);
    cursor = page.cursor;
  } while (cursor);
  return items.sort((a, b) => b.published - a.published);
}

const cookie = "__Host-machi";
const sign = (value: string, key: string) => createHmac("sha256", key).update(value).digest("base64url");
function equal(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
function authorized(header: string, key: string) {
  const part = header.split(/;\s*/).find((s) => s.startsWith(cookie + "="));
  if (!part) return false;
  const [expires, nonce, sig] = part.slice(cookie.length + 1).split(".");
  return !!sig && Number(expires) > Date.now() && equal(sign(expires + "." + nonce, key), sig);
}
// Best-effort burst limits per warm function instance.
const buckets = new Map<string, number>();
let minute = 0;
function limited(req: IncomingMessage, kind: string, max: number) {
  const now = Math.floor(Date.now() / 60000);
  if (now !== minute) {
    buckets.clear();
    minute = now;
  }
  const key = kind + ":" + req.headers["x-real-ip"];
  const count = (buckets.get(key) ?? 0) + 1;
  buckets.set(key, count);
  return count > max;
}
export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const send = (status: number, data: unknown) => {
    res.statusCode = status;
    res.end(JSON.stringify(data));
  };
  const fail = (code: number, error: string) => send(code, { error });
  const method = req.method;
  const params = new URL(req.url || "/", "https://localhost").searchParams;
  const kind = params.get("kind"),
    id = params.get("id") || "";
  const secret = process.env.STUDIO_ADMIN_CODE?.trim();
  if (!secret || secret.length < 24 || !process.env.BLOB_READ_WRITE_TOKEN) return fail(503, "configuration");
  if (method !== "GET") {
    const site = req.headers["sec-fetch-site"];
    if (
      (site && site !== "same-origin") ||
      !/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")
    )
      return fail(403, "denied");
    if (Number(req.headers["content-length"]) > 4100000) return fail(413, "size");
  }
  try {
    if (kind === "session") {
      let session = "";
      if (method === "POST") {
        if (limited(req, "login", 15)) return fail(429, "busy");
        const data = z.object({ code: z.string().max(128) }).safeParse(req.body);
        if (!data.success || !equal(data.data.code, secret)) return fail(401, "denied");
        const payload = String(Date.now() + 43200000) + "." + nanoid();
        session = payload + "." + sign(payload, secret);
      } else if (method !== "DELETE") return fail(405, "method");
      res.setHeader(
        "Set-Cookie",
        cookie +
          "=" +
          session +
          "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
          (session ? 43200 : 0)
      );
      return send(200, { ok: true });
    }
    if (kind === "visit" && method === "POST") {
      if (limited(req, "visit", 120)) return fail(429, "busy");
      const input = attempt.safeParse(req.body);
      if (!input.success || !/^[-_a-zA-Z0-9]{21}$/.test(id)) return fail(400, "invalid");
      const release = await read<Release>(releases + id + ".json");
      if (!release) return fail(404, "closed");
      const { plan, codes } = release.value;
      const bearer = /^Bearer ([-_a-zA-Z0-9]{36})$/.exec(req.headers.authorization || "")?.[1];
      for (let n = 0; n < 5; n++) {
        const record = await read<Positions>(progress(id));
        if (!record) return fail(404, "closed");
        const positions = record.value;
        const exists = !!bearer && Object.hasOwn(positions, bearer);
        const token = exists ? bearer : nanoid(36);
        let index = positions[token] ?? 0;
        if (input.data.action === "submit") {
          if (!exists || index !== input.data.index || !plan.steps[index]) return fail(409, "stale");
          if (!solves(plan.steps[index], input.data.value, codes[index] ?? "")) return fail(422, "wrong");
          index++;
        }
        if (!exists || input.data.action === "submit") {
          positions[token] = index;
          try {
            await write(progress(id), positions, record.revision);
          } catch (e) {
            if (e instanceof BlobPreconditionFailedError) continue;
            throw e;
          }
        }
        return send(200, {
          token,
          visit: publicStep(plan, index),
          journal: plan.steps.slice(0, index).map((s) => ({ title: s.title, explain: s.explain })),
        });
      }
      return fail(409, "retry");
    }
    if (!authorized(req.headers.cookie || "", secret)) return fail(401, "denied");
    if (kind === "drafts") {
      if (method === "GET") {
        const doc = await read(drafts);
        return send(200, {
          shelf: doc?.value ?? null,
          revision: doc?.revision ?? null,
        });
      }
      if (method === "PUT") {
        const data = saveSchema.safeParse(req.body);
        if (!data.success) return fail(400, "invalid");
        const { revision, shelf } = data.data;
        if (!revision && (await read(drafts))) return fail(409, "changed");
        return send(200, { revision: await write(drafts, shelf, revision) });
      }
    }
    if (kind === "releases") {
      if (method === "GET") return send(200, await reports());
      if (method === "POST") {
        const parsed = projectSchema.safeParse(req.body);
        if (!parsed.success || validate(parsed.data).length) return fail(400, "invalid");
        const plan = parsed.data;
        const key = nanoid();
        const codes = plan.steps.map((s) => (s.mode === "qr" ? nanoid() : null));
        await write(progress(key), {});
        await write(releases + key + ".json", {
          id: key,
          plan,
          codes,
          published: Date.now(),
        });
        return send(200, { id: key, codes });
      }
      if (method === "DELETE" && /^[-_a-zA-Z0-9]{21}$/.test(id)) {
        await del([releases + id + ".json", progress(id)]);
        return send(200, { ok: true });
      }
    }
    return fail(400, "invalid");
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError) return fail(409, "changed");
    console.error("Studio operation failed", e instanceof Error ? e.name : "unknown");
    return fail(503, "storage");
  }
}
