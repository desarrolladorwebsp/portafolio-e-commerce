import { test, expect, type Page } from "@playwright/test";
import { stops } from "../app/sequence";
async function start(page: Page, width = 1200, height = 750) {
  await page.setViewportSize({ width, height });
  await page.goto("/");
  await expect(page.locator(".runway")).toHaveAttribute("data-live", "true", {
    timeout: 11000,
  });
  await page.evaluate(() => document.fonts.ready);
}
async function measure(page: Page, label: string) {
  const v = await page.evaluate(() => {
    const track = document.querySelector<HTMLElement>(".runway")!,
      pin = document.querySelector<HTMLElement>(".pinned")!;
    return {
      y: Math.round(scrollY),
      view: track.dataset.chapter,
      top: Math.round(pin.getBoundingClientRect().top),
      full: pin.offsetHeight,
      available: innerHeight - document.querySelector("header")!.offsetHeight,
      extra: track.offsetHeight - pin.offsetHeight,
      shop: Math.round(
        document.querySelector(".tiles")!.getBoundingClientRect().top,
      ),
    };
  });
  console.log(label, JSON.stringify(v));
  return v;
}
test("La rueda continua ocupa una vista hasta que se detiene", async ({
  page,
}) => {
  await start(page);
  await page.evaluate(async () => {
    const until = performance.now() + 2100;
    while (performance.now() < until) {
      window.dispatchEvent(
        new WheelEvent("wheel", { deltaY: 85, cancelable: true }),
      );
      await new Promise((resolve) => setTimeout(resolve, 85));
    }
  });
  await page.waitForTimeout(900);
  const result = await measure(page, "Rueda");
  expect(result.view).toBe("0");
  expect(Math.abs(result.y - result.extra * stops[0])).toBeLessThan(2);
  await page.mouse.wheel(0, 120);
  await expect(page.locator(".runway")).toHaveAttribute("data-chapter", "1");
});
test("Los impulsos de una ráfaga que dura más que la transición no quedan en cola", async ({
  page,
}) => {
  await start(page);
  await page.evaluate(async () => {
    const spin = (deltaY: number) =>
      window.dispatchEvent(
        new WheelEvent("wheel", { deltaY, cancelable: true }),
      );
    spin(110);
    // The last peak arrives after landing, without a break in the spin.
    for (const delta of [170, 120, 90, 60]) {
      await new Promise((resolve) => setTimeout(resolve, 62));
      spin(delta);
    }
    spin(540);
    spin(130);
  });
  await page.waitForTimeout(880);
  const pulse = await measure(page, "Impulsos tardíos");
  expect(pulse.view).toBe("0");
  expect(Math.abs(pulse.y - pulse.extra * stops[0])).toBeLessThan(2);
  await page.mouse.wheel(0, 90);
  await expect(page.locator(".runway")).toHaveAttribute("data-chapter", "1");
});

test("Reversa antes del fin de la transición", async ({ page }) => {
  await start(page);
  await page.mouse.wheel(0, 110);
  await page.waitForFunction(() => scrollY > 50);
  await page.mouse.wheel(0, -110);
  await page.waitForTimeout(1150);
  const result = await measure(page, "Reversa");
  expect(result.y).toBeLessThan(3);
});
test("Contenido más alto que la pantalla", async ({ page }) => {
  await start(page, 844, 260);
  const before = await measure(page, "Alto inicial");
  expect(before.full).toBeGreaterThan(before.available);
  await page.mouse.wheel(0, 95);
  await page.waitForTimeout(850);
  const result = await measure(page, "Alto final");
  expect(result.top).toBeLessThan(before.top - 65);
  expect(result.extra).toBe(0);
});
test("Conservar Pulse al girar el celular", async ({ page }) => {
  await start(page, 390, 844);
  await page.mouse.wheel(0, 110);
  await page.waitForTimeout(950);
  await measure(page, "Vertical");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(1200);
  const result = await measure(page, "Horizontal");
  expect(result.view).toBe("0");
});

