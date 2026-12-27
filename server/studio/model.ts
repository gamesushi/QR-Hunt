import { z } from "zod";
const pair = z.object({ zh: z.string().max(1200), ja: z.string().max(1200) });
const image = z
  .string()
  .max(430000)
  .regex(/^$|^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/]+=*$/i);
const stepSchema = z.object({
  stamp: z.number().int().min(0).max(29).optional(),
  title: pair,
  spot: pair,
  directions: pair.optional(),
  partner: pair.optional(),
  clue: pair,
  hint: pair,
  second: pair,
  explain: pair,
  mode: z.enum(["text", "choice", "qr"]),
  answers: z.array(z.string().max(100)).max(30),
  options: z.array(pair).length(4),
  correct: z.number().int().min(0).max(3),
  image,
  difficulty: z.enum(["normal", "hard", "expert"]),
});
export const projectSchema = z.object({
  version: z.literal(1),
  type: z.enum(["museum", "mall", "town"]),
  venue: pair,
  title: pair,
  finish: pair,
  steps: z.array(stepSchema).min(1).max(30),
});
export type Project = z.infer<typeof projectSchema>;
export type Step = Project["steps"][number];
export type Pair = Step["title"];
export type Lang = keyof Pair;
export function validate(plan: Project) {
  const issues: { index: number; field: string; lang?: Lang }[] = [];
  function check(index: number, field: string, value: Pair) {
    for (const lang of ["zh", "ja"] as const) if (!value[lang].trim()) issues.push({ index, field, lang });
  }
  for (const k of ["venue", "title", "finish"] as const) check(-1, k, plan[k]);
  plan.steps.forEach((s, i) => {
    for (const k of ["title", "spot", "clue", "explain"] as const) check(i, k, s[k]);
    for (const k of ["hint", "second"] as const) if (s[k].zh.trim() || s[k].ja.trim()) check(i, k, s[k]);
    if (plan.type === "town") {
      for (const k of ["directions", "partner"] as const) {
        const value = s[k];
        if (value && (value.zh.trim() || value.ja.trim())) check(i, k, value);
      }
    }
    if (s.mode === "text" && !s.answers.some((a) => a.trim())) issues.push({ index: i, field: "answers" });
    if (s.mode === "choice") {
      s.options.forEach((v) => check(i, "options", v));
      for (const lang of ["zh", "ja"] as const)
        if (new Set(s.options.map((o) => normalize(o[lang]))).size < 4)
          issues.push({ index: i, field: "duplicate", lang });
    }
  });
  return issues;
}
function normalize(value: string) {
  return value.normalize("NFKC").trim().toLowerCase();
}
export function answerMatches(answers: string[], value: string) {
  const normalized = normalize(value);
  return !!normalized && answers.some((a) => normalize(a) === normalized);
}
export function publicStep(plan: Project, index: number) {
  const s = plan.steps[index];
  return {
    type: plan.type,
    title: plan.title,
    venue: plan.venue,
    count: plan.steps.length,
    index,
    current: s
      ? {
          title: s.title,
          spot: s.spot,
          directions: plan.type === "town" ? s.directions : undefined,
          partner: plan.type === "town" ? s.partner : undefined,
          mode: s.mode,
          clue: s.clue,
          hint: s.hint,
          second: s.second,
          image: s.image,
          options: s.mode === "choice" ? s.options : undefined,
        }
      : undefined,
    finish: !s ? plan.finish : undefined,
  };
}
export type Visit = ReturnType<typeof publicStep>;
export function solves(step: Step, input: string, qr: string) {
  if (step.mode === "qr") return !!qr && input === qr;
  return step.mode === "choice" ? input === String(step.correct) : answerMatches(step.answers, input);
}
