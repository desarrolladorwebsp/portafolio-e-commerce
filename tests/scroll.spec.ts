import { expect, test, type Page } from "@playwright/test";
import { stops } from "../app/sequence";

async function start(page: Page) {
  await page.goto("/");
  await expect(page.locator(".runway")).toHaveAttribute("data-paged", "", {
    timeout: 10000,
  });
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate((stops) => {
    const el = document.querySelector<HTMLElement>(".runway")!;
    const distance =
      el.offsetHeight -
      document.querySelector<HTMLElement>(".pinned")!.offsetHeight;
    return [0, ...stops.map((t) => Math.round(t * distance)), el.offsetHeight];
  }, stops);
}

async function stopped(page: Page, target: number) {
  const position = () => page.evaluate(() => Math.round(scrollY));
  await expect
    .poll(async () => Math.abs((await position()) - target))
    .toBeLessThan(3);
  await page.waitForTimeout(300);
  expect(Math.abs((await position()) - target)).toBeLessThan(3);
}

test("Una pequeña oscilación inversa no deshace un avance", async ({
  page,
}) => {
  const [, nova] = await start(page);
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(360);
  await page.mouse.wheel(0, -13);
  await page.waitForTimeout(850);
  console.log("rebote", await page.evaluate(() => scrollY), nova);
  await stopped(page, nova);
});
test("Dos giros separados por medio segundo avanzan dos vistas en ambos sentidos", async ({
  page,
}) => {
  const [, , pulse] = await start(page);
  for (const d of [1, -1]) {
    await page.mouse.wheel(0, d * 120);
    await page.waitForTimeout(500);
    await page.mouse.wheel(0, d * 120);
    await stopped(page, d > 0 ? pulse : 0);
  }
});

test("La inercia decreciente de más de un segundo no avanza otra vista", async ({
  page,
}) => {
  const [, nova, pulse] = await start(page);
  await page.evaluate(async () => {
    for (const deltaY of [260, 180, 112, 76, 54, 36, 23, 13, 7, 3]) {
      window.dispatchEvent(
        new WheelEvent("wheel", { deltaY, cancelable: true }),
      );
      await new Promise((resolve) => setTimeout(resolve, 225));
    }
  });
  await stopped(page, nova);
  await page.mouse.wheel(0, 120);
  await stopped(page, pulse);
});

test("Cuatro giros independientes a ritmo de lectura llegan a categorías y vuelven", async ({
  page,
}) => {
  const points = await start(page);
  await expect(page.locator(".runway")).toHaveAttribute("data-live", "true", {
    timeout: 12000,
  });
  for (const d of [1, -1]) {
    for (let i = 1; i <= 4; i++) {
      await page.mouse.wheel(0, d * (i % 2 ? 110 : 98));
      await page.waitForTimeout(255);
      const destination = points[d > 0 ? i : 4 - i];
      expect(
        Math.abs((await page.evaluate(() => scrollY)) - destination),
      ).toBeLessThan(3);
    }
  }
});

test("Dos giros breves pueden enlazarse antes de terminar la animación", async ({
  page,
}) => {
  const [, , pulse] = await start(page);
  await page.mouse.wheel(0, 3);
  await page.waitForTimeout(155);
  await page.mouse.wheel(0, 3);
  await stopped(page, pulse);
});

test("Una ráfaga nueva tras una pausa corta cambia exactamente una vista", async ({
  page,
}) => {
  const [, , pulse] = await start(page);
  for (let i = 0; i < 2; i++) {
    for (const delta of [120, 110, 80, 35, 9]) await page.mouse.wheel(0, delta);
    if (i === 0) await page.waitForTimeout(180);
  }
  await stopped(page, pulse);
});

test("Un gesto diagonal no desplaza verticalmente la portada", async ({
  page,
}) => {
  await start(page);
  await page.mouse.wheel(930, 810);
  await page.waitForTimeout(1150);
  console.log("diagonal", await page.evaluate(() => scrollY));
  await stopped(page, 0);
});
test("La inercia desde la tienda se detiene en categorías antes de volver a Bloom", async ({
  page,
}) => {
  const [, , , bloom, store] = await start(page);
  await page.evaluate((y) => scrollTo(0, y), store + 260);
  await page.mouse.move(400, 355);
  for (const delta of [-440, -560, -410, -300, -270, -150, -120, -75, -20])
    await page.mouse.wheel(0, delta);
  await page.waitForTimeout(1100);
  console.log(
    "entrada desde tienda",
    await page.evaluate(() => scrollY),
    store,
  );
  await stopped(page, store);
  await page.mouse.wheel(0, -120);
  await stopped(page, bloom);
});
test("La inercia al volver a categorías se filtra incluso después del aterrizaje", async ({
  page,
}) => {
  const [, , , bloom, store] = await start(page);
  await page.evaluate((y) => scrollTo(0, y), store + 260);
  await page.evaluate(async () => {
    for (const deltaY of [-440, -280, -155, -86]) {
      window.dispatchEvent(
        new WheelEvent("wheel", { deltaY, cancelable: true }),
      );
      await new Promise((resolve) => setTimeout(resolve, 220));
    }
  });
  await stopped(page, store);
  await page.mouse.wheel(0, -120);
  await stopped(page, bloom);
});

