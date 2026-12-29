import { test, expect, type Page } from "@playwright/test";
import sharp from "sharp";
import { stops } from "../app/sequence";

test.use({
  isMobile: true,
  hasTouch: true,
  viewport: { width: 390, height: 844 },
});
async function enter(page: Page) {
  await page.goto("/");
  await expect(page.locator(".runway")).toHaveAttribute("data-paged", "", {
    timeout: 12000,
  });
}
async function visit(page: Page, index: number) {
  await page.evaluate((t) => {
    const runway = document.querySelector<HTMLElement>(".runway")!;
    window.scrollTo(
      0,
      t *
        (runway.offsetHeight -
          document.querySelector<HTMLElement>(".pinned")!.offsetHeight),
    );
  }, stops[index]);
  await expect(page.locator(".runway")).toHaveAttribute(
    "data-chapter",
    String(index),
  );
}
test("Al cambiar movimiento se conserva producto, foco y distancia al catálogo", async ({
  page,
}) => {
  test.setTimeout(45000);
  await enter(page);
  const cta = page.locator(".spotlight .cta");
  const chapter = page.locator(".spotlight h2");
  for (const index of stops.keys()) {
    await visit(page, index);
    const y = await page.evaluate(() => scrollY);
    const name = await chapter.getAttribute("aria-label");
    await cta.focus();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator(".productStill img")).toBeInViewport({
      ratio: 0.98,
    });
    await expect(page.locator(".flightCanvas")).toHaveCount(0);
    await expect(chapter).toHaveAccessibleName(name!);
    await expect(cta).toBeFocused();
    await expect(cta).toBeInViewport({ ratio: 0.99 });
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(page.locator(".runway")).toHaveAttribute("data-paged", "");
    await expect(chapter).toHaveAccessibleName(name!);
    await expect(cta).toBeFocused();
    await expect
      .poll(async () => Math.abs((await page.evaluate(() => scrollY)) - y))
      .toBeLessThan(2);
  }
  await page.evaluate(() =>
    scrollTo(
      0,
      document.querySelector<HTMLElement>(".runway")!.offsetHeight + 210,
    ),
  );
  const distance = () =>
    page.evaluate(
      () =>
        scrollY - document.querySelector<HTMLElement>(".runway")!.offsetHeight,
    );
  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    await page.emulateMedia({ reducedMotion });
    await expect(page.locator(".runway")).toHaveAttribute(
      "data-live",
      String(reducedMotion !== "reduce"),
    );
    await expect.poll(distance).toBe(210);
  }
});
test("Estudio compacto reserva cierre, compra y los cuatro controles al rotar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await enter(page);
  await page.getByRole("button", { name: "Estudio 3D", exact: true }).click();
  await expect(page.locator(".scene canvas")).toBeVisible();
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator(".camera button")).toHaveCount(4);
    for (const control of await page
      .locator(".camera button,.studioTop button,.studioInfo button")
      .all()) {
      await expect(control).toBeInViewport({ ratio: 0.99 });
      await expect
        .poll(async () => {
          const box = (await control.boundingBox())!;
          return Math.min(box.y, height - box.y - box.height);
        })
        .toBeGreaterThanOrEqual(-1);
    }
  }
});
test("Nova conserva el margen real de las patillas con arrastre táctil y zoom máximo", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await btn("Estudio 3D").click();
  const canvas = page.locator(".scene canvas");
  await expect(canvas).toBeVisible();
  await btn("Restablecer vista").click();
  // Measure the painted silhouette independently of the bounds of the HTML element.
  await page.addStyleTag({
    content:
      ".scene,.scene canvas{background:#00ff00} .scene:after{display:none} .model{outline:none!important}",
  });
  const bounds = async () => {
    const {
      data,
      info: { width, height },
    } = await sharp(await canvas.screenshot({ scale: "css" }))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    let pad = Infinity,
      pixels = 0;
    for (let y = 2; y < height - 2; y++)
      for (let x = 2; x < width - 2; x++) {
        const i = (y * width + x) * 3;
        if (data[i + 1] > 232 && data[i] < 22 && data[i + 2] < 22) continue;
        pixels++;
        pad = Math.min(pad, x, y, width - 1 - x, height - 1 - y);
      }
    return { pad, pixels };
  };
  await expect.poll(async () => (await bounds()).pixels).toBeGreaterThan(5000);
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 270, y: 343 }],
  });
  await session.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: 149, y: 211 }],
  });
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  const turned = await bounds();
  expect(turned.pixels).toBeGreaterThan(2500);
  expect(turned.pad).toBeGreaterThanOrEqual(12);
  for (let i = 0; i < 3; i++) await btn("Acercar").click();
  await expect.poll(async () => (await bounds()).pad).toBeLessThan(turned.pad);
  const zoomed = await bounds();
  expect(zoomed.pixels).toBeGreaterThan(turned.pixels);
  expect(zoomed.pad).toBeGreaterThanOrEqual(12);
  await expect(btn("Restablecer vista")).toBeInViewport();
});
test("Bloom conserva la vista al girar y Pulse admite tres toques sin avanzar", async ({
  page,
}) => {
  await enter(page);
  await visit(page, 1);
  for (const [width, height] of [
    [568, 320],
    [667, 375],
    [844, 390],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator(".spotlight h2")).toHaveAccessibleName(
      "Audífonos Bloom",
    );
    await expect(page.locator(".spotlight .cta")).toBeInViewport({
      ratio: 0.99,
    });
  }
  await visit(page, 0);
  const wave = page.getByRole("button", { name: "Activar onda visual" });
  const y = await page.evaluate(() => scrollY);
  for (let i = 0; i < 3; i++) await wave.tap();
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await expect(page.locator(".spotlight h2")).toHaveAccessibleName(
    "Audífonos Pulse",
  );
});

test("La tapa exterior de Bloom queda completa con las piezas separadas y el zoom máximo", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await btn("Estudio 3D").click();
  await btn("Audífonos Bloom").click();
  await expect(page.getByRole("slider")).toHaveValue("100");
  const canvas = page.locator(".scene canvas");
  await expect(canvas).toBeVisible();
  for (let i = 0; i < 3; i++) await btn("Acercar").click();
  await expect(btn("Acercar")).toBeDisabled();
  // Sample the pink housing, ignoring the faint background rays.
  const capMargin = async () => {
    const {
      data,
      info: { width, height },
    } = await sharp(await canvas.screenshot({ scale: "css" }))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    let maxX = -1;
    for (let y = Math.floor(height * 0.4); y < height * 0.8; y++)
      for (let x = Math.floor(width * 0.8); x < width; x++) {
        const i = (y * width + x) * 3;
        if (data[i] > 170 && data[i + 1] > 77 && data[i + 2] > 85)
          maxX = Math.max(maxX, x);
      }
    return width - 1 - maxX;
  };
  await expect.poll(capMargin).toBeLessThan(24);
  expect(await capMargin()).toBeGreaterThanOrEqual(12);
  if (process.env.VYRA_QA)
    await page.screenshot({
      path: process.env.VYRA_QA + "/390-bloom-abierto-zoom.png",
    });
});
