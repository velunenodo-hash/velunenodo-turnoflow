// Contraste (WCAG) de cada combinación de texto y fondo de los colores de los negocios (en claro y en
// oscuro) y de los estados de los turnos en el panel. Los colores se leen del código (globals.css,
// lib/accents.ts, data/businesses.ts, Tailwind y el panel): si alguien cambia uno, se vuelve a medir.
// Uso: node tests/contrast.mjs (también corre dentro de npm run qa).
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { ACCENTS } from "../lib/accents.ts";
import { businesses } from "../data/businesses.ts";

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

// Todo color se pasa a [r, g, b, alfa] (0 a 255; alfa de 0 a 1).
const hex = (value) => {
  const h = value.slice(1);
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  return [...[0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)), 1];
};

function oklch(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const [l, m, s] = [L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.291485548 * b].map((v) => v ** 3);
  const gamma = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.round(255 * Math.min(1, Math.max(0, gamma(v))))).concat(1);
}

function parseColor(value) {
  const text = value.trim();
  if (text.startsWith("#")) return hex(text);
  const rgb = text.match(/^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/);
  if (rgb) return rgb.slice(1).map(Number);
  throw new Error(`Color que no se sabe leer: ${value}`);
}

// Color de Tailwind ("emerald-300" o "emerald-400/10"), leído de su propio tema.
const tailwindTheme = read("node_modules/tailwindcss/theme.css");
function tailwind(name) {
  const [color, alpha] = name.split("/");
  const found = tailwindTheme.match(new RegExp(`--color-${color}: oklch\\(([\\d.]+)% ([\\d.]+) ([\\d.]+)\\)`));
  if (!found) throw new Error(`Color de Tailwind desconocido: ${color}`);
  const rgb = oklch(found[1] / 100, Number(found[2]), Number(found[3]));
  return [...rgb.slice(0, 3), alpha ? alpha / 100 : 1];
}

const over = ([r, g, b, a], base) => [r, g, b].map((c, i) => c * a + base[i] * (1 - a)).concat(1);
const mix = (one, share, two) => one.map((c, i) => c * share + two[i] * (1 - share));

function ratio(text, background) {
  const luminance = (color) => {
    const [r, g, b] = color.slice(0, 3).map((v) => v / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(over(text, background)), luminance(background)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// Variables de un bloque de globals.css (el primero que empieza con ese selector).
const css = read("app/globals.css");
function block(selector) {
  const start = css.indexOf(`\n${selector} {`);
  if (start < 0) throw new Error(`No está el bloque ${selector} en globals.css`);
  const body = css.slice(start, css.indexOf("\n}", start));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

// Devuelve { measured, problems }. Todos los textos medidos son de tamaño normal: piden 4.5:1.
export function checkContrast() {
  const problems = [];
  let measured = 0;
  const expect = (what, text, background, minimum = 4.5) => {
    measured++;
    const value = ratio(text, background);
    if (value < minimum) problems.push(`${what}: ${value.toFixed(2)}:1`);
  };

  const light = block(":root");
  const dark = block(':root[data-theme="dark"],\n:root[data-theme="dark"] .theme-light');
  const darkRules = css.slice(css.indexOf('\n:root[data-theme="dark"] .theme-light {'));
  const softMix = darkRules.match(/--biz-accent-soft: color-mix\(in srgb, var\(--biz-accent\) (\d+)%, (#\w+)\)/);
  const accentMix = darkRules.match(/--ui-accent: color-mix\(in srgb, var\(--biz-accent\) (\d+)%, (#\w+)\)/);
  const white = hex(light["--on-accent"]);

  const accents = [
    ...Object.entries(ACCENTS).map(([key, accent]) => [`acento ${key}`, accent]),
    ...businesses.map(({ slug, accent }) => [`negocio ${slug}`, accent]),
  ];
  for (const [name, accent] of accents) {
    const [main, to, soft] = [accent.main, accent.to, accent.soft].map(hex);
    for (const end of [main, to]) expect(`${name}: texto blanco sobre su color`, white, end);
    const modes = [
      ["claro", light, main, soft],
      ["oscuro", dark, mix(main, accentMix[1] / 100, hex(accentMix[2])), mix(main, softMix[1] / 100, hex(softMix[2]))],
    ];
    for (const [mode, tokens, accentText, accentSoft] of modes) {
      const backgrounds = { fondo: hex(tokens["--biz-bg"]), tarjeta: hex(tokens["--biz-surface"]), "tono suave": accentSoft };
      for (const [where, background] of Object.entries(backgrounds)) {
        expect(`${name} (${mode}): color del negocio como texto sobre ${where}`, accentText, background);
        expect(`${name} (${mode}): texto sobre ${where}`, hex(tokens["--biz-text"]), background);
        expect(`${name} (${mode}): texto secundario sobre ${where}`, hex(tokens["--biz-muted"]), background);
      }
    }
  }

  // Estados de los turnos en el panel (siempre oscuro): pastilla de color sobre la tarjeta del turno.
  const card = over(parseColor(light["--tf-tile"]), parseColor(light["--tf-surface"]));
  const dashboard = read("app/components/BusinessDashboard.tsx");
  const states = [...dashboard.slice(dashboard.indexOf("const statusClass")).slice(0, 400).matchAll(/"bg-([\w/-]+) text-([\w-]+)"/g)];
  if (states.length !== 3) problems.push(`Se esperaban 3 estados en el panel y hay ${states.length}`);
  for (const [, background, text] of states) {
    expect(`panel: estado ${text} sobre su pastilla`, tailwind(text), over(tailwind(background), card));
  }
  // En la vista de la semana el estado tiñe toda la caja y el texto es el claro o el secundario.
  const week = [...read("app/components/WeekGrid.tsx").matchAll(/box: "[^"]*?\bbg-([\w-]+\/\d+)/g)];
  if (week.length !== 3) problems.push(`Se esperaban 3 estados en la semana y hay ${week.length}`);
  for (const [, background] of week) {
    for (const text of ["--tf-text", "--tf-muted"]) {
      expect(`semana: ${text} sobre ${background}`, parseColor(light[text]), over(tailwind(background), card));
    }
  }
  return { measured, problems };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { measured, problems } = checkContrast();
  console.log(problems.length ? problems.join("\n") : `Contraste bien en las ${measured} combinaciones.`);
  process.exit(problems.length ? 1 : 0);
}
