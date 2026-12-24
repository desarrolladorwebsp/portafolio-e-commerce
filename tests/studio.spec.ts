import { test, expect, type Page } from "@playwright/test";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const shoot = async (page: Page, name: string) => {
  if (process.env.VYRA_QA)
    await page.screenshot({ path: process.env.VYRA_QA + "/" + name + ".png" });
};
for (const [width, height] of [
  [320, 640],
  [390, 844],
  [768, 1024],
  [844, 390],
  [1440, 900],
]) {
  test("Estudio, giro, luz y bolsa " + width, async ({ browser }) => {
    const page = await browser.newPage({
      baseURL: "http://127.0.0.1:3191",
      viewport: { width, height },
      hasTouch: width < 850,
      isMobile: width < 850,
      reducedMotion: "reduce",
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    const btn = (name: string) => button(page, name);
    const dialog = page.getByRole("dialog");
    await btn("Estudio 3D").click();
    const model = page.locator(".model");
    await expect(model.locator("canvas")).toBeVisible();
    await expect(btn("Pausar giro")).toHaveCount(0);
    await expect(dialog).toContainText("$29.990");
    await expect
      .poll(() => dialog.evaluate((d) => d.scrollWidth - d.clientWidth))
      .toBeLessThanOrEqual(1);
    for (const b of await dialog.getByRole("button").all()) {
      const box = await b.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(-1);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
      expect(box!.y + box!.height).toBeLessThanOrEqual(height + 1);
    }
    const snapshot = () => model.screenshot();
    const before = await snapshot();
    await shoot(page, "nova" + width);
    await model.press("ArrowLeft");
    await expect
      .poll(async () => !(await snapshot()).equals(before))
      .toBeTruthy();
    await btn("Restablecer vista").click();
    await btn("Acercar").click();
    await expect
      .poll(async () => !(await snapshot()).equals(before))
      .toBeTruthy();
    await btn("Alejar").click();
    await btn("Luz atardecer").click();
    await btn("Audífonos Pulse").click();
    await expect(dialog).toContainText("$59.990");
    await expect(btn("Luz atardecer")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".model")).toHaveAccessibleName(
      "Modelo 3D de Audífonos Pulse",
    );
    await shoot(page, "pulse" + width);
    if (width === 390) {
      const box = (await model.boundingBox())!;
      const session = await page.context().newCDPSession(page);
      const start = await snapshot();
      const y = box.y + box.height * 0.48;
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: 233, y }],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: 115, y }],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await expect
        .poll(async () => !(await snapshot()).equals(start))
        .toBeTruthy();
    }
    await btn("Luz blanca").click();
    await btn("Audífonos Bloom").click();
    await expect(dialog).toContainText("$44.990");
    await btn("Agregar a la bolsa").click();
    await expect(dialog).toHaveAccessibleName("Tu bolsa");
    await expect(dialog.locator(".line")).toHaveCount(1);
    await expect(dialog.locator(".line")).toContainText("Audífonos Bloom");
    await expect(dialog.locator(".summary")).toContainText("$44.990");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    expect(errors).toEqual([]);
    await page.close();
  });
}
test("Movimiento en vivo, pausa, teclado y reapertura", async ({ page }) => {
  const btn = (name: string) => button(page, name);
  await page.goto("/");
  await btn("Estudio 3D").click();
  const model = page.locator(".model");
  await expect(model.locator("canvas")).toBeVisible();
  await btn("Pausar giro").click();
  await btn("Reanudar giro").click();
  await model.press("ArrowDown");
  await expect(btn("Reanudar giro")).toBeVisible();
  await btn("Reanudar giro").click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(btn("Pausar giro")).toHaveCount(0);
  await btn("Cerrar").click();
  await expect(btn("Estudio 3D")).toBeFocused();
  await btn("Explorar en 3D Audífonos Pulse").click();
  await expect(model).toHaveAccessibleName("Modelo 3D de Audífonos Pulse");
  await btn("Audífonos Bloom").click();
  await btn("Lentes Nova").click();
  await expect(page.locator("dialog canvas")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog canvas")).toHaveCount(0);
});
test("Sin WebGL hay foto y se conserva la compra", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        if (type.startsWith("webgl")) return null;
        return Reflect.apply(getContext, this, [type, ...args]);
      },
    });
  });
  await page.goto("/");
  await button(page, "Estudio 3D").click();
  await expect(page.locator(".still")).toBeVisible();
  await expect(page.locator(".runway")).toHaveAttribute("data-live", "false");
  await expect(page.locator(".flightTools")).toHaveCount(0);
  await expect(page.locator(".camera")).toHaveCount(0);
  await button(page, "Agregar a la bolsa").click();
  await expect(page.locator(".line")).toContainText("Lentes Nova");
});
test("El estudio conserva márgenes laterales en celulares", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Estudio 3D").click();
  await expect(page.locator("dialog canvas")).toBeVisible();
  for (const width of [320, 360, 375, 390, 414, 430, 540, 768]) {
    await page.setViewportSize({ width, height: Math.max(width + 40, 740) });
    for (const key of [
      ".studioInfo .cta",
      ".lights",
      ".studioTop .dismiss",
      ".cost",
    ]) {
      const rect = (await page.locator(key).boundingBox())!;
      expect(rect.x + rect.width).toBeLessThanOrEqual(width - 10);
    }
  }
});
