// Saca capturas de pantallas con Chrome para revisarlas (uso del planificador).
// Uso: levantar la página (NEXT_PUBLIC_SUPABASE_URL= npx next dev -p 3300) y correr:
//   node scripts/capturar.mjs '[["portada","/",0],["negocio","/site/glowesthetic",1]]' 390 844
// Cada ruta es [nombre, dirección, páginaCompleta(1/0)]. Guarda en /tmp/cap/<ancho>-<nombre>.png.
// Necesita Chrome en /usr/bin/google-chrome (o cambiar executablePath).
import { chromium } from "playwright-core";
const BASE = "http://localhost:3300";
const rutas = JSON.parse(process.argv[2]);
const w = Number(process.argv[3] || 390), h = Number(process.argv[4] || 844);
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" });
// TEMA=dark saca las capturas en modo oscuro (guarda tf-theme=dark en el navegador).
const tema = process.env.TEMA === "dark" ? "dark" : "light";
await ctx.addInitScript((t) => { try { localStorage.setItem("tf-theme", t); } catch {} }, tema);
const sufijo = tema === "dark" ? "-oscuro" : "";
for (const [nombre, ruta, full] of rutas) {
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e).slice(0, 120)));
  try {
    const r = await page.goto(BASE + ruta, { waitUntil: "load", timeout: 90000 });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `/tmp/cap/${w}-${nombre}${sufijo}.png`, fullPage: !!full, clip: full ? undefined : undefined });
    console.log(nombre, r?.status(), errs.length ? "ERR:" + errs.join("|") : "");
  } catch (e) { console.log(nombre, "FALLA", String(e).slice(0, 100)); }
  await page.close();
}
await browser.close();
