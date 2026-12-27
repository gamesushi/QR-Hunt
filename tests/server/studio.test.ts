import { describe, it, expect } from "vitest";
import { validate, answerMatches, publicStep } from "../../server/studio/model";
import { templates } from "../../app/studio/templates";

describe("venue studio", () => {
  it("validates all templates, without requiring GPS or a team", () => {
    for (const plan of templates()) expect(validate(plan)).toEqual([]);
  });
  it("only shares current town directions and checks bilingual partner details", () => {
    const plan = templates()[2];
    const view = publicStep(plan, 0);
    expect(view.current?.directions?.zh).toContain("1.6 km");
    expect(JSON.stringify(view)).not.toContain("川辺染工房");
    plan.steps[1].partner!.ja = "";
    expect(validate(plan)).toContainEqual({ index: 1, field: "partner", lang: "ja" });
  });
  it("reports missing translations and missing accepted answers by stage", () => {
    const plan = templates()[0];
    plan.steps[1].title.ja = "";
    plan.steps[0].answers = [];
    expect(validate(plan)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ index: 1, field: "title" }),
        expect.objectContaining({ index: 0, field: "answers" }),
      ])
    );
  });
  it("keeps solution, next clue and redemption instructions out of the visitor response", () => {
    const plan = templates()[0];
    const step = publicStep(plan, 0);
    expect(step.current).not.toHaveProperty("answers");
    expect(step.current).not.toHaveProperty("explain");
    expect(step.finish).toBeUndefined();
    expect(step.current?.title).toEqual(plan.steps[0].title);
    expect(JSON.stringify(step)).not.toContain(plan.steps[1].clue.zh);
    expect(publicStep(plan, plan.steps.length).finish).toEqual(plan.finish);
  });
  it("preserves leading zeros and supports both scripts and full-width input", () => {
    expect(answerMatches(["038", "春"], " ０３８ ")).toBe(true);
    expect(answerMatches(["038"], "38")).toBe(false);
    expect(answerMatches(["foo"], "ＦＯＯ")).toBe(true);
    expect(answerMatches([" "], " ")).toBe(false);
  });
});
