#!/usr/bin/env node
/**
 * Redesign check — screenshots pages at phone and desktop width in light and
 * dark mode, and fails on horizontal page overflow or console errors.
 *
 *   node scripts/redesign-check.mjs --role teacher --pages dashboard,students [--slow] [--out <dir>] [--widths 390,1280]
 *   node scripts/redesign-check.mjs --public          # landing + login, logged out
 *
 * Logged-in runs read QH_EMAIL / QH_PASSWORD from the environment (never from a file).
 * Read-only: it only opens pages; it never clicks save/delete/send.
 * Playwright: `npm i -D @playwright/test` here, or set PW_FROM to another project's package.json.
 */
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith("--")) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : true]);
    return acc;
  }, []),
);
const BASE = process.env.QH_URL ?? "http://localhost:8080";
const OUT = typeof args.out === "string" ? args.out : "/tmp/qh-redesign";
const WIDTHS = (typeof args.widths === "string" ? args.widths : "390,1280").split(",").map(Number);
mkdirSync(OUT, { recursive: true });

const req = createRequire(process.env.PW_FROM ?? import.meta.url);
const { chromium } = req("@playwright/test");

const browser = await chromium.launch();
let failed = 0;

async function probe(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

async function setTheme(page, mode) {
  await page.evaluate((m) => {
    localStorage.setItem("qh-theme", m);
    document.documentElement.classList.toggle("dark", m === "dark");
  }, mode);
}

async function check({ name, url, login }) {
  for (const w of WIDTHS) {
    for (const mode of ["light", "dark"]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      if (args.slow) {
        const cdp = await ctx.newCDPSession(page);
        await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 1500, downloadThroughput: 50_000, uploadThroughput: 50_000 });
      }
      await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
      await setTheme(page, mode);
      if (login) await login(page);
      await page.goto(BASE + url, { waitUntil: args.slow ? "domcontentloaded" : "networkidle" });
      await setTheme(page, mode);
      await page.waitForTimeout(args.slow ? 600 : 900);
      const overflow = await probe(page);
      const file = `${OUT}/${name}-${w}-${mode}${args.slow ? "-slow" : ""}.jpg`;
      await page.screenshot({ path: file, quality: 65, fullPage: true });
      const bad = overflow > 0 || errors.length > 0;
      if (bad) failed++;
      console.log(`${bad ? "FAIL" : "ok  "} ${name.padEnd(28)} ${String(w).padStart(4)} ${mode.padEnd(5)} overflow=${overflow} errors=${errors.length}${errors.length ? "  " + errors[0].slice(0, 140) : ""}`);
      await ctx.close();
    }
  }
}

if (args.public) {
  await check({ name: "public-landing", url: "/" });
} else {
  const { QH_EMAIL, QH_PASSWORD } = process.env;
  if (!QH_EMAIL || !QH_PASSWORD) {
    console.error("Set QH_EMAIL and QH_PASSWORD for a test account of the role you are checking.");
    process.exit(2);
  }
  const login = async (page) => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const email = page.locator('input[type="email"]');
    if (!(await email.isVisible().catch(() => false))) {
      await page.getByRole("button", { name: /تسجيل الدخول|ابدأ الآن|ادخل/ }).first().click();
    }
    await email.fill(QH_EMAIL);
    await page.locator('input[autocomplete="current-password"]').fill(QH_PASSWORD);
    await page.locator('button[type="submit"]').click();
    await page.waitForLoadState("networkidle");
  };
  const pages = String(args.pages ?? "dashboard").split(",");
  for (const id of pages) await check({ name: `${args.role ?? "user"}-${id}`, url: `/#${id}`, login });
}

await browser.close();
console.log(failed ? `\n${failed} check(s) failed. Screenshots: ${OUT}` : `\nAll checks passed. Screenshots: ${OUT}`);
process.exit(failed ? 1 : 0);
