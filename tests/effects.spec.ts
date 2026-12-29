import sharp from "sharp";
import { test, expect, type Page } from "@playwright/test";
import { stops } from "../app/sequence";

const capture = async (page: Page, label: string) => {
  if (process.env.VYRA_QA)
    await page.screenshot({
      path:
        process.env.VYRA_QA +
        "/" +
        label +
        "-" +
        page.viewportSize()!.width +
        ".png",
    });
};
async function stage(page: Page, index: number) {
  await page.evaluate(
    ({ index, stops }) => {
      const el = document.querySelector<HTMLElement>(".runway")!,
        pin = el.querySelector<HTMLElement>(".pinned")!;
      window.scrollTo(
        0,
        index === 3
          ? el.offsetHeight
          : (el.offsetHeight - pin.offsetHeight) * stops[index],
      );
    },
    { index, stops },
  );
  if (index < 3)
    await expect(page.locator(".runway")).toHaveAttribute(
      "data-chapter",
      String(index),
    );
}
for (const [width, height] of [
  [390, 844],
  [1440, 900],
]) {
  test(
    "Pulse, despiece de Bloom y galería orbital " + width,
    async ({ browser, baseURL }) => {
      const mobile = width < 600;
      const page = await browser.newPage({
        baseURL,
        viewport: { width, height },
        hasTouch: mobile,
        isMobile: mobile,
      });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      const btn = (name: string) =>
        page.getByRole("button", { name, exact: true });
      await page.goto("/");
      await expect(page.locator(".runway")).toHaveAttribute("data-paged", "", {
        timeout: 12000,
      });
      await stage(page, 1);
      const pos = () => page.evaluate(() => scrollY);
      const pulseY = await pos();
      if (mobile) await btn("Activar onda visual").tap();
      else await btn("Activar onda visual").click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect(await pos()).toBe(pulseY);
      await stage(page, 2);
      await btn("Despiece 3D").click();
      await expect(page.locator(".scene canvas")).toBeVisible();
      const slider = page.getByRole("slider", {
        name: "Separación de las piezas",
      });
      await expect(slider).toHaveValue("100");
      await page.waitForTimeout(1400);
      await capture(page, "Studio-open");
      await btn("Unir piezas").click();
      await expect(slider).toHaveValue("0");
      await slider.press("ArrowRight");
      await expect(slider).toHaveValue("1");
      await slider.fill("70");
      await expect(slider).toHaveValue("70");
      await btn("Restablecer vista").click();
      await expect(slider).toHaveValue("0");
      await btn("Separar piezas").click();
      await btn("Cerrar").click();
      await expect(page.locator(".runway")).toHaveAttribute(
        "data-chapter",
        "2",
      );
      await stage(page, 3);
      await page.waitForTimeout(880);
      await capture(page, "Orbit");
      const start = await pos();
      if (mobile) {
        const cdp = await page.context().newCDPSession(page);
        const rect = (await page.locator(".orbit").boundingBox())!;
        for (const x of [245, 205, 140, 115, 60])
          await cdp.send("Input.dispatchTouchEvent", {
            type: x === 245 ? "touchStart" : "touchMove",
            touchPoints: [{ x, y: rect.y + rect.height / 2 }],
          });
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      } else await btn("Categoría siguiente").click();
      await expect(page.locator(".orbitCard[data-front=true]")).toHaveText(
        "Audio",
      );
      expect(await pos()).toBe(start);
      await expect(page.locator("article")).toHaveCount(8);
      await btn("Ver audio").click();
      await expect(page.locator("article")).toHaveCount(2);
      await expect(page.locator("#trends")).toBeInViewport();
      expect(errors).toEqual([]);
      await page.close();
    },
  );
  test("Barrido de Nova y regreso a la foto " + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const btn = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto("/");
    await btn("Ver Lentes Nova").click();
    const drawing = page.locator("dialog canvas");
    await expect(drawing).toBeVisible();
    await page.waitForTimeout(720);
    await capture(page, "Laser");
    await page.waitForTimeout(1450);
    const end = await drawing.screenshot();
    await btn("Repetir barrido").click();
    await expect
      .poll(async () => !(await drawing.screenshot()).equals(end))
      .toBeTruthy();
    await btn("Ver en 3D").click();
    await page.locator(".model").press("ArrowRight");
    await btn("Ver foto").click();
    await expect(page.locator(".preview img")).toBeVisible();
    await expect(drawing).toHaveCount(0);
    await btn("Cerrar").click();
    expect(errors).toEqual([]);
  });
}