test("Un movimiento nuevo al llegar a categorías mantiene la tienda libre", async ({
  page,
}) => {
  const [, , , bloom, store] = await start(page);
  await page.evaluate((y) => scrollTo(0, y), bloom);
  await page.mouse.wheel(0, 400);
  await stopped(page, store);
  await page.mouse.wheel(0, 186);
  await stopped(page, store + 186);
});

test.describe("Táctil", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  async function swipe(page: Page, from: number, to: number) {
    const s = await page.context().newCDPSession(page);
    for (let i = 0; i <= 5; i++)
      await s.send("Input.dispatchTouchEvent", {
        type: i ? "touchMove" : "touchStart",
        touchPoints: [{ x: 163, y: from + ((to - from) * i) / 5 }],
      });
    await s.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await s.detach();
  }
  test("Un deslizamiento rápido desde la tienda no atraviesa las vistas 3D", async ({
    page,
  }) => {
    const [, , , bloom, store] = await start(page);
    await page.evaluate((y) => scrollTo(0, y), store + 160);
    await page.waitForTimeout(180);
    await swipe(page, 153, 730);
    await page.waitForTimeout(1400);
    console.log(
      "táctil desde tienda",
      await page.evaluate(() => scrollY),
      store,
    );
    await stopped(page, store);
    await swipe(page, 165, 505);
    await stopped(page, bloom);
  });
  test("El gesto corto repetido mientras se mueve el producto no salta la primera parada", async ({
    page,
  }) => {
    const [, nova] = await start(page);
    await swipe(page, 590, 430);
    await swipe(page, 600, 450);
    await page.waitForTimeout(850);
    console.log("táctil rápido", await page.evaluate(() => scrollY), nova);
    await stopped(page, nova);
  });
});

test("La navegación funciona mientras el primer fotograma 3D sigue pendiente", async ({
  page,
}) => {
  // Hold the renderer without depending on generated filenames or network speed.
  await page.addInitScript(() => {
    const frame = window.requestAnimationFrame.bind(window);
    let waiting = true;
    window.addEventListener(
      "release-frames",
      () => {
        waiting = false;
      },
      { once: true },
    );
    window.requestAnimationFrame = (callback) =>
      frame(function run(time) {
        if (waiting) frame(run);
        else callback(time);
      });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  const [, nova] = await start(page);
  await page.mouse.wheel(0, 540);
  await stopped(page, nova);
  await expect(page.locator(".productStill img")).toBeInViewport();
  await expect(page.locator(".spotlight h2")).toHaveAccessibleName(
    "Lentes Nova",
  );
  // The compact layout must not depend on WebGL readiness.
  await page.setViewportSize({ width: 568, height: 320 });
  const horizontal = await page.evaluate((t) => {
    const el = document.querySelector<HTMLElement>(".runway")!;
    return Math.round(
      t *
        (el.offsetHeight -
          el.querySelector<HTMLElement>(".pinned")!.offsetHeight),
    );
  }, stops[0]);
  expect(horizontal).toBeGreaterThan(100);
  await stopped(page, horizontal);
  await expect(page.locator(".spotlight .cta")).toBeInViewport({ ratio: 0.99 });
  await page.evaluate(() => window.dispatchEvent(new Event("release-frames")));
  await expect(page.locator(".runway")).toHaveAttribute("data-live", "true", {
    timeout: 10000,
  });
  await stopped(page, horizontal);
  await expect(page.locator(".spotlight h2")).toHaveAccessibleName(
    "Lentes Nova",
  );
});

test("La rueda y la flecha comparten el destino y una reversa vuelve al inicio", async ({
  page,
}) => {
  await start(page);
  await page.getByRole("button", { name: "Descubrir productos en 3D" }).click();
  await page.waitForFunction(() => scrollY > 18);
  await page.mouse.wheel(0, 130);
  await page.mouse.wheel(0, -105);
  await stopped(page, 0);
  await expect(page.locator(".caption h1")).toBeInViewport();
});

test("Recargar conserva la parada 3D o la distancia recorrida en la tienda", async ({
  page,
}) => {
  test.setTimeout(47000);
  await page.setViewportSize({ width: 1280, height: 810 });
  const [, nova, pulse, bloom, store] = await start(page);
  for (const [y, name] of [
    [nova, "Lentes Nova"],
    [pulse, "Audífonos Pulse"],
    [bloom, "Audífonos Bloom"],
    [store + 280, ""],
  ] as const) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await stopped(page, y);
    await page.reload();
    await expect(page.locator(".runway")).toHaveAttribute("data-paged", "", {
      timeout: 6500,
    });
    await stopped(page, y);
    if (name)
      await expect(page.locator(".spotlight h2")).toHaveAccessibleName(name);
    else {
      await page.mouse.wheel(0, 65);
      await stopped(page, y + 65);
    }
  }
  await page.getByRole("button", { name: "VYRA, inicio" }).click();
  await stopped(page, 0);
});

test("Una serie de giros separados no queda bloqueada al salir de Bloom", async ({
  page,
}) => {
  const [, , , bloom, store] = await start(page);
  await page.evaluate((y) => scrollTo(0, y), bloom);
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 100);
    if (i < 5) await page.waitForTimeout(270);
  }
  await expect
    .poll(() => page.evaluate(() => scrollY))
    .toBeGreaterThan(store + 75);
});
