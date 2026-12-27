import { z } from "zod";

const field = (max = 100) => z.string().trim().min(1).max(max);
const pair = (max: number) => z.object({ zh: field(max), ja: field(max) });
const lat = z.number().min(-90).max(90);
const lng = z.number().min(-180).max(180);
const stage = z
  .object({
    kind: z.enum(["A", "B", "C"]),
    clue: pair(600),
    hint: pair(300).optional(),
    answers: z.array(field()).max(30),
    place: field(),
    lat,
    lng,
    radius: z.number().min(10).max(500),
  })
  .refine((s) => s.kind === "A" || s.answers.length > 0);
export const courseSchema = z
  .object({
    title: pair(60),
    intro: pair(500),
    city: field(40),
    meeting: field(),
    capacity: z.number().int().min(2).max(10),
    start: z.number().int(),
    end: z.number().int(),
    stages: z.array(stage).min(1).max(30),
  })
  .refine((c) => c.start < c.end);
export type Course = z.infer<typeof courseSchema>;
export type Pair = Course["title"];

const index = z.number().int().nonnegative();
const user = field();
const gps = z.object({ lat, lng, accuracy: z.number().positive(), at: z.number().int() });
export const actionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("create"),
    name: field(24),
    bio: field(120),
    language: z.enum(["zh", "ja", "both"]).optional(),
  }),
  z.object({ type: z.literal("apply"), team: field(), bio: field(120) }),
  z.object({ type: z.literal("approve"), user }),
  z.object({ type: z.literal("reject"), user }),
  z.object({ type: z.literal("leave") }),
  z.object({ type: z.literal("start") }),
  z.object({ type: z.literal("pause") }),
  z.object({ type: z.literal("resume") }),
  z.object({ type: z.literal("end") }),
  z.object({ type: z.literal("hint"), index }),
  z.object({ type: z.literal("answer"), index, text: field() }),
  z.object({ type: z.literal("scan"), index, code: field(), gps: gps.optional() }),
  z.object({ type: z.literal("verify"), team: field(), index, text: field(200) }),
  z.object({ type: z.literal("replace"), index }),
  z.object({ type: z.literal("chat"), text: field(400) }),
  z.object({ type: z.literal("announce"), text: field(400) }),
  z.object({ type: z.literal("contact"), user, text: z.string().trim().max(120) }),
  z.object({ type: z.literal("block"), user }),
  z.object({ type: z.literal("report"), user, text: field(200) }),
]);
export type Action = z.infer<typeof actionSchema>;
