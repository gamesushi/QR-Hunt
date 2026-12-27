import { expect, it } from "vitest";
import { trials } from "../../app/play/routes";
import { projectSchema, solves, validate } from "../../server/studio/model";
import { templates } from "../../app/studio/templates";

it("provides three complete offline routes without changing venue QR checkpoints", () => {
  const paths = {
    town: ["8325", "13", "1", "34", "1476"],
    museum: ["629", "2", "7", "369"],
    mall: ["1224", "1", "AFEC", "442"],
  };
  const routes = trials();
  expect(routes).toHaveLength(3);
  for (const route of routes) {
    expect(validate(projectSchema.parse(route))).toEqual([]);
    expect(route.steps).toHaveLength(paths[route.type].length);
    route.steps.forEach((step, i) => {
      expect(step.mode).not.toBe("qr");
      expect(solves(step, paths[route.type][i], "")).toBe(true);
      expect(solves(step, "", "")).toBe(false);
    });
  }
  expect(
    templates()
      .flatMap((r) => r.steps)
      .filter((s) => s.mode === "qr")
  ).toHaveLength(4);
});