test("La galería deja pasar el gesto vertical hacia la tienda", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  await page.goto("/");
  await expect(page.locator(".runway")).toHaveAttribute("data-paged", "", {
    timeout: 12000,
  });
  await stage(page, 3);
  const y = await page.evaluate(() => scrollY);
  const cdp = await page.context().newCDPSession(page);
  for (const top of [510, 460, 417, 380, 304, 233])
    await cdp.send("Input.dispatchTouchEvent", {
      type: top === 510 ? "touchStart" : "touchMove",
      touchPoints: [{ x: 175, y: top }],
    });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y + 80);
  await expect(page.locator(".orbitCard[data-front=true]")).toHaveText(
    "Calzado",
  );
  await expect(page.locator("article")).toHaveCount(8);
  await page.close();
});

test("Con movimiento reducido, el barrido se omite y la galería responde al teclado", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Ver Lentes Nova", exact: true })
    .click();
  await expect(page.locator(".preview img")).toBeVisible();
  await expect(page.locator(".rescan")).toHaveCount(0);
  await page.keyboard.press("Escape");
  const gallery = page.locator(".tiles");
  await gallery.scrollIntoViewIfNeeded();
  expect(
    await gallery.evaluate(
      (el) =>
        el.clientHeight +
        document.querySelector("header")!.offsetHeight -
        innerHeight,
    ),
  ).toBeLessThanOrEqual(1);
  await page.locator(".orbitCard[data-front=true]").press("ArrowLeft");
  await expect(page.locator(".orbitCard[data-front=true]")).toHaveText(
    "Accesorios",
  );
  await expect(page.locator(".orbitCard[data-front=true]")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".filters button.current")).toHaveText(
    "Accesorios",
  );
});

// Inspect only the rendered canvas, independently of the photograph, slides and UI.
test("Nova reserva el portal para el primer avance y Bloom vuelve a armarse sin interacción", async ({
  page,
}) => {
  test.setTimeout(37000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".runway")).toHaveAttribute("data-paged", "", {
    timeout: 12000,
  });
  await page.addStyleTag({
    content:
      ".campaign > :not(.flightCanvas){visibility:hidden!important}.flightCanvas{background:black}",
  });
  const canvas = page.locator(".flightCanvas canvas");
  const pixels = async () => {
    const { data, info } = await sharp(await canvas.screenshot())
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    let purple = 0,
      bandCount = 0,
      sumX = 0,
      lit = 0;
    for (let i = 0; i < data.length; i += 3) {
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      if (r > 135 && b > 95 && g < 74) purple++;
      if (r > 140 && g < 130) lit++;
      if (i < 3 * info.width * 176 && r > 160 && g > 84 && b > 77) {
        sumX += (i / 3) % info.width;
        bandCount++;
      }
    }
    return { purple, lit, bandX: bandCount > 40 ? sumX / bandCount : NaN };
  };
  await expect(page.locator(".flightCanvas")).toHaveCSS("opacity", "1");
  const intro = await pixels();
  expect(intro.lit).toBeGreaterThan(400);
  expect(intro.purple).toBeLessThan(500);
  await stage(page, 0);
  await expect.poll(async () => (await pixels()).purple).toBeGreaterThan(2500);
  await stage(page, 2);
  const y = await page.evaluate(() => scrollY);
  // The bridge shifts left to make room for the driver, then recenters.
  const bridge = async () => (await pixels()).bandX;
  await expect
    .poll(bridge, { timeout: 11000, intervals: [300] })
    .toBeLessThan(155);
  await capture(page, "Bloom-abierto");
  await expect
    .poll(bridge, { timeout: 11000, intervals: [300] })
    .toBeGreaterThan(184);
  await capture(page, "Bloom-cerrado");
  expect(await page.evaluate(() => scrollY)).toBe(y);
});
