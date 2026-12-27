import { test, expect } from "@playwright/test";

test("Setagaya collects four stamps and requires the final delivery order", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/city?lang=zh");
  await page.getByRole("button", { name: /世田谷五关/ }).click();
  await page.getByRole("button", { name: "6", exact: true }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByRole("button", { name: "查看提示" }).click();
  for (const value of ["4", "6", "2", "8"]) {
    await page.getByRole("button", { name: value, exact: true }).click();
    await page.getByRole("button", { name: /模拟扫码/ }).click();
  }
  await page.getByRole("button", { name: "日本語" }).click();
  await page.reload();
  await page.getByRole("textbox").fill("４６２８");
  await page.getByRole("button", { name: "投函する" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByRole("textbox").fill("８２４６");
  await page.getByRole("button", { name: "投函する" }).click();
  await expect(page.getByText("配達完了！")).toBeVisible();
  await page.getByRole("button", { name: "もう一度遊ぶ" }).click();
  await expect(page.getByText("円泉ヶ丘公園")).toBeVisible();
});

test("Chinese and Japanese share one practice run", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/city?lang=zh");
  await page.getByRole("button", { name: /试玩浅草/ }).click();
  await page.getByRole("button", { name: "雷門" }).click();
  await page.getByRole("button", { name: "日本語" }).click();
  await expect(page.getByText(/先ほどの門/)).toBeVisible();
  await page.getByRole("textbox").fill("仲见世");
  await page.getByRole("button", { name: "回答" }).click();
  await page.getByRole("button", { name: "仲見世商店街" }).click();
  await page.getByRole("textbox").fill("せんそうじ");
  await page.getByRole("button", { name: "回答" }).click();
  await page.getByRole("button", { name: "浅草寺" }).click();
  await expect(page.getByText(/ゴール/)).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
});
