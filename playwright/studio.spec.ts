import { test, expect } from "@playwright/test";

test("town link preserves existing projects and switches between route languages", async ({ page }) => {
  await page.goto("/studio?lang=zh");
  await page.waitForFunction(() => !!localStorage.getItem("machi-studio-1"));
  await page.getByLabel("关卡名称").fill("保留馆藏草稿");
  await page.evaluate(() => {
    const key = "machi-studio-1";
    const s = JSON.parse(localStorage.getItem(key)!);
    s.projects = s.projects.slice(0, 2);
    localStorage.setItem(key, JSON.stringify(s));
  });
  await page.goto("/studio?project=town&lang=zh");
  await expect(page.locator(".vs-project")).toHaveText("消失的蓝染商路");
  await expect(page.locator(".vs-stage")).toHaveCount(5);
  await page.locator(".vs-stage").nth(1).click();
  await page.getByLabel("合作单位（可选）").fill("染坊试点");
  await expect(page.locator(".vs-phone .vs-way")).toContainText("染坊试点");
  await page.locator(".vs-center").getByText("日本語", { exact: true }).click();
  await expect(page.locator(".vs-phone .vs-way")).toContainText("川辺染工房");
  await page.reload();
  await page.locator(".vs-stage").nth(1).click();
  await expect(page.locator(".vs-phone .vs-way")).toContainText("染坊试点");
  await page.locator(".vs-project").click();
  await expect(page.locator(".vs-shelf")).toHaveCount(3);
  await page
    .getByRole("dialog")
    .getByText(/失落的馆藏编号/)
    .click();
  await expect(page.getByLabel("关卡名称")).toHaveValue("保留馆藏草稿");
});

test("venue drafts support separate translations, ordering and validation", async ({ page }) => {
  await page.goto("/studio?lang=zh");
  await page.waitForFunction(() => !!localStorage.getItem("machi-studio-1"));
  const editor = page.locator(".vs-center");
  const preview = page.locator(".vs-phone");
  await editor.getByLabel("关卡名称").fill("青花编号");
  await expect(preview.getByRole("heading")).toHaveText("青花编号");
  await editor.getByRole("button", { name: "日本語" }).click();
  await expect(preview.getByRole("heading")).toHaveText("窯の順序");
  await page.reload();
  await expect(preview.getByRole("heading")).toHaveText("青花编号");
  await editor.getByRole("button", { name: "复制关卡" }).click();
  await expect(page.locator(".vs-stage")).toHaveCount(5);
  await editor.getByRole("button", { name: "下移" }).click();
  await expect(page.locator(".vs-stage").nth(2)).toHaveAttribute("aria-current", "true");
  await editor.getByLabel("关卡名称").fill("");
  await page.locator(".vs-check").click();
  await page
    .getByRole("dialog")
    .getByText(/03 · 标题 ZH/)
    .click();
  await expect(editor.getByLabel("关卡名称")).toHaveValue("");
  await page.locator(".vs-project").click();
  await page.getByRole("dialog").getByRole("button", { name: "购物中心", exact: true }).click();
  await expect(page.getByLabel("活动名称")).toHaveValue("");
  await page.getByLabel("活动名称").fill("冬季特展");
  await page.getByRole("button", { name: "完成", exact: true }).click();
  await expect(page.locator(".vs-project")).toContainText("冬季特展");
  await expect(page.locator(".vs-stage")).toHaveCount(1);
});

test("mall walkthrough from a mobile browser", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio?lang=zh");
  await page.waitForFunction(() => !!localStorage.getItem("machi-studio-1"));
  await page.locator(".vs-project").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText(/午夜橱窗计划/).click();
  await expect(page.locator(".vs-stage").first()).toContainText("停摆的钟");
  await page.getByRole("button", { name: "全程试玩" }).click();
  const answer = async (value: string) => {
    await dialog.getByLabel("游客答案").fill(value);
    await dialog.getByRole("button", { name: "提交答案" }).click();
  };
  await answer("0900");
  await expect(dialog.getByRole("alert")).toBeVisible();
  await answer("１２２４");
  await dialog.getByRole("button", { name: /B.*咖啡店/ }).click();
  await dialog.getByText("模拟扫描点位码").click();
  await answer("442");
  await expect(dialog.getByText("探索完成")).toBeVisible();
  await dialog.getByRole("button", { name: "日本語" }).click();
  await expect(dialog.getByRole("heading")).toHaveText("クリア");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("mobile itinerary supports sorting, editing, preview and validation without losing draft data", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/studio?lang=zh&project=town");
  const stages = page.locator(".vs-stage");
  const dialog = page.getByRole("dialog");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(stages).toHaveCount(5);
  await expect(page.locator(".vs-center")).toBeHidden();
  await expect(page.locator(".vs-dock")).toBeInViewport();
  await button("排序").click();
  await button("下移01").click();
  await expect(stages.first()).toContainText("风里的屋号");
  await button("完成").click();
  await stages.nth(1).click();
  await expect(stages.first()).toBeHidden();
  await page.getByLabel("关卡名称").fill("旧船的秘密");
  await page.locator(".vs-place>button").click();
  await page.getByLabel("合作单位（可选）").fill("藍川船社");
  await button("提示与解说").click();
  await expect(page.getByLabel(/提示一/)).toBeVisible();
  await button("预览本关").click();
  await expect(dialog.getByRole("heading")).toHaveText("旧船的秘密");
  await expect(dialog).toContainText("藍川船社");
  await button("关闭").click();
  await button("完成编辑").click();
  await page.reload();
  await expect(stages.nth(1)).toContainText("旧船的秘密");
  await button("添加关卡").click();
  await expect(page.getByLabel("关卡名称")).toHaveValue("");
  await button("完成编辑").click();
  await button("发布").click();
  await dialog.getByText(/查看待修改项/).click();
  await dialog.getByText(/06 · 位置 JA/).click();
  await expect(page.getByLabel("街道 / 地标 / 店铺")).toBeVisible();
  await expect(page.getByLabel("街道 / 地标 / 店铺")).toHaveAttribute("lang", "ja");
});
