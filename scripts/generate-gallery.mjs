// Genera las ilustraciones de ejemplo extra de las galerías (SVG propios, sin librerías).
// Uso: node scripts/generate-gallery.mjs
// Son imágenes de ejemplo: se pueden reemplazar por fotos reales con el mismo nombre.
import fs from "node:fs";

const W = "#fff7f2"; // luz
const D = "#2b1d24"; // trazo oscuro

const rect = (x, y, w, h, fill, rx = 0, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${extra}/>`;
const circle = (cx, cy, r, fill, extra = "") => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${extra}/>`;
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;

const svg = (from, to, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">` +
  `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>` +
  `${rect(0, 0, 600, 600, "url(#g)")}${body}</svg>\n`;

const floor = () => rect(0, 450, 600, 150, D, 0, ' fill-opacity=".35"');
const plant = (x) =>
  path(`M${x} 390c-60-30-60-100-45-130 35 25 55 70 45 130Z`, W) +
  path(`M${x} 390c-5-70 20-130 55-145 10 55-5 115-55 145Z`, W, ' fill-opacity=".75"') +
  path(`M${x - 38} 388h76l-12 70h-52Z`, D);

// Un mueble distinto según el rubro.
const furniture = {
  // Mesa de manicura con lámpara y esmaltes
  unas: () =>
    rect(110, 340, 300, 24, W, 12) + rect(130, 364, 20, 100, D) + rect(370, 364, 20, 100, D) +
    path("M150 340V220q0-30 40-30h40", "none", ` stroke="${D}" stroke-width="14" stroke-linecap="round"`) +
    path("M215 170h60l16 44h-92Z", W) +
    [260, 300, 340].map((x) => rect(x, 300, 26, 40, D, 6) + rect(x + 7, 278, 12, 22, W, 3)).join(""),
  // Camilla con toalla enrollada
  camilla: () =>
    rect(90, 330, 360, 50, W, 20) + rect(110, 380, 18, 84, D) + rect(412, 380, 18, 84, D) +
    rect(110, 296, 100, 38, D, 18) + circle(380, 305, 26, W) + circle(380, 305, 12, D) +
    circle(280, 200, 14, W) + path("M270 270q-20-25 8-45t6-42", "none", ` stroke="${W}" stroke-width="8" stroke-linecap="round"`),
  // Sillón de peluquería con espejo
  sillon: () =>
    circle(210, 230, 110, W, ' fill-opacity=".9"') + circle(210, 230, 92, D, ' fill-opacity=".2"') +
    rect(300, 250, 80, 130, D, 30) + rect(270, 360, 150, 40, D, 18) + rect(335, 400, 20, 50, W) + rect(290, 446, 110, 16, W, 8),
};

const interior = (kind) => floor() + rect(60, 70, 170, 12, W, 6) + [80, 130, 180].map((x) => rect(x, 38, 28, 32, W, 6)).join("") + furniture[kind]() + plant(500);

const front = () =>
  rect(0, 480, 600, 120, D, 0, ' fill-opacity=".45"') +
  rect(80, 130, 440, 350, W, 18) +
  [0, 1, 2, 3, 4, 5, 6].map((i) => path(`M${70 + i * 66} 150h66v50a33 33 0 0 1-66 0Z`, i % 2 ? W : D)).join("") +
  rect(115, 265, 220, 170, D, 14) + circle(180, 340, 34, W, ' fill-opacity=".85"') + rect(236, 320, 60, 115, W, 30, ' fill-opacity=".7"') +
  rect(375, 265, 100, 215, D, 50) + circle(395, 385, 8, W) +
  circle(225, 130, 0, W) + plant(540).replaceAll("390", "420");

// Bandeja de herramientas (la usa Glow)
const tools = () =>
  rect(70, 150, 460, 300, W, 40) +
  rect(130, 200, 36, 200, D, 18) + path("M136 200l12-45 12 45Z", D) +
  rect(210, 280, 60, 120, D, 14) + rect(226, 215, 28, 65, D, 8) +
  circle(360, 260, 55, "none", ` stroke="${D}" stroke-width="16"`) + rect(352, 315, 16, 90, D, 8) +
  [440, 480].map((x) => rect(x, 205, 18, 190, D, 9)).join("");

const businesses = {
  glowesthetic: ["#db2777", "#7e22ce", "unas"],
  "manos-de-seda": ["#f08a9d", "#a21caf", "unas"],
  "calma-masajes": ["#4fb3a5", "#115e59", "camilla"],
  "piel-suave": ["#f2a65a", "#9a3412", "camilla"],
  "brisa-spa": ["#6cb6e8", "#1d4ed8", "camilla"],
  "barberia-don-ciro": ["#7b8aa3", "#1e293b", "sillon"],
  "tijera-viva": ["#a78bfa", "#5b21b6", "sillon"],
  "estudio-lima": ["#8fd06b", "#15803d", "unas"],
  "centro-raiz": ["#e0b45a", "#854d0e", "camilla"],
};

for (const [slug, [from, to, kind]] of Object.entries(businesses)) {
  const dir = new URL(`../public/demo/${slug}/`, import.meta.url);
  fs.mkdirSync(dir, { recursive: true });
  const scenes = [interior(kind), front(), ...(slug === "glowesthetic" ? [tools()] : [])];
  scenes.forEach((body, i) => fs.writeFileSync(new URL(`gallery-${5 + i}.svg`, dir), svg(from, to, body)));
}
