import { buildTheme } from "./theme";

const light = buildTheme("light");
const dark = buildTheme("dark");

test("light primary is brand burgundy", () => {
  expect(light.primary).toBe("#582c36");
  expect(light.green).toBe("#582c36");
  expect(light.burgundy[700]).toBe("#582c36");
  expect(light.goldScale[400]).toBe("#c9b183");
});

test("dark is wine-black", () => {
  expect(dark.bg).toBe("#1b1013");
  expect(dark.card).toBe("#26171b");
  expect(dark.primary).toBe("#c9b183");
});

test("every key exists in both modes", () => {
  expect(Object.keys(light).sort()).toEqual(Object.keys(dark).sort());
  expect(Object.keys(light.tone).sort()).toEqual(Object.keys(dark.tone).sort());
});

test("no dark surface reuses its light value", () => {
  const keys = [
    "bg",
    "card",
    "cardAlt",
    "inputBg",
    "text",
    "border",
    "brandSoft",
    "surface2",
    "successSoft",
    "warningSoft",
    "dangerSoft",
    "infoSoft",
    "greenPale",
    "goldPale",
    "cream",
  ] as const;
  for (const k of keys) expect([k, dark[k]]).not.toEqual([k, light[k]]);
});

test("tailwind config matches theme", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const tw = require("../tailwind.config.js");
  expect(tw.theme.extend.colors.burgundy[700]).toBe("#582c36");
  expect(tw.theme.extend.colors.gold[400]).toBe("#c9b183");
});
