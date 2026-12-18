import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1220, height: 768 },
  });
  await page.goto(pathToFileURL(resolve("public/boots.svg")).href);
  for (const width of [1220, 610, 305, 190]) {
    const height = Math.round((width * 768) / 1220);
    await page.evaluate(
      ([w, h]) => {
        const root = document.documentElement;
        root.setAttribute("width", String(w));
        root.setAttribute("height", String(h));
      },
      [width, height],
    );
    await page.screenshot({
      path: `/tmp/boots-${width}.png`,
      clip: { x: 0, y: 0, width, height },
    });
  }
} finally {
  await browser.close();
}