test("La rueda recorre el catálogo sin ajuste y conserva el punto al redimensionar", async ({
  page,
}) => {
  await start(page);
  const intoStore = () =>
    page.evaluate(() =>
      Math.round(
        scrollY - document.querySelector<HTMLElement>(".runway")!.offsetHeight,
      ),
    );
  await page.evaluate(() =>
    window.scrollTo(
      0,
      document.querySelector<HTMLElement>(".runway")!.offsetHeight + 200,
    ),
  );
  for (const [delta, expected] of [
    [40, 240],
    [115, 355],
    [-70, 285],
  ]) {
    await page.mouse.wheel(0, delta);
    await expect.poll(intoStore).toBe(expected);
  }
  await page.waitForTimeout(450);
  expect(await intoStore()).toBe(285);
  await page.setViewportSize({ width: 1200, height: 650 });
  await page.waitForTimeout(450);
  expect(await intoStore()).toBe(285);
});

test("La portada vuelve al flujo normal si el texto crece y recupera las vistas al caber", async ({
  page,
}) => {
  await start(page, 390, 844);
  const track = page.locator(".runway");
  await expect(track).toHaveAttribute("data-paged", "");
  const style = await page.addStyleTag({
    content: ".runway .caption {min-height:120vh}",
  });
  await expect(track).not.toHaveAttribute("data-paged", "");
  await page.mouse.wheel(0, 130);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(130);
  await expect(page.locator(".pinned")).toHaveCSS("position", "static");
  await page.evaluate(() => window.scrollTo(0, 0));
  await style.evaluate((el) => {
    el.parentNode?.removeChild(el);
  });
  await expect(track).toHaveAttribute("data-paged", "");
  await page.mouse.wheel(0, 110);
  await expect(track).toHaveAttribute("data-chapter", "0");
});

test("La cola de un gesto que llega con retraso no salta otra vista", async ({
  page,
}) => {
  await start(page);
  await page.evaluate(async () => {
    for (const deltaY of [150, 110, 64, 28, 10]) {
      window.dispatchEvent(
        new WheelEvent("wheel", { deltaY, cancelable: true }),
      );
      await new Promise((resolve) => setTimeout(resolve, 215));
    }
  });
  await expect
    .poll(() =>
      page.evaluate((stops) => {
        const root = document.querySelector<HTMLElement>(".runway")!;
        const travel =
          root.offsetHeight -
          root.querySelector<HTMLElement>(".pinned")!.offsetHeight;
        return Math.abs(scrollY - travel * stops[0]);
      }, stops),
    )
    .toBeLessThan(2);
});

test("Un desplazamiento nativo al soltar el dedo recupera la vista completa", async ({
  page,
}) => {
  await start(page, 390, 844);
  await page.evaluate(() => {
    const gesture = (kind: string, y: number) => {
      const touch = new Touch({
        identifier: 11,
        target: document.body,
        clientX: 180,
        clientY: y,
      });
      window.dispatchEvent(
        new TouchEvent(kind, { touches: [touch], cancelable: true }),
      );
    };
    gesture("touchstart", 545);
    gesture("touchmove", 465);
  });
  const target = await page.evaluate((t) => {
    const root = document.querySelector<HTMLElement>(".runway")!;
    return (
      (root.offsetHeight -
        root.querySelector<HTMLElement>(".pinned")!.offsetHeight) *
      t
    );
  }, stops[0]);
  const offset = () => page.evaluate((y) => Math.abs(scrollY - y), target);
  await expect.poll(offset).toBeLessThan(2);
  await page.evaluate(() => window.scrollBy({ top: 76, behavior: "instant" }));
  await page.waitForTimeout(350);
  expect(await offset()).toBeGreaterThan(70);
  await page.evaluate(() =>
    window.dispatchEvent(new TouchEvent("touchend", { cancelable: true })),
  );
  await expect.poll(offset).toBeLessThan(2);
});
