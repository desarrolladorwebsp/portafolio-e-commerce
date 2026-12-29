import { expect, test, type Page } from "@playwright/test";
import { stops } from "../app/sequence";

async function ready(page: Page) {
  await page.goto("/");
  await expect(page.locator(".runway")).toHaveAttribute("data-live", "true", {
    timeout: 12000,
  });
  await page.evaluate(() => document.fonts.ready);
}
async function at(page: Page, i: number) {
  await expect
    .poll(
      () =>
        page.evaluate(
          ({ i, stops }) => {
            const track = document.querySelector<HTMLElement>(".runway")!;
            const pin = document.querySelector<HTMLElement>(".pinned")!;
            const destination =
              i === 4
                ? track.offsetHeight
                : i
                  ? (track.offsetHeight - pin.offsetHeight) * stops[i - 1]
                  : 0;
            return Math.abs(scrollY - destination);
          },
          { i, stops },
        ),
      { message: "Vista " + i, intervals: [90, 170, 180] },
    )
    .toBeLessThan(2);
  if (i < 4)
    await expect(page.locator(".runway")).toHaveAttribute(
      "data-chapter",
      String(i - 1),
    );
}
test("La rueda avanza una sola página, sale al catálogo y vuelve", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await ready(page);
  await page.mouse.move(650, 430);
  // Each deliberate turn follows a pause. A burst is a single turn,
  // regardless of the number or magnitude of its wheel events.
  for (const [i, burst] of [
    [34, 160, 140, 77, 22, 14, 9, 4, 1],
    [860],
    [56],
    [120],
  ].entries()) {
    const start = Date.now();
    for (const delta of burst) await page.mouse.wheel(0, delta);
    await at(page, i + 1);
    if (i < 3)
      await page.waitForTimeout(Math.max(0, start + 1400 - Date.now()));
  }
  await expect(page.locator(".tiles button").first()).toBeInViewport({
    ratio: 0.99,
  });
  await page.mouse.wheel(0, 185);
  await expect
    .poll(() =>
      page.locator(".tiles").evaluate((el) => el.getBoundingClientRect().top),
    )
    .toBeLessThan(-20);
  await page.mouse.wheel(0, -430);
  await at(page, 4);
  await page.mouse.wheel(0, -125);
  await at(page, 3);
  await page.keyboard.press("PageUp");
  await at(page, 2);
  await page.keyboard.press("ArrowUp");
  await at(page, 1);
  await page.keyboard.press("PageUp");
  await at(page, 0);
});
for (const mobile of [true, false])
  test(
    "Gesto breve y largo con tacto en " +
      (mobile ? "móvil" : "pantalla híbrida"),
    async ({ browser, baseURL }) => {
      const page = await browser.newPage({
        baseURL,
        isMobile: mobile,
        hasTouch: true,
        viewport: { width: 390, height: 844 },
      });
      await ready(page);
      const session = await page.context().newCDPSession(page);
      async function swipe(delta: number) {
        for (let i = 0; i <= 5; i++)
          await session.send("Input.dispatchTouchEvent", {
            type: i === 0 ? "touchStart" : "touchMove",
            touchPoints: [
              { x: 192, y: (delta > 0 ? 630 : 190) - (i * delta) / 5 },
            ],
          });
        await session.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      }
      await swipe(70);
      await at(page, 1);
      await swipe(475);
      await at(page, 2);
      await swipe(-105);
      await at(page, 1);
      await page
        .getByRole("button", { name: "Ver tienda", exact: true })
        .click();
      await expect(page.locator("#trends")).toBeInViewport();
      await page.close();
    },
  );
test("La campaña ocupa la altura disponible sin invadir la cabecera", async ({
  page,
}) => {
  await ready(page);
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [620, 840],
    [667, 375],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await expect.soft
      .poll(
        () =>
          page
            .locator(".campaign")
            .evaluate((el) =>
              Math.abs(el.getBoundingClientRect().bottom - innerHeight),
            ),
        { timeout: 800, message: width + "x" + height },
      )
      .toBeLessThan(2);
    await expect(page.locator(".caption .cta")).toBeInViewport({ ratio: 0.99 });
    if (process.env.VYRA_QA)
      await page.screenshot({
        path: process.env.VYRA_QA + "/Inicio-" + width + ".png",
        animations: "disabled",
      });
  }
});
