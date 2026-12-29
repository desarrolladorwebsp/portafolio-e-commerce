import { test, expect, type Page } from "@playwright/test";

async function jump(page: Page, value: number) {
  await page.evaluate((t) => {
    const track = document.querySelector<HTMLElement>(".runway")!;
    const pin = document.querySelector<HTMLElement>(".pinned")!;
    window.scrollTo(0, t * (track.offsetHeight - pin.offsetHeight));
  }, value);
}
async function capture(page: Page, name: string, width: number) {
  if (!process.env.VYRA_QA) return;
  await page.screenshot({
    path: process.env.VYRA_QA + "/VYRA-" + name + "-" + width + ".png",
    animations: "disabled",
  });
}
for (const width of [390, 1440]) {
  test("Portada 3D, recorrido y regreso " + width, async ({ browser }) => {
    const phone = width === 390;
    const page = await browser.newPage({
      viewport: { width, height: phone ? 844 : 1024 },
      isMobile: phone,
      hasTouch: phone,
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto("http://127.0.0.1:3191/");
    const track = page.locator(".runway");
    const canvas = page.locator(".flightCanvas canvas");
    await expect(track).toHaveAttribute("data-live", "true", {
      timeout: 12000,
    });
    await expect(canvas).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator(".flightCanvas")).toHaveCSS("opacity", "1");
    await capture(page, "Portada", width);
    await expect(
      page.getByRole("button", { name: "Pausar animación" }),
    ).toHaveCount(0);
    await expect(page.locator(".flightTools button")).toHaveCount(1);
    const names = ["Lentes Nova", "Audífonos Pulse", "Audífonos Bloom"];
    for (const [t, i] of [
      [0.245, 0],
      [0.595, 1],
      [0.94, 2],
      [0.245, 0],
    ]) {
      await jump(page, t);
      await expect(track).toHaveAttribute("data-chapter", String(i));
      await expect(page.locator(".spec h2")).toHaveAccessibleName(names[i]);
      await expect(page.locator(".spec")).toHaveCSS("opacity", "1");
      const top = (await page.locator(".campaign").boundingBox())!.y;
      expect(
        Math.abs(top - (await page.locator("header").boundingBox())!.height),
      ).toBeLessThan(2);
      await expect(page.locator(".spotlight .cta")).toBeInViewport({
        ratio: 0.99,
      });
      await capture(page, names[i].split(" ")[1], width);
    }
    // Compare the scene before and after a partial scroll.
    const crop = {
      x: phone ? 115 : 835,
      y: phone ? 164 : 340,
      width: phone ? 150 : 270,
      height: phone ? 90 : 160,
    };
    const before = await page.screenshot({ clip: crop });
    await jump(page, 0.331);
    await expect
      .poll(async () => !(await page.screenshot({ clip: crop })).equals(before))
      .toBeTruthy();
    await expect(track).toHaveAttribute("data-chapter", "0");
    await page
      .getByRole("button", { name: "Ver producto", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toContainText("Lentes Nova");
    await page.keyboard.press("Escape");
    await expect(track).toHaveAttribute("data-chapter", "0");
    await page.getByRole("button", { name: "Producto siguiente" }).click();
    await expect(track).toHaveAttribute("data-chapter", "1");
    await page.getByRole("button", { name: "Ver tienda", exact: true }).click();
    await expect(page.locator("#trends")).toBeInViewport();
    await jump(page, 0);
    await expect(track).toHaveAttribute("data-chapter", "-1");
    await expect(
      page.getByRole("button", { name: "Explorar tienda" }),
    ).toBeInViewport();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(canvas).toHaveCount(0);
    await expect(track).toHaveAttribute("data-live", "false");
    expect(
      Math.abs(
        (await track.boundingBox())!.height -
          (await page.locator(".pinned").boundingBox())!.height,
      ),
    ).toBeLessThan(1);
    expect(errors).toEqual([]);
    await page.close();
  });
}
test("Gesto vertical sobre la foto sin abrir el estudio", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 375, height: 740 },
    isMobile: true,
    hasTouch: true,
  });
  await page.goto("http://127.0.0.1:3191/");
  await expect(page.locator(".runway")).toHaveAttribute("data-live", "true", {
    timeout: 12000,
  });
  const session = await page.context().newCDPSession(page);
  for (let y = 455; y >= 185; y -= 30) {
    await session.send("Input.dispatchTouchEvent", {
      type: y === 455 ? "touchStart" : "touchMove",
      touchPoints: [{ x: 277, y }],
    });
  }
  await expect(page.locator(".runway")).toHaveAttribute("data-chapter", "0");
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(page.locator(".campaign")).toHaveAttribute("data-index", "0");
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.close();
});
test("Controles de portada y acceso a productos en vertical y horizontal", async ({
  page,
}) => {
  await page.goto("/");
  const runway = page.locator(".runway");
  await expect(runway).toHaveAttribute("data-live", "true", { timeout: 12000 });
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [430, 910],
    [620, 840],
    [667, 375],
    [768, 1024],
    [844, 390],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height });
    for (const t of [0, 0.595]) {
      await jump(page, t);
      await expect(runway).toHaveAttribute(
        "data-chapter",
        t === 0 ? "-1" : "1",
      );
      const base = t === 0 ? ".caption" : ".spotlight";
      const pager = await page.locator(base + " .pager").boundingBox();
      const next = await page.locator(".flightTools").boundingBox();
      const buttons = await page
        .locator(base + " .campaignActions button:last-child")
        .boundingBox();
      expect(buttons!.x + buttons!.width, width + "cta").toBeLessThan(width);
      expect(pager!.x + pager!.width, width + "pager").toBeLessThanOrEqual(
        next!.x + 1,
      );
      if (t && process.env.VYRA_QA) await capture(page, "Ancho", width);
    }
  }
});
