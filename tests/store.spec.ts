import { test, expect } from "@playwright/test";
for (const width of [320, 375, 390, 430, 700, 768, 1024, 1366, 1536]) {
  test("Diseño " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.setViewportSize({ width, height: width < 701 ? 844 : 1024 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("article")).toHaveCount(8);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    for (const target of [
      ".hotspot",
      ".caption .cta",
      ".logo",
      ".actions",
      ".tiles button:last-child span",
    ]) {
      const rect = await page.locator(target).boundingBox();
      expect(rect!.x).toBeGreaterThanOrEqual(0);
      expect(rect!.x + rect!.width).toBeLessThanOrEqual(width + 1);
    }
    await page.locator(".tiles button").last().scrollIntoViewIfNeeded();
    await page.locator("footer").scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page.evaluate(() =>
          Array.from(document.images).every((i) => i.naturalWidth > 0),
        ),
      )
      .toBeTruthy();
    await page.evaluate(() => window.scrollTo(0, 0));
    if (process.env.VYRA_QA && [390, 768, 1536].includes(width)) {
      await page.waitForFunction(
        () =>
          scrollY === 0 &&
          getComputedStyle(document.querySelector(".caption > div")!)
            .opacity === "1",
      );
      await page.screenshot({
        path: process.env.VYRA_QA + "/home" + width + ".png",
        animations: "disabled",
        fullPage: true,
      });
    }
    expect(errors).toEqual([]);
  });
}
for (const width of [390, 1440]) {
  test("Bolsa y simulación " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const btn = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const dialog = page.getByRole("dialog");
    await btn("Explorar tienda").click();
    await btn("Favorito Zapatillas Core").click();
    await btn("Abrir Zapatillas Core").click();
    await expect(btn("Agregar a la bolsa")).toBeDisabled();
    await btn("40").click();
    await btn("Agregar a la bolsa").click();
    await btn("Sumar Zapatillas Core").click();
    await expect(dialog).toContainText("$97.980");
    await btn("Cerrar").click();
    await page.reload();
    await btn("Favoritos, 1").click();
    await dialog.locator(".rowProduct").click();
    await btn("41").click();
    await btn("Agregar a la bolsa").click();
    await expect(dialog.locator(".line")).toHaveCount(2);
    await expect(dialog).toContainText("$146.970");
    await btn("Quitar Zapatillas Core").first().click();
    await btn("Continuar").click();
    await expect(dialog).toContainText("$52.980");
    await btn("Simular pago").click();
    await expect(dialog.locator("form")).toBeVisible();
    await page.getByLabel("Nombre").fill("Alex Demo");
    await page.getByLabel("Correo").fill("alex@example.com");
    await page.getByLabel("Retiro gratis").check();
    await expect(dialog.locator("h3")).toContainText("$48.990");
    await btn("Simular pago").click();
    await expect(dialog).toContainText("Simulación completada");
    await btn("Volver a la tienda").click();
    await expect(btn("Bolsa, 0")).toBeVisible();
  });
}
test("Campañas, búsqueda y vista 3D", async ({ page }) => {
  await page.goto("/");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await btn("Campaña siguiente").click();
  await btn("Ver Audífonos Pulse").click();
  await btn("Cerrar").click();
  await btn("Campaña anterior").click();
  await btn("Ver Lentes Nova").click();
  await btn("Ver en 3D").click();
  await expect(page.locator("dialog canvas")).toBeVisible();
  await page.locator(".model").press("ArrowLeft");
  await btn("Ver foto").click();
  await page.keyboard.press("Escape");
  await btn("Buscar").click();
  await page.getByRole("searchbox").fill("poleron");
  await expect(page.locator(".rowProduct")).toHaveCount(1);
  await page.locator(".rowProduct").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Buscar" })
    .click();
  await expect(page.getByRole("searchbox")).toHaveValue("poleron");
  await btn("Cerrar").click();
  await btn("Ofertas").click();
  await expect(page.locator("article")).toHaveCount(3);
  await btn("Novedades").click();
  await expect(page.locator("article")).toHaveCount(4);
});
test("Menú, táctil y menos movimiento", async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 375, height: 740 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await page.goto("http://127.0.0.1:3191/");
  await page.waitForLoadState("networkidle");
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 255, y: 210 }],
  });
  await session.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: 65, y: 210 }],
  });
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(page.locator(".campaign")).toHaveAttribute("data-index", "1");
  await page.getByLabel("Menú").tap();
  await page.getByRole("dialog").getByText("Audio").tap();
  await expect(page.locator("article")).toHaveCount(2);
  await page.getByLabel("Abrir Audífonos Pulse").tap();
  await page.getByText("Agregar a la bolsa").tap();
  await page.getByText("Continuar").tap();
  for (const [label, value] of [
    ["Nombre", "Ana Prueba"],
    ["Correo", "ana@example.com"],
    ["Dirección", "Calle Demo 123"],
    ["Comuna", "Santiago"],
  ])
    await page.getByLabel(label).fill(value);
  await page.getByText("Simular pago").tap();
  await expect(page.getByRole("dialog")).toContainText("Simulación completada");
  await page.close();
});
test("Modelos de audio y movimiento por arrastre", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/");
  for (const name of ["Pulse", "Bloom"]) {
    await page.getByLabel("Abrir Audífonos " + name).click();
    await page.getByText("Ver en 3D").click();
    const canvas = page.locator("dialog canvas");
    await expect(canvas).toBeVisible();
    const rect = (await canvas.boundingBox())!;
    await page.mouse.move(rect.x + 120, rect.y + 125);
    await page.mouse.down();
    await page.mouse.move(rect.x + 100, rect.y + 106, { steps: 10 });
    await page.mouse.up();
    if (process.env.VYRA_QA)
      await canvas.screenshot({
        path: process.env.VYRA_QA + "/" + name + ".png",
      });
    await page.getByLabel("Cerrar").click();
  }
  expect(errors).toEqual([]);
});
