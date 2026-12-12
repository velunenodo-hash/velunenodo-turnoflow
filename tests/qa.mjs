// Prueba automática del sitio: abre un navegador, recorre las pantallas como lo haría
// una persona y avisa qué falla. Uso: npm run qa
// - Escenario A: con una base de datos simulada (tests/mock-supabase.mjs).
// - Escenario B: sin variables de Supabase (el panel no tiene que quedar en blanco).
// Variables opcionales: QA_APP_PORT, QA_MOCK_PORT, CHROMIUM_PATH.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";
import { AxeBuilder } from "@axe-core/playwright";
import { startMockSupabase, QA_USERS, QA_PASSWORD, qaSession, QA_CODE, QA_REVIEW_TOKENS } from "./mock-supabase.mjs";
import { buildWhatsAppLink, normalizeArPhone } from "../lib/whatsapp.ts";
import { businesses, getFeaturedBusinesses, meetsFeaturedBar } from "../data/businesses.ts";
import { formatDateLong, formatDateShort, formatPrice, formatTime } from "../lib/format.ts";
import { fechaDeResena } from "../lib/fechaDeResena.ts";
import { ruleRejection, mustArchive, logEntryFromDb, DB_RULE_MESSAGES } from "../lib/appointmentRules.ts";
import { buildIcs } from "../lib/calendar.ts";
import { openStatus } from "../lib/openNow.ts";
import { buildLocalBusinessJsonLd, serializeJsonLd } from "../lib/jsonld.ts";
import { inDateRange, presetRange } from "../lib/dateRange.ts";
import { estimatedIncome, freeGaps } from "../lib/todaySummary.ts";
import { checkContrast } from "./contrast.mjs";
import { activePromo } from "../lib/promo.ts";
import { describeError, cleanRoute } from "../lib/log.ts";
import { NOMBRE_PLATAFORMA, NOMBRES_VIEJOS } from "../lib/marca.ts";
import { negocioEnNumeros } from "../lib/negocioEnNumeros.ts";
import { AVATARES, avatarPara, avatarParaCada } from "../lib/avatares.ts";

const APP_PORT = Number(process.env.QA_APP_PORT || 3199);
// Puertos por debajo de los que el sistema usa para conexiones salientes (32768 en adelante):
// ahí a veces quedaban ocupados y la prueba se caía con "address already in use".
const MOCK_PORT = Number(process.env.QA_MOCK_PORT || 4399);
const BASE = `http://localhost:${APP_PORT}`;
// Así guarda supabase-js la sesión en el navegador (clave según el host de Supabase: localhost).
const SESSION_KEY = "sb-localhost-auth-token";
const IGNORED_CONSOLE = /Failed to load resource|favicon|next\/font|fonts\.g|ERR_|Fast Refresh|React DevTools|Download the/i;

const pathPart = (text) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
const results = [];
// Fallas que suelen deberse a la velocidad de la máquina o a `next dev` compilando por primera vez:
// la prueba se repite una vez y queda anotada en el resumen. Una falla real vuelve a fallar.
const TIMING_FAILURE = /Timeout|\b404\b|\(había: |ERR_|ECONNRESET|socket hang up|tardó/i;
const retried = [];
// Con QA_ONLY="texto" solo corren las pruebas cuyo nombre lo contiene (para arreglar una sin esperar todas).
// Se pueden separar varias con "|" (por ejemplo QA_ONLY="Reserva sin|Panel con").
const ONLY_LIST = process.env.QA_ONLY?.split("|");
const matchesOnly = (name) => !ONLY_LIST || ONLY_LIST.some((part) => name.includes(part));

function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH || "/opt/pw-browsers";
  if (fs.existsSync(root)) {
    for (const dir of fs.readdirSync(root).filter((d) => /^chromium-\d+/.test(d))) {
      for (const sub of fs.readdirSync(path.join(root, dir))) {
        const exe = path.join(root, dir, sub, "chrome");
        if (fs.existsSync(exe)) return exe;
      }
    }
  }
  return undefined; // que Playwright use su navegador por defecto
}

function isoDay(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  // hora local (no UTC), igual que la app
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function waitForServer(url, ms = 120000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(url);
      if (r.status < 500) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`El servidor no arrancó en ${ms / 1000}s (${url})`);
}

async function startApp(env) {
  // Cada escenario compila de cero: con lo guardado del anterior, `next dev` llegaba a servir variables
  // viejas o un 404 en pantallas que existen.
  // El servidor anterior puede estar terminando de escribir: se reintenta para no cortar toda la corrida.
  fs.rmSync(".next/dev", { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
  const child = spawn("npx", ["next", "dev", "-p", String(APP_PORT)], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_QA_REAL_BUSINESSES: "all", NEXT_PUBLIC_DATOS_EJEMPLO: "off", ...env },
    detached: true,
    stdio: "ignore",
  });
  await waitForServer(`${BASE}/`);
  // calienta las rutas principales para que la primera compilación no frene las pruebas
  for (const route of ["/", "/negocios", "/negocios/panel-de-ejemplo", "/terminos", "/privacidad", "/ingresar", "/site/glowesthetic", "/site/glowesthetic/services",
    "/site/glowesthetic/booking", "/site/glowesthetic/booking/confirmation", "/dashboard",
    "/dashboard/glowesthetic/settings", "/dashboard/glowesthetic/settings/services", "/dashboard/glowesthetic/settings/staff",
    "/dashboard/glowesthetic/new-appointment", "/dashboard/glowesthetic/edit-appointment/1", "/dashboard/manos-de-seda", "/dashboard/calma-masajes", "/api/keepalive",
    "/dashboard/glowesthetic/settings/account", "/dashboard/manos-de-seda/new-appointment", "/dashboard/manos-de-seda/edit-appointment/1",
    "/mis-turnos", "/para-negocios", "/planes", "/para-clientes", "/ayuda", "/ayuda/primeros-pasos", "/estado", "/explorar", "/explorar/glowesthetic", "/guardados", "/sitemap.xml", "/no-existe", "/site/no-existe",
    ...businesses.map((business) => `/site/${business.slug}`)]) {
    // Con la base colgada una página puede tardar: no se espera para siempre.
    // `next dev` a veces responde 404 mientras compila una pantalla que existe: se vuelve a pedir.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(BASE + route, { signal: AbortSignal.timeout(60000) });
        if (res.status !== 404 || route.includes("no-existe")) break;
      } catch {
        break;
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  return () => stopApp(child);
}

// Apaga la app y espera a que el puerto quede libre: si no, el escenario siguiente podría
// probar contra el servidor anterior.
async function stopApp(child) {
  const signal = (name) => { try { process.kill(-child.pid, name); } catch {} };
  signal("SIGTERM");
  const start = Date.now();
  while (Date.now() - start < 30000) {
    try {
      await fetch(BASE, { signal: AbortSignal.timeout(1000) });
    } catch (e) {
      if (e.cause?.code === "ECONNREFUSED") return;
    }
    if (Date.now() - start > 10000) signal("SIGKILL");
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`La app no se apagó (${BASE})`);
}

// Encabezado de la pantalla que se está probando: se escribe al correr su primera prueba.
let pendingSection = "";
const section = (title) => { pendingSection = title; };
function printSection() {
  if (pendingSection) console.log(`\n  — ${pendingSection} —`);
  pendingSection = "";
}

// true mientras corre el escenario con la base simulada: cada prueba arranca con los datos recién creados.
let freshData = false;

// Espera (hasta 10 s) a que lo que lee `read` sea lo esperado. Sirve para no leer la pantalla antes de tiempo.
async function until(read, expected, what) {
  const ok = typeof expected === "function" ? expected : (value) => value === expected;
  const end = Date.now() + 10000;
  let value;
  do {
    value = await read();
    if (ok(value)) return value;
    await new Promise((r) => setTimeout(r, 50));
  } while (Date.now() < end);
  throw new Error(`${what} (había: ${JSON.stringify(value)})`);
}

// Espera `job`, pero nunca más de `ms`: sin JavaScript el navegador no avisa cuándo dibuja.
const atMost = (ms, job) => {
  let timer;
  return Promise.race([job, new Promise((r) => { timer = setTimeout(r, ms); })]).finally(() => clearTimeout(timer));
};
// Dos cuadros dibujados: lo que cambió con la última acción ya está en pantalla.
const twoFrames = (page) =>
  atMost(500, page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))).catch(() => {}));
// Espera a que la pantalla quede quieta: fundidos y transiciones terminados
// (no las animaciones sin fin ni las que dependen del scroll).
async function settle(page) {
  await twoFrames(page);
  await atMost(3000, page.evaluate(() => Promise.all(document.getAnimations()
    .filter((a) => a.playState === "running" && a.timeline === document.timeline && a.effect?.getComputedTiming().endTime !== Infinity)
    .map((a) => a.finished.catch(() => {})))).catch(() => {}));
  await twoFrames(page);
}

// Por defecto cada prueba arranca con la sesión iniciada como dueño de Glow Esthetic.
// Con { session: null } arranca sin iniciar sesión; con { session: "<negocio>" }, como dueño de ese negocio.
// `expectedErrors`: errores que la prueba provoca a propósito y no cuentan como falla.
// `data`: turnos que se cargan en la base simulada antes de empezar.
async function check(browser, name, fn, options = {}, attempt = 1) {
  const { session = "glowesthetic", expectedErrors, data, armado = false, ...contextOptions } = options;
  if (!matchesOnly(name)) return;
  printSection();
  // Un negocio vacío (Calma, en la base simulada) va solo al asistente de armado la primera vez (tarea 271):
  // las pruebas lo dan por visto, salvo las del asistente (`armado: true`).
  const storageState = session
    ? {
        cookies: [],
        origins: [
          {
            origin: BASE,
            localStorage: [
              { name: SESSION_KEY, value: JSON.stringify(qaSession(session)) },
              ...(armado ? [] : [{ name: `tf-armado-visto-${session}`, value: "1" }]),
            ],
          },
        ],
      }
    : undefined;
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, storageState, ...contextOptions });
  // El botón "N" de Next en modo desarrollo flota abajo a la izquierda y taparía la barra inferior del panel
  // (no existe en producción). Se esconde; los errores de Next se siguen detectando por su texto.
  await context.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = "nextjs-portal { pointer-events: none !important; }";
      document.head.appendChild(style);
    });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(25000);
  const problems = [];
  page.on("pageerror", (e) => problems.push(`Error en la página: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !IGNORED_CONSOLE.test(m.text())) problems.push(`Error en consola: ${m.text().slice(0, 200)}`);
  });
  const started = Date.now();
  try {
    // Ninguna prueba depende de lo que dejó la anterior: se puede cambiar el orden o correr una sola.
    if (freshData) {
      await resetMock();
      if (data) await addAppointments(data);
    }
    await fn(page);
    // Margen para juntar errores que aparecen un instante después de la última acción.
    await page.waitForTimeout(300);
    const overlay = expectedErrors ? 0 : await page.getByText(/Runtime Error|Build Error|Unhandled Runtime Error/).count();
    if (overlay > 0) problems.push("Next muestra un error en pantalla");
    const text = (await page.locator("body").innerText()).trim();
    if (text.length < 15) problems.push("La pantalla quedó en blanco");
    const unexpected = problems.filter((p) => !expectedErrors?.test(p));
    if (unexpected.length) throw new Error(unexpected.join(" | "));
    results.push({ name, ok: true });
    const seconds = Math.round((Date.now() - started) / 1000);
    console.log(`  ✔ ${name}${seconds >= 10 ? ` (${seconds} s)` : ""}`);
  } catch (e) {
    const detail = String(e.message || e).split("\n")[0].slice(0, 300);
    if (attempt === 1 && TIMING_FAILURE.test(detail)) {
      console.log(`  ↻ ${name}: parece una falla de tiempo, se repite una vez\n      → ${detail}`);
      retried.push(`${name}: ${detail}`);
      await context.close();
      return check(browser, name, fn, options, 2);
    }
    // Foto de la pantalla en el momento de la falla, para entender qué pasó.
    const shot = path.join(os.tmpdir(), `qa-falla-${results.length + 1}.png`);
    const saved = await page.screenshot({ path: shot, timeout: 5000 }).then(() => ` · foto: ${shot}`, () => "");
    results.push({ name, ok: false, detail, url: page.url() });
    console.log(`  ✘ ${name}\n      → ${detail}\n      (en ${page.url()}${saved})`);
  } finally {
    await context.close();
  }
}

const go = (page, route) => page.goto(BASE + route, { waitUntil: "load", timeout: 60000 });
// La portada lista para tocar: el carrusel se marca cuando la página ya respondió.
// Un filtro tocado antes puede cambiar la dirección sin que la lista se entere.
const goHome = async (page) => {
  await go(page, "/");
  await page.locator('[data-testid="carousel-track"][data-ready]').waitFor({ state: "attached" });
};

// La ruta que usa el cron diario de Vercel para que Supabase no se pause.
// No es una pantalla: se pide directo, sin navegador.
async function checkKeepalive(name, { ok, reason }) {
  if (!matchesOnly(name)) return;
  printSection();
  try {
    const res = await fetch(`${BASE}/api/keepalive`, { signal: AbortSignal.timeout(60000) });
    const body = await res.json();
    if (body.ok !== ok) throw new Error(`Se esperaba ok=${ok} y respondió ${JSON.stringify(body)}`);
    if (res.status !== (ok ? 200 : 503)) throw new Error(`Código inesperado: ${res.status}`);
    if (reason && !reason.test(body.reason || "")) throw new Error(`Motivo inesperado: ${body.reason}`);
    results.push({ name, ok: true });
    console.log(`  ✔ ${name}`);
  } catch (e) {
    const detail = String(e.message || e).split("\n")[0].slice(0, 300);
    results.push({ name, ok: false, detail, url: `${BASE}/api/keepalive` });
    console.log(`  ✘ ${name}\n      → ${detail}`);
  }
}

// /estado: página interna de salud. Se pide directo y se mira el texto.
async function checkEstado(name, { supabase }) {
  if (!matchesOnly(name)) return;
  printSection();
  try {
    const res = await fetch(`${BASE}/estado`, { signal: AbortSignal.timeout(60000) });
    const html = await res.text();
    if (res.status !== 200) throw new Error(`Código inesperado: ${res.status}`);
    if (!/noindex/.test(html)) throw new Error("Falta noindex");
    if (!/Estado del sitio/.test(html) || !/Versión/.test(html) || !/Hora \(Buenos Aires\)/.test(html)) throw new Error("Faltan datos en /estado");
    const text = html.match(/data-testid="estado-supabase"[^>]*>([\s\S]*?)<\/dd>/)?.[1].replace(/<!--.*?-->/g, "") || "";
    if (!supabase.test(text)) throw new Error(`Texto de Supabase inesperado: ${text}`);
    results.push({ name, ok: true });
    console.log(`  ✔ ${name}`);
  } catch (e) {
    const detail = String(e.message || e).split("\n")[0].slice(0, 300);
    results.push({ name, ok: false, detail, url: `${BASE}/estado` });
    console.log(`  ✘ ${name}\n      → ${detail}`);
  }
}

const business0 = (list, slug) => list.find((b) => b.slug === slug);

// Colores calculados de un elemento como [r, g, b, a] (el navegador puede darlos en lab/oklab: se pasan por un canvas).
const textAndBackground = (locator, textSelector) => locator.evaluate((el, sel) => {
  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d");
  const rgba = (color) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const text = sel ? el.querySelector(sel) : el;
  return [rgba(getComputedStyle(text).color), rgba(getComputedStyle(el).backgroundColor)];
}, textSelector);

// Contraste (WCAG) entre dos colores [r, g, b, a]. Un fondo translúcido se mezcla con el fondo oscuro de la página.
function contrastRatio([r1, g1, b1], [r2, g2, b2, a2 = 1]) {
  const under = a2 < 1 ? 18 : 0; // el fondo de la página oscura
  const mix = (c) => c * a2 + under * (1 - a2);
  const lum = (r, g, b) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const l1 = lum(r1, g1, b1);
  const l2 = lum(mix(r2), mix(g2), mix(b2));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// Reserva, paso 2: abre "Escribir la fecha" y la completa (los horarios aparecen solos).
async function typeBookingDate(page, date) {
  await page.getByText("Escribir la fecha").click();
  await page.locator('input[type="date"]').fill(date);
}

async function reservar(page, { slug, serviceId, staffId, date, time, name = "", phone = "" }) {
  await go(page, `/site/${slug}/booking/confirmation?serviceId=${serviceId}&staffId=${staffId}&date=${date}&time=${time}`);
  // Sin esto, en una máquina lenta se puede escribir antes de que la pantalla esté lista y el texto se borra.
  await page.waitForLoadState("networkidle");
  if (name) await page.locator('input[name="customer"]').fill(name);
  if (phone) await page.locator('input[name="phone"]').fill(phone);
  await page.getByRole("button", { name: "Confirmar reserva" }).click();
}

// Cambia de usuario en medio de una prueba (sin pasar por el formulario)
const setSession = (page, slug) =>
  page.evaluate(([key, value]) => localStorage.setItem(key, value), [SESSION_KEY, JSON.stringify(qaSession(slug))]);

// Falla si la pantalla tiene scroll horizontal o algún texto cortado.
async function assertFits(page) {
  await page.waitForLoadState("networkidle");
  const problem = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > width) return `scroll horizontal (${document.documentElement.scrollWidth}px en ${width}px)`;
    for (const el of document.body.querySelectorAll("*")) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const box = el.getBoundingClientRect();
      if (box.width <= 1 || el.closest("nextjs-portal, script, style, select")) continue;
      // En el carrusel de la portada las tarjetas vecinas asoman a propósito (se desliza hacia el costado).
      // Lo mismo la fila de zonas y la de estados del panel, que en el celular se deslizan.
      const scroller = el.closest('[data-testid="week-grid-scroll"], [data-testid="carousel-track"], [data-testid="zone-chips"], [data-testid="rubro-chips"], [data-testid="status-chips"], [data-testid="sheet-days"], [data-testid="sheet-staff"], [data-testid="gallery-row"], [data-testid="before-after-carousel"] ul, [role="tablist"], [data-testid="category-chips"]');
      if (scroller && scroller.scrollWidth > scroller.clientWidth) continue;
      const style = getComputedStyle(el);
      const clipped =
        (style.overflowX !== "visible" && el.scrollWidth > el.clientWidth + 1) ||
        (style.overflowY !== "visible" && el.scrollHeight > el.clientHeight + 1);
      if (clipped || box.left < -1 || box.right > width + 1) return `texto cortado: "${el.textContent.trim().slice(0, 60)}"`;
    }
    return null;
  });
  if (problem) throw new Error(`En ${page.viewportSize().width}px hay ${problem}`);
}

// Zonas táctiles (44×44 px) y tamaño del texto (14 px) de lo que hay en pantalla, pensado para el celular.
// Quedan afuera los links dentro de un párrafo, lo que no se ve y las etiquetas (texto en mayúsculas o
// con letra espaciada, como "SERVICIOS" o "Destacado").
async function touchProblems(page) {
  return page.evaluate(() => {
    const found = [];
    const describe = (el) => `${el.tagName.toLowerCase()}${el.getAttribute("data-testid") ? `[${el.getAttribute("data-testid")}]` : ""} "${(el.getAttribute("aria-label") || el.textContent || el.getAttribute("name") || "").trim().replace(/\s+/g, " ").slice(0, 30)}"`;
    const visible = (el) => {
      const box = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return box.width > 1 && box.height > 1 && style.visibility !== "hidden" && style.display !== "none" && !el.closest("nextjs-portal, [aria-hidden='true'], [inert]");
    };
    const targets = new Set();
    for (const el of document.querySelectorAll('a[href], button, select, textarea, [role="tab"], input:not([type="hidden"])')) {
      if (!visible(el) && !(el.matches('input[type="radio"], input[type="checkbox"]') && el.labels?.[0] && visible(el.labels[0]))) continue;
      const own = el.matches('input[type="radio"], input[type="checkbox"]') && el.labels?.[0] ? el.labels[0] : el;
      if (el.matches("a")) {
        const parent = el.parentElement;
        const inText = getComputedStyle(el).display === "inline" && [...parent.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (inText) continue;
      }
      if (getComputedStyle(el).position === "fixed" && el.getBoundingClientRect().right < 0) continue;
      targets.add(own);
    }
    for (const el of targets) {
      // Medida de diseño (sin la escala del carrusel, que achica a los vecinos del centro)
      const width = el.offsetWidth || el.getBoundingClientRect().width;
      const height = el.offsetHeight || el.getBoundingClientRect().height;
      if (width < 43.5 || height < 43.5) found.push(`zona táctil de ${Math.round(width)}×${Math.round(height)} px: ${describe(el)}`);
    }
    for (const el of document.body.querySelectorAll("*")) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      // La ilustración del panel en /negocios es un dibujo, no una pantalla real
      if (el.closest("script, style, nextjs-portal, svg, figure") || !visible(el)) continue;
      const style = getComputedStyle(el);
      const size = parseFloat(style.fontSize);
      if (size >= 13.95) continue;
      const label = style.textTransform === "uppercase" || parseFloat(style.letterSpacing) > 0.5;
      if (!label) found.push(`texto de ${size} px: ${describe(el)}`);
    }
    return [...new Set(found)];
  });
}

// Textos de ayuda dentro de los campos (placeholder) que no entran y quedan cortados.
async function clippedPlaceholders(page) {
  return page.evaluate(() => {
    const context = document.createElement("canvas").getContext("2d");
    return [...document.querySelectorAll("input[placeholder], textarea[placeholder]")].flatMap((field) => {
      if (!field.getClientRects().length) return [];
      const style = getComputedStyle(field);
      context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      // El ancho se saca de la caja: en algunos campos `clientWidth` ya viene sin el relleno.
      const room = field.getBoundingClientRect().width - ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"]
        .reduce((total, side) => total + parseFloat(style[side]), 0);
      return context.measureText(field.placeholder).width > room + 1 ? [`texto de ayuda cortado: "${field.placeholder}"`] : [];
    });
  });
}

// Avanza con Tab hasta que el foco llega al elemento, como alguien que no usa mouse ni dedo.
async function tabTo(page, locator) {
  await locator.waitFor();
  for (let i = 0; i < 90; i++) {
    if (await locator.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Con el teclado no se llega a ${locator}`);
}

const hasFocus = (locator) => locator.evaluate((el) => el === document.activeElement);

// El aviso de error está asociado a su campo y el foco va ahí.
async function expectFieldError(page, field, message) {
  await page.getByText(message).first().waitFor();
  await page.waitForFunction((el) => el === document.activeElement && el.getAttribute("aria-describedby"), await field.elementHandle(), { timeout: 5000 })
    .catch(() => { throw new Error(`"${message}": el foco no va al campo o el aviso no está asociado`); });
  const described = await field.evaluate((el) => document.getElementById(el.getAttribute("aria-describedby"))?.textContent ?? "");
  if (!message.test(described)) throw new Error(`El campo describe "${described}" en vez de ${message}`);
}

// Celulares: el más común y uno angosto.
const PHONES = [{ width: 390, height: 844 }, { width: 360, height: 740 }];

// Accesibilidad básica de la pantalla: un solo h1, campos con etiqueta, botones y links con texto
// que un lector de pantalla pueda decir, e imágenes con alt. Devuelve la lista de fallas.
async function accessibilityProblems(page) {
  await page.waitForLoadState("networkidle");
  await page.locator("h1").first().waitFor();
  await page.waitForFunction(() => !document.querySelector('[data-testid$="skeleton"]'));
  return page.evaluate(() => {
    const visible = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
    const describe = (el) => `<${el.tagName.toLowerCase()}${["type", "name", "href", "src"]
      .filter((a) => el.getAttribute(a)).map((a) => ` ${a}="${el.getAttribute(a).slice(0, 40)}"`).join("")}>`;
    const byIds = (el) => (el.getAttribute("aria-labelledby") || "").split(/\s+/)
      .map((id) => (id && document.getElementById(id)?.textContent) || "").join(" ").trim();
    const ariaName = (el) => byIds(el) || (el.getAttribute("aria-label") || "").trim();
    const textName = (el) => {
      const copy = el.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      copy.querySelectorAll("img[alt]").forEach((img) => img.replaceWith(` ${img.alt} `));
      return copy.textContent.trim();
    };
    const found = [];
    const h1 = [...document.querySelectorAll("h1")].filter(visible).length;
    if (h1 !== 1) found.push(`${h1} títulos h1`);
    for (const el of document.querySelectorAll('input:not([type="hidden"], [type="submit"], [type="button"]), select, textarea')) {
      if (!visible(el)) continue;
      const labelled = [...(el.labels || [])].some((label) => textName(label.querySelector("span") ?? label));
      if (!labelled && !ariaName(el)) found.push(`campo sin etiqueta ${describe(el)}`);
    }
    for (const el of document.querySelectorAll('button, a[href], summary, [role="button"], input[type="submit"], input[type="button"]')) {
      if (!visible(el)) continue;
      // Un botón de solo ícono o símbolo ("×", "←") necesita aria-label.
      const name = ariaName(el) || textName(el) || el.value || "";
      if (!/[\p{L}\p{N}]/u.test(name)) found.push(`botón o link sin texto ${describe(el)}`);
    }
    for (const img of document.querySelectorAll("img:not([alt])")) found.push(`imagen sin alt ${describe(img)}`);
    return found;
  });
}

// Recorre la pantalla con la tecla Tab y devuelve los elementos que no muestran dónde está el foco.
async function focusProblems(page) {
  const found = [];
  let reached = 0;
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    const state = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body || el.closest("nextjs-portal")) return null;
      if (el.dataset.qaFocus) return "repetido";
      el.dataset.qaFocus = "1";
      const style = getComputedStyle(el);
      const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2 && !/, 0\)$|transparent/.test(style.outlineColor);
      return outline || style.boxShadow !== "none" ? "ok" : `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || el.name || "").trim().slice(0, 30)}"`;
    });
    if (state === null) { if (reached) break; continue; }
    if (state === "repetido") continue;
    reached++;
    if (state !== "ok") found.push(`foco invisible en ${state}`);
  }
  if (!reached) found.push("no se puede llegar a nada con el teclado");
  return found;
}

// El panel tiene cinco secciones: "Hoy" (la que abre), "Turnos", "Servicios", "Mi página" y "Más".
const PANEL_TABS = ["Hoy", "Turnos", "Servicios", "Mi página", "Más"];
const openTab = (page, name) => page.getByRole("tab", { name, exact: true }).click();

// "Recordatorios de mañana" viene plegado: se abre para mirar las filas (vacío no se pliega).
async function openReminders(page) {
  const box = page.getByTestId("reminders");
  await box.waitFor();
  const closed = await box.evaluate((el) => el.tagName === "DETAILS" && !el.open);
  if (closed) await box.locator("summary").click();
  return box;
}

// Las acciones secundarias de cada turno están en su menú "Más".
async function menuAction(card, name) {
  await card.getByRole("button", { name: "Más" }).click();
  await card.getByRole("button", { name, exact: true }).click();
}

// Los elementos que aparecen de a poco al bajar, con su transparencia actual.
const revealed = (page) => page.evaluate(() => [...document.querySelectorAll("body *")]
  .filter((el) => el.dataset.qaReveal || getComputedStyle(el).animationName === "ui-reveal")
  .map((el) => {
    el.dataset.qaReveal = "1"; // para volver a mirarlo aunque después deje de animarse
    return { what: el.querySelector("h2")?.textContent.trim() || el.id || el.tagName, opacity: Number(getComputedStyle(el).opacity), animated: getComputedStyle(el).animationName === "ui-reveal" };
  }));

// Baja de a poco hasta el final, como una persona.
// Si con la máquina cargada la página crece o vuelve arriba mientras tanto, repite la bajada.
async function scrollToEnd(page) {
  const step = Math.round(page.viewportSize().height / 2);
  for (let attempt = 0; attempt < 3; attempt++) {
    for (let y = 0; y <= await page.evaluate(() => document.documentElement.scrollHeight); y += step) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
      await twoFrames(page);
    }
    await settle(page);
    if (await page.evaluate(() => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2)) return;
  }
}

const dim = (items) => items.filter((item) => item.opacity < 1).map((item) => `"${item.what}" (${item.opacity})`);

// Contraste (WCAG) de cada texto sobre fondo liso, usando los colores calculados por el navegador.
// Cuenta la transparencia y, donde hay un resplandor de fondo, el peor caso (su color más fuerte).
// Los textos sobre gradientes (botones principales y portadas de color) no se miden acá.
async function contrastProblems(page) {
  return page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    const rgba = (color) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = ([r, g, b, a], base) => [r, g, b].map((c, i) => c * a + base[i] * (1 - a));
    const luminance = (rgb) => {
      const [r, g, b] = rgb.map((v) => v / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
    const found = [];
    let measured = 0;
    for (const el of document.body.querySelectorAll("*")) {
      if (el.closest("nextjs-portal, script, style, [aria-hidden='true']")) continue;
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      if (!el.getClientRects().length || el.getBoundingClientRect().width <= 1) continue;
      const chain = [];
      for (let node = el; node; node = node.parentElement) chain.unshift(node);
      if (chain.some((node) => getComputedStyle(node).backgroundImage !== "none")) continue;
      let plain = [255, 255, 255];
      let glow = [255, 255, 255];
      let opacity = 1;
      for (const node of chain) {
        const style = getComputedStyle(node);
        opacity *= Number(style.opacity);
        plain = over(rgba(style.backgroundColor), plain);
        glow = over(rgba(style.backgroundColor), glow);
        if (node.querySelector(":scope > .ui-glow")) glow = over([109, 40, 217, 0.28], glow);
      }
      const [r, g, b, a] = rgba(getComputedStyle(el).color);
      const worst = Math.min(...[plain, glow].map((base) => ratio(over([r, g, b, a * opacity], base), base)));
      measured++;
      if (worst < 4.5) found.push(`"${el.textContent.trim().slice(0, 40)}" ${worst.toFixed(2)}:1`);
    }
    if (measured < 10) found.push(`solo se pudieron medir ${measured} textos`);
    return found;
  });
}

// (La portada ya no usa la aparición con scroll: su bloque para dueños se ve entero desde el principio.)
const REVEAL_ROUTES = ["/negocios", "/site/glowesthetic"];

const VIEWPORTS = [{ width: 390, height: 844 }, { width: 1280, height: 800 }];

// Frena los pedidos que coinciden hasta llamar a la función que devuelve (para ver qué se muestra mientras carga).
async function holdRequests(page, pattern, methods = ["GET"]) {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  await page.route(pattern, async (route) => {
    if (methods.includes(route.request().method())) await gate;
    await route.fallback();
  });
  return release;
}

// Falla si algo en la pantalla se anima o tiene transiciones.
async function assertStill(page, where) {
  const moving = await page.evaluate(() => {
    const found = [];
    for (const el of document.body.querySelectorAll("*")) {
      if (el.closest("nextjs-portal")) continue;
      const style = getComputedStyle(el);
      if (style.animationName !== "none" || style.transitionDuration.split(",").some((d) => parseFloat(d) > 0)) {
        found.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`);
      }
    }
    const running = document.getAnimations().length;
    return found.length || running ? `${found.slice(0, 3).join(", ")} (${found.length} elementos, ${running} animaciones)` : null;
  });
  if (moving) throw new Error(`${where}: hay movimiento con "reducir movimiento" activado: ${moving}`);
}

// El esqueleto de carga ocupa lugar y dice qué está pasando: la pantalla no queda en blanco.
async function expectSkeleton(page, testId, label) {
  const skeleton = page.getByTestId(testId);
  await skeleton.waitFor();
  // Se espera un instante: con la página todavía llegando, los estilos pueden tardar en aplicarse.
  try {
    await page.waitForFunction((id) => {
      const box = document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect();
      return box && box.height >= 150 && box.width >= 200;
    }, testId, { timeout: 2500 });
  } catch {
    const box = await skeleton.boundingBox().catch(() => null);
    throw new Error(`El esqueleto "${label}" casi no ocupa lugar (${JSON.stringify(box)})`);
  }
  if ((await skeleton.locator(".ui-skeleton").count()) < 3) throw new Error(`El esqueleto "${label}" no muestra bloques`);
  if (!(await skeleton.textContent()).includes(label)) throw new Error(`El esqueleto no dice "${label}"`);
}

// Falla inventada para un pedido a la base simulada: el navegador pierde la conexión ({ abort }),
// la base responde lento ({ delay }) o con un error / una respuesta rara ({ status, body }).
// Devuelve un objeto: `state.fault = null` hace que la base vuelva a responder bien (para reintentar).
async function injectFault(page, pathPart, methods, fault) {
  const state = { fault };
  await page.route(new RegExp(`localhost:${MOCK_PORT}/(rest|auth)/v1/${pathPart}(\\?|$)`), async (route) => {
    const current = state.fault;
    if (!current || !methods.includes(route.request().method())) return route.fallback();
    if (current.delay) await new Promise((resolve) => setTimeout(resolve, current.delay));
    if (current.abort) return route.abort("internetdisconnected");
    if (current.status) {
      return route.fulfill({ status: current.status, contentType: "application/json", body: current.body ?? "", headers: { "access-control-allow-origin": "*" } });
    }
    return route.fallback();
  });
  return state;
}

// Falla de la base simulada para los pedidos que hace el servidor de Next (el navegador no los ve).
// `setServerFault()` sin argumentos la apaga; /__reset también.
async function setServerFault(params) {
  const query = new URLSearchParams(params ?? {}).toString();
  await fetch(`http://localhost:${MOCK_PORT}/__fault?${query}`);
}

// Lo que hay de verdad en la base simulada (para comprobar que una falla no guardó nada).
async function dbRows(table, query = "") {
  return (await fetch(`http://localhost:${MOCK_PORT}/rest/v1/${table}${query}`)).json();
}

// Reseñas de prueba: `ratings` es la lista de estrellas de un negocio (id de la base).
async function addReviews(businessId, ratings, extra = {}) {
  const res = await fetch(`http://localhost:${MOCK_PORT}/rest/v1/reviews`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(ratings.map((rating, index) => ({ id: businessId * 100 + index, business_id: businessId, display_name: `Clienta ${index + 1}.`, rating, comment: `Comentario ${index + 1}`, status: "published", reply: null, created_at: new Date(Date.now() - index * 86400000).toISOString(), ...extra }))),
  });
  if (!res.ok) throw new Error(`No se pudieron cargar reseñas (${res.status})`);
}

async function resetMock() {
  await fetch(`http://localhost:${MOCK_PORT}/__reset`);
}

// Cambia una fila de la base simulada (por ejemplo, lo que cargó el dueño en su negocio).
async function patchMock(table, id, body) {
  const res = await fetch(`http://localhost:${MOCK_PORT}/rest/v1/${table}?id=eq.${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`No se pudo cambiar ${table} ${id} en la base simulada (${res.status})`);
}

// Lo que muestra hoy el sitio de Glow: descripción, color, botones de WhatsApp y mapa, dirección.
async function readGlowSite(page) {
  await go(page, "/site/glowesthetic?tab=info");
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  const hrefs = await page.getByRole("link", { name: "Escribinos por WhatsApp" }).evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  return {
    description: (await page.getByTestId("more-info").locator("p.leading-7").first().innerText()).trim(),
    metaDescription: await page.locator('meta[name="description"]').getAttribute("content"),
    accent: await page.getByTestId("business-theme").evaluate((el) => el.style.getPropertyValue("--biz-accent")),
    whatsapp: hrefs.map((href) => readWhatsApp(href).number),
    map: await page.getByRole("link", { name: "Cómo llegar a Glow Esthetic" }).first().getAttribute("href"),
    visit: await page.getByTestId("business-visit").innerText(),
  };
}

// Carga turnos directo en la base simulada (para armar casos puntuales).
async function addAppointments(rows) {
  const res = await fetch(`http://localhost:${MOCK_PORT}/rest/v1/appointments`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(rows.map((row, index) => ({ id: 900 + index, business_id: 1, service_id: 1, staff_id: 1, status: "confirmed", ...row }))),
  });
  if (!res.ok) throw new Error(`No se pudieron cargar los turnos de prueba (${res.status})`);
}

// Número y mensaje de un link de WhatsApp.
function readWhatsApp(href) {
  const url = new URL(href);
  if (url.origin !== "https://wa.me") throw new Error(`No es un link de WhatsApp: ${href}`);
  return { number: url.pathname.slice(1), text: url.searchParams.get("text") ?? "" };
}

function checkPhones() {
  const cases = [
    ["11 5555-0000", "5491155550000"],
    ["+54 9 11 5555 0000", "5491155550000"],
    ["011 15 5555 0000", "5491155550000"],
    ["15 5555-0000", null], // sin código de área no se puede
    ["54 11 5555 0000", "5491155550000"],
    ["0054 9 11 5555 0000", "5491155550000"],
    ["+54 9 011 15 5555-0000", "5491155550000"],
    ["1155550000", "5491155550000"],
    ["0351 15 555 0000", "5493515550000"],
    ["(02966) 15-55-0000", "5492966550000"],
    ["5555-0000", null],
    ["+598 99 123 456", null],
    ["11 5555 0000 / 11 4444 0000", null],
    ["no tengo", null],
    ["", null],
  ];
  const name = "WhatsApp: los teléfonos argentinos se convierten al mismo formato";
  const wrong = cases.filter(([input, expected]) => normalizeArPhone(input) !== expected)
    .map(([input, expected]) => `"${input}" dio ${normalizeArPhone(input)} y se esperaba ${expected}`);
  if (buildWhatsAppLink("11 5555-0000", "Hola Ñandú & co") !== "https://wa.me/5491155550000?text=Hola%20%C3%91and%C3%BA%20%26%20co") wrong.push("El link no codifica bien el mensaje");
  if (buildWhatsAppLink("123", "Hola") !== null) wrong.push("Arma un link con un teléfono inválido");
  results.push({ name, ok: !wrong.length, detail: wrong.join(" | "), url: "lib/whatsapp.ts" });
  console.log(wrong.length ? `  ✘ ${name}\n      → ${wrong.join(" | ")}` : `  ✔ ${name}`);
}

// Números de ejemplo que tiene que usar cada sitio.
const MAX_DESC = 500;
const BUSINESS_WHATSAPP = {
  glowesthetic: "5491100000001",
  "manos-de-seda": "5491100000002",
  "calma-masajes": "5491100000003",
  "piel-suave": "5491100000004",
  "brisa-spa": "5491100000005",
  "barberia-don-ciro": "5491100000006",
  "tijera-viva": "5491100000007",
  "estudio-lima": "5491100000008",
  "centro-raiz": "5491100000009",
};

async function checkBusinessWhatsApp(page, slug, expectedTexts, expectedLinks = 1) {
  const links = page.getByRole("link", { name: "Escribinos por WhatsApp" });
  await links.first().waitFor();
  const hrefs = await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  if (hrefs.length !== expectedLinks) throw new Error(`${slug}: se esperaban ${expectedLinks} botones de WhatsApp y hay ${hrefs.length}`);
  for (const href of hrefs) {
    const { number, text } = readWhatsApp(href);
    if (number !== BUSINESS_WHATSAPP[slug]) throw new Error(`WhatsApp de ${slug}: número incorrecto ${number}`);
    for (const expected of expectedTexts) {
      if (!text.includes(expected)) throw new Error(`El mensaje de WhatsApp no dice "${expected}": ${text}`);
    }
  }
}

// El elemento está pintado con el color propio del negocio.
async function expectAccent(locator, slug, what) {
  const { accent } = businesses.find((b) => b.slug === slug);
  const rgb = `rgb(${[1, 3, 5].map((i) => parseInt(accent.main.slice(i, i + 2), 16)).join(", ")})`;
  const painted = await locator.evaluate((el) => {
    const style = getComputedStyle(el);
    return `${style.backgroundImage} ${style.backgroundColor} ${style.color}`;
  });
  if (!painted.includes(rgb)) throw new Error(`${what} de ${slug} no usa su color ${accent.main}: ${painted}`);
}

// El sitio usa este color de acento (variable CSS del negocio).
async function expectAccentColor(locator, color) {
  const value = await locator.evaluate((el) => el.style.getPropertyValue("--biz-accent"));
  if (value !== color) throw new Error(`El color del sitio es ${value} y se esperaba ${color}`);
}

// Cada link "Cómo llegar" busca en Google Maps la dirección cargada o, sin ella, el nombre y el barrio,
// y abre otra pestaña sin darle acceso a esta.
async function expectDirections(links, expected, where) {
  const found = await links.evaluateAll((els) => els.map((el) => ({ text: el.innerText.trim(), label: el.getAttribute("aria-label"),
    href: el.getAttribute("href"), target: el.target, rel: el.rel })));
  if (found.length !== expected.length) throw new Error(`${where}: hay ${found.length} links y se esperaban ${expected.length}`);
  for (const business of expected) {
    const link = found.find((item) => item.label === `Cómo llegar a ${business.name}`);
    if (!link || link.text !== "Cómo llegar") throw new Error(`${where}: falta "Cómo llegar" de ${business.name}`);
    const wanted = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${business.address || business.name}, ${business.zona ?? business.city}`)}`;
    if (link.href !== wanted) throw new Error(`${where}: el mapa de ${business.name} es ${link.href}`);
    if (link.target !== "_blank" || !/noopener/.test(link.rel) || !/noreferrer/.test(link.rel)) throw new Error(`${where}: el mapa no abre aparte de forma segura`);
  }
}

// Contraste (WCAG) entre un color "#rrggbb" y el texto que va encima.
function contrast(a, b) {
  const luminance = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// "Abierto ahora": función pura, con la hora de Argentina (UTC-3) aunque el dispositivo esté en otra zona.
function checkOpenNow() {
  const name = "Abierto ahora: estado correcto en distintos días y horas (lib/openNow)";
  const hours = [{ start: "09:00", end: "18:00" }, { start: "10:00", end: "19:00" }];
  // Argentina = UTC-3: 12:00 UTC es 09:00 allá
  const at = (utcHour, utcMinute = 0) => new Date(Date.UTC(2026, 11, 2, utcHour, utcMinute));
  const cases = [
    [openStatus(hours, at(11, 59))?.text, "Cerrado, abre hoy a las 9:00"], // 08:59 en Argentina
    [openStatus(hours, at(12, 0))?.text, "Abierto ahora, cierra a las 19:00"], // 09:00
    [openStatus(hours, at(21, 59))?.text, "Abierto ahora, cierra a las 19:00"], // 18:59: todavía atiende la segunda
    [openStatus(hours, at(22, 0))?.text, "Cerrado, abre mañana a las 9:00"], // 19:00
    [openStatus(hours, at(2, 30))?.text, "Cerrado, abre mañana a las 9:00"], // 23:30 en Argentina: ya cerró
    [openStatus([{ start: "09:00", end: "13:00" }, { start: "16:00", end: "20:00" }], at(17, 0))?.text, "Cerrado, abre hoy a las 16:00"], // 14:00
    [openStatus([{ start: "09:00", end: "13:00" }, { start: "16:00", end: "20:00" }], at(20, 0))?.text, "Abierto ahora, cierra a las 20:00"], // 17:00
    [openStatus([{ start: "9:30:00", end: "18:00:00" }], at(13, 0))?.text, "Abierto ahora, cierra a las 18:00"], // horas con segundos
    [openStatus([], at(13, 0)), null],
    [openStatus([{ start: "18:00", end: "09:00" }], at(13, 0)), null],
  ];
  const wrong = cases.filter(([got, expected]) => got !== expected).map(([got, expected]) => `dio "${got}" y se esperaba "${expected}"`);
  results.push({ name, ok: !wrong.length, detail: wrong.join(" | "), url: "lib/openNow.ts" });
  console.log(wrong.length ? `  ✘ ${name}\n      → ${wrong.join(" | ")}` : `  ✔ ${name}`);
}

function checkFormats() {
  const name = "Formato de fechas, horas y precios (lib/format)";
  const year = new Date().getFullYear();
  const cases = [
    [formatPrice(14000), "$14.000"], [formatPrice(900), "$900"], [formatPrice(1234567), "$1.234.567"], [formatPrice(0), "$0"],
    [formatPrice(1500.5), "$1.500,50"], [formatTime("10:00:00"), "10:00"], [formatTime("9:30"), "09:30"],
    [formatDateLong(`${year}-11-30`).replace(/^\S+ /, ""), "30 de noviembre"], [formatDateShort(`${year}-03-05`).replace(/^\S+ /, ""), "5/3"],
    [formatDateLong("2020-11-30"), "Lunes 30 de noviembre de 2020"], [formatDateShort("2020-11-30"), "lun 30/11/20"],
    [formatDateLong("2020-02-31"), "2020-02-31"], [formatDateShort("cualquier cosa"), "cualquier cosa"],
  ];
  const wrong = cases.filter(([got, expected]) => got !== expected).map(([got, expected]) => `dio "${got}" y se esperaba "${expected}"`);
  results.push({ name, ok: !wrong.length, detail: wrong.join(" | "), url: "lib/format.ts" });
  console.log(wrong.length ? `  ✘ ${name}\n      → ${wrong.join(" | ")}` : `  ✔ ${name}`);
}

// Fecha de las reseñas (tarea 287): días y semanas mientras es reciente; desde 30 días, la fecha completa.
function checkFechaDeResena() {
  const name = "Fecha de las reseñas: hoy, ayer, días, semanas y desde 30 días la fecha (lib/fechaDeResena)";
  const now = Date.UTC(2026, 11, 11, 15); // jueves 11/12/2026, 12:00 en Argentina
  const cases = [
    ["2026-12-11T13:00:00Z", "hoy"], ["2026-12-11T02:00:00Z", "ayer"], // 23:00 del día anterior en Argentina
    ["2026-12-08T15:00:00Z", "hace 3 días"], ["2026-12-05T15:00:00Z", "hace 6 días"], ["2026-12-04T15:00:00Z", "hace 1 semana"],
    ["2026-11-26T15:00:00Z", "hace 2 semanas"], ["2026-11-12T15:00:00Z", "hace 4 semanas"], ["2026-11-11T15:00:00Z", "11/11/2026"],
    ["2025-12-01T15:00:00Z", "01/12/2025"], ["2026-12-20T15:00:00Z", "hoy"], ["no es fecha", ""],
  ];
  const wrong = cases.map(([iso, expected]) => [fechaDeResena(iso, now).texto, expected, iso]).filter(([got, expected]) => got !== expected)
    .map(([got, expected, iso]) => `${iso} dio "${got}" y se esperaba "${expected}"`);
  const full = fechaDeResena("2026-11-12T15:00:00Z", now);
  if (full.dia !== "2026-11-12" || full.completa !== "12 de noviembre de 2026") wrong.push(`fecha completa: ${JSON.stringify(full)}`);
  results.push({ name, ok: !wrong.length, detail: wrong.join(" | "), url: "lib/fechaDeResena.ts" });
  console.log(wrong.length ? `  ✘ ${name}\n      → ${wrong.join(" | ")}` : `  ✔ ${name}`);
}

// Modo ejemplo (tarea 292): el panel simula los mismos rechazos que la base, y el historial de la base se lee bien.
function checkReglasDeTurnos() {
  const name = "Reglas de turnos: el Modo ejemplo rechaza lo mismo que la base y el historial se traduce (lib/appointmentRules)";
  const now = Date.UTC(2026, 11, 11, 15);
  const today = "2026-12-11";
  const ago = (minutes) => new Date(now - minutes * 60000).toISOString();
  const base = { status: "confirmed", date: today, completedAt: null, noShowAt: null };
  const cases = [
    [ruleRejection(base, "change", true, today, now), DB_RULE_MESSAGES.reviewedChange, "cambiar con reseña"],
    [ruleRejection(base, "delete", true, today, now), DB_RULE_MESSAGES.reviewedDelete, "borrar con reseña"],
    [ruleRejection({ ...base, completedAt: ago(5) }, "delete", false, today, now), DB_RULE_MESSAGES.closedDelete, "borrar realizado"],
    [ruleRejection({ ...base, date: "2026-12-09" }, "delete", false, today, now), DB_RULE_MESSAGES.pastDelete, "borrar confirmado pasado"],
    [ruleRejection({ ...base, status: "pending", date: "2026-12-09" }, "delete", false, today, now), null, "borrar pendiente pasado"],
    [ruleRejection(base, "delete", false, today, now), null, "borrar turno de hoy"],
    [ruleRejection({ ...base, completedAt: ago(10) }, "change", false, today, now), null, "deshacer a los 10 minutos"],
    [ruleRejection({ ...base, completedAt: ago(31) }, "change", false, today, now), DB_RULE_MESSAGES.doneSealed, "deshacer a los 31 minutos"],
    [ruleRejection({ ...base, noShowAt: ago(31) }, "change", false, today, now), DB_RULE_MESSAGES.noShowSealed, "No asistió a los 31 minutos"],
    [mustArchive({ ...base, date: "2026-12-10" }, today), true, "confirmado de ayer se archiva"],
    [mustArchive({ ...base, status: "cancelled", date: "2026-12-10" }, today), false, "cancelado se puede borrar"],
  ];
  const appointments = [{ id: 7, customer: "Ana", date: today, time: "10:00", status: "confirmed", completedAt: ago(60), noShowAt: null }];
  const row = (field, old_value, new_value, appointment_id = 7) => logEntryFromDb({ appointment_id, changed_at: ago(1), field, old_value, new_value }, appointments);
  const text = (entry) => `${entry.customer}: ${entry.from} → ${entry.to}`;
  cases.push(
    [text(row("status", "pending", "confirmed")), "Ana: Pendiente → Confirmado", "historial: estado"],
    [text(row("completed", "no", "sí")), "Ana: Sin cerrar → Realizado", "historial: realizado"],
    [text(row("no_show", "sí", "no")), "Ana: No asistió → Sin cerrar", "historial: deshacer No asistió"],
    [text(row("archived", "no", "sí")), "Ana: Realizado → Archivado", "historial: archivado"],
    [text(row("deleted", "cancelled", null, 99)), "Turno n.º 99: Cancelado → Eliminado", "historial: turno borrado"],
  );
  const wrong = cases.filter(([got, expected]) => got !== expected).map(([got, expected, what]) => `${what}: dio ${JSON.stringify(got)} y se esperaba ${JSON.stringify(expected)}`);
  results.push({ name, ok: !wrong.length, detail: wrong.join(" | "), url: "lib/appointmentRules.ts" });
  console.log(wrong.length ? `  ✘ ${name}\n      → ${wrong.join(" | ")}` : `  ✔ ${name}`);
}

// Ninguna pantalla muestra fechas técnicas, horas con segundos ni precios de 4+ cifras sin separador.
async function rawFormats(page, where) {
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(() => !document.querySelector('[data-testid$="skeleton"]'));
  const text = await page.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll("option")].map((o) => o.textContent)].join("\n"));
  const found = text.match(/\d{4}-\d{2}-\d{2}|\d{1,2}:\d{2}:\d{2}|\$\s*\d{4,}/g);
  return found ? [`${where}: ${[...new Set(found)].join(", ")}`] : [];
}

function checkAccents() {
  const name = "Colores de cada negocio: propios y con texto legible";
  const wrong = [];
  for (const { slug, accent } of businesses) {
    for (const color of [accent.main, accent.to]) {
      if (contrast(color, "#ffffff") < 4.5) wrong.push(`${slug}: texto blanco sobre ${color} no se lee`);
    }
    if (contrast(accent.soft, "#1f1f1f") < 4.5) wrong.push(`${slug}: texto oscuro sobre ${accent.soft} no se lee`);
    if (contrast(accent.main, accent.soft) < 4.5) wrong.push(`${slug}: ${accent.main} sobre ${accent.soft} no se lee`);
  }
  if (new Set(businesses.map((b) => b.accent.main)).size !== businesses.length) wrong.push("Hay dos negocios con el mismo color");
  results.push({ name, ok: !wrong.length, detail: wrong.join(" | "), url: "data/businesses.ts" });
  console.log(wrong.length ? `  ✘ ${name}\n      → ${wrong.join(" | ")}` : `  ✔ ${name}`);
}

// Todos los colores de texto y fondo, en claro y oscuro (tests/contrast.mjs).
function checkAllContrast() {
  const name = "Contraste: todos los colores de los negocios y los estados del panel, en claro y oscuro";
  const { measured, problems } = checkContrast();
  results.push({ name, ok: !problems.length, detail: problems.slice(0, 6).join(" | "), url: "tests/contrast.mjs" });
  console.log(problems.length ? `  ✘ ${name}\n      → ${problems.slice(0, 6).join(" | ")}` : `  ✔ ${name} (${measured} combinaciones)`);
}

// El registro de errores no copia teléfonos, nombres citados, emails ni códigos.
function checkLog() {
  const name = "Registro de errores sin datos personales (lib/log)";
  const text = describeError({ name: "PostgrestError", code: "23505", details: "Camila Pérez",
    message: 'Key (customer_phone)=(+54 9 11 5555-0000) de "Camila Pérez", camila@correo.com, +54 9 11 5555 0000' });
  const wrong = ["Camila", "camila@", "5555"].filter((secret) => text.includes(secret)).map((secret) => `se ve "${secret}" en: ${text}`);
  if (!text.includes("23505")) wrong.push(`falta el código del error: ${text}`);
  if (cleanRoute("/resena/abc123?x=1") !== "/resena/[código]") wrong.push("la dirección de reseña muestra el código");
  results.push({ name, ok: !wrong.length, detail: wrong.join(" | "), url: "lib/log.ts" });
  console.log(wrong.length ? `  ✘ ${name}\n      → ${wrong.join(" | ")}` : `  ✔ ${name}`);
}

function checkPromo() {
  const name = "Promociones: valen hasta su último día en Argentina (lib/promo)";
  const promo = { text: "Promo", until: "2026-12-10" };
  const wrong = [
    [!!activePromo(promo, new Date("2026-12-11T02:00:00Z")), true, "el último día a las 23:00 de Argentina"],
    [!!activePromo(promo, new Date("2026-12-11T04:00:00Z")), false, "al día siguiente"],
    [!!activePromo({ text: " ", until: "2027-01-01" }), false, "sin texto"],
    [!!activePromo(undefined), false, "sin promo"],
  ].filter(([got, expected]) => got !== expected).map(([, , what]) => what);
  results.push({ name, ok: !wrong.length, detail: wrong.join(" | "), url: "lib/promo.ts" });
  console.log(wrong.length ? `  ✘ ${name}\n      → ${wrong.join(" | ")}` : `  ✔ ${name}`);
}

// Avatares ilustrados (lib/avatares): 12 dibujos propios, asignación estable y sin repetir.
function checkAvatares() {
  const name = "Avatares: 12 dibujos propios, asignación estable y sin repetir";
  try {
    if (AVATARES.length !== 12) throw new Error(`Hay ${AVATARES.length} avatares`);
    for (const avatar of AVATARES) {
      if (!fs.existsSync(`public${avatar.src}`)) throw new Error(`Falta ${avatar.src}`);
      if (fs.statSync(`public${avatar.src}`).size > 6000) throw new Error(`${avatar.src} pesa de más`);
      if (!/^Avatar estilo \S+/.test(avatar.alt)) throw new Error(`Texto alternativo: ${avatar.alt}`);
    }
    if (avatarPara("Lucía M.").id !== avatarPara("  lucía m. ").id) throw new Error("El mismo nombre dio otro avatar");
    const names = ["Lucía M.", "Martín R.", "Carla S.", "Julieta P.", "Nicolás F.", "Florencia D.", "Diego A.", "Agustina V.", "Romina L.", "Sebastián G.", "Ana", "Beto"];
    const ids = avatarParaCada(names).map((avatar) => avatar.id);
    if (new Set(ids).size !== 12) throw new Error(`Se repiten avatares: ${ids.join(", ")}`);
    if (avatarParaCada(names).map((avatar) => avatar.id).join() !== ids.join()) throw new Error("La asignación cambia entre llamadas");
    results.push({ name, ok: true, detail: "", url: "lib/avatares.ts" });
    console.log(`  ✔ ${name}`);
  } catch (error) {
    results.push({ name, ok: false, detail: error.message, url: "lib/avatares.ts" });
    console.log(`  ✘ ${name}\n      → ${error.message}`);
  }
}

// Negocios destacados de la portada: reglas de la rotación diaria.
function checkFeatured() {
  const name = "Destacados: hasta 6, sin los no destacados, y el orden rota cada día";
  try {
    const noon = (day) => new Date(Date.UTC(2026, 2, day, 15)); // mediodía en Argentina
    const first = [1, 2, 3, 4, 5].map((day) => getFeaturedBusinesses(noon(day))[0].slug);
    if (new Set(first).size !== 5) throw new Error(`En 5 días no pasaron los 5 por el primer lugar: ${first.join(", ")}`);
    // 22:30 en Argentina ya es el día siguiente en hora universal: el orden no tiene que cambiar todavía
    const night = getFeaturedBusinesses(new Date(Date.UTC(2026, 2, 2, 1, 30)))[0].slug;
    if (night !== first[0]) throw new Error("De noche el orden se adelanta un día");
    const many = Array.from({ length: 8 }, (_, i) => ({ ...businesses[0], slug: `negocio-${i}`, featured: i !== 7 }));
    const seen = new Set();
    for (let day = 1; day <= 7; day++) {
      const list = getFeaturedBusinesses(noon(day), many);
      if (list.length !== 6) throw new Error(`Devolvió ${list.length} destacados`);
      list.forEach((item) => seen.add(item.slug));
    }
    if (seen.size !== 7 || seen.has("negocio-7")) throw new Error(`Pasaron ${[...seen].join(", ")}`);
    if (getFeaturedBusinesses(noon(1), []).length) throw new Error("Sin negocios debería devolver una lista vacía");
    results.push({ name, ok: true });
    console.log(`  ✔ ${name}`);
  } catch (e) {
    results.push({ name, ok: false, detail: e.message, url: "data/businesses.ts" });
    console.log(`  ✘ ${name}\n      → ${e.message}`);
  }
}

// Espera a que la tarjeta número `index` del carrusel quede centrada, grande y con su puntito marcado.
async function expectCentered(page, index) {
  await page.waitForFunction((i) => {
    const slides = [...document.querySelectorAll('[data-testid="carousel-track"] > li')];
    const card = slides[i].querySelector('[data-testid="business-card"]').getBoundingClientRect();
    const dots = [...document.querySelectorAll('[aria-label="Negocios destacados"] button[aria-label^="Ver "]')];
    const style = getComputedStyle(slides[i].querySelector('[data-testid="business-card"]'));
    return Math.abs(card.left + card.width / 2 - document.documentElement.clientWidth / 2) <= 3 &&
      style.opacity === "1" && ["none", "1"].includes(style.scale) &&
      dots.findIndex((dot) => dot.getAttribute("aria-current") === "true") === i;
  }, index, { timeout: 10000 }).catch(() => { throw new Error(`La tarjeta ${index + 1} del carrusel no quedó centrada y marcada`); });
}

const slideBoxes = (page) => page.locator('[data-testid="carousel-track"] > li [data-testid="business-card"]').evaluateAll((els) => els.map((el) => {
  const box = el.getBoundingClientRect();
  return { left: box.left, right: box.right, top: box.top, width: box.width, height: box.height, opacity: Number(getComputedStyle(el).opacity) };
}));

// Lector de códigos QR para la prueba, escrito aparte del generador: toma la grilla del SVG, saca la máscara,
// recorre los datos, comprueba la corrección de errores y devuelve el texto. Versiones 1 a 10, nivel M.
function readQr(size, path) {
  const n = size - 8;
  const dark = new Set([...path.matchAll(/M(\d+) (\d+)h1/g)].map(([, x, y]) => `${y - 4},${x - 4}`));
  const at = (r, c) => (dark.has(`${r},${c}`) ? 1 : 0);
  const version = (n - 17) / 4;
  const cells = [...[0, 1, 2, 3, 4, 5].map((i) => [i, 8]), [7, 8], [8, 8], [8, 7], ...[5, 4, 3, 2, 1, 0].map((i) => [8, i])];
  const format = cells.reduce((acc, [r, c], i) => acc | (at(r, c) << i), 0) ^ 0x5412;
  if (format >> 13 !== 0) throw new Error("QR: el nivel de corrección no es M");
  const mask = (format >> 10) & 7;
  const masked = (r, c) => [(r + c) % 2, r % 2, c % 3, (r + c) % 3, (Math.floor(r / 2) + Math.floor(c / 3)) % 2,
    ((r * c) % 2) + ((r * c) % 3), (((r * c) % 2) + ((r * c) % 3)) % 2, (((r + c) % 2) + ((r * c) % 3)) % 2][mask] === 0;
  const align = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]][version - 1];
  const reserved = (r, c) => r === 6 || c === 6 || (r < 9 && (c < 9 || c >= n - 8)) || (r >= n - 8 && c < 9)
    || (version >= 7 && ((r < 6 && c >= n - 11) || (c < 6 && r >= n - 11)))
    || align.some((y) => align.some((x) => Math.abs(r - y) <= 2 && Math.abs(c - x) <= 2
      && !((y === 6 && (x === 6 || x === n - 7)) || (x === 6 && y === n - 7))));
  const bits = [];
  let up = true;
  for (let right = n - 1; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (let i = 0; i < n; i++) {
      const r = up ? n - 1 - i : i;
      for (const c of [right, right - 1]) if (!reserved(r, c)) bits.push(at(r, c) ^ (masked(r, c) ? 1 : 0));
    }
  }
  const [total, ec, count] = [[26, 10, 1], [44, 16, 1], [70, 26, 1], [100, 18, 2], [134, 24, 2], [172, 16, 4], [196, 18, 4], [242, 22, 4], [292, 22, 5], [346, 26, 5]][version - 1];
  const words = Array.from({ length: total }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(""), 2));
  const dataTotal = total - ec * count;
  const blocks = Array.from({ length: count }, () => []);
  let next = 0;
  for (let i = 0; i <= Math.floor(dataTotal / count); i++) {
    for (let b = 0; b < count; b++) if (i < Math.floor(dataTotal / count) + (b >= count - (dataTotal % count) ? 1 : 0)) blocks[b].push(words[next++]);
  }
  const data = blocks.flat();
  for (let i = 0; i < ec; i++) for (let b = 0; b < count; b++) blocks[b].push(words[next++]);
  // Si todo está bien, cada bloque da cero en las raíces del código Reed-Solomon.
  const times = (a, b) => { let out = 0; for (; b; b >>= 1, a = (a << 1) ^ (a & 128 ? 0x11d : 0)) if (b & 1) out ^= a; return out; };
  for (const block of blocks) {
    for (let i = 0, root = 1; i < ec; i++, root = times(root, 2)) {
      if (block.reduce((acc, word) => times(acc, root) ^ word, 0) !== 0) throw new Error("QR: la corrección de errores no cierra");
    }
  }
  const stream = data.map((word) => word.toString(2).padStart(8, "0")).join("");
  if (!stream.startsWith("0100")) throw new Error("QR: no está en modo byte");
  const lengthBits = version < 10 ? 8 : 16;
  const length = parseInt(stream.slice(4, 4 + lengthBits), 2);
  const bytes = Array.from({ length }, (_, i) => parseInt(stream.slice(4 + lengthBits + i * 8, 12 + lengthBits + i * 8), 2));
  return new TextDecoder().decode(new Uint8Array(bytes));
}

async function scanQr(svg) {
  const { box, path } = await svg.evaluate((el) => ({ box: el.getAttribute("viewBox"), path: el.querySelector("path").getAttribute("d") }));
  return readQr(Number(box.split(" ")[2]), path);
}

async function scenarioA(browser) {
  console.log("\nEscenario A: con base de datos simulada");
  freshData = true;
  const slugs = [];

  section("Portada");
  await check(browser, "Portada: muestra los 9 negocios (5 en el carrusel y los 9 en la lista)", async (page) => {
    await go(page, "/");
    const links = page.locator('a[href^="/site/"]');
    await links.first().waitFor();
    const hrefs = await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")));
    slugs.push(...hrefs.map((h) => h.replace("/site/", "")));
    if (hrefs.length !== 9) throw new Error(`Se esperaban 9 negocios y hay ${hrefs.length}`);
    const featured = businesses.filter((b) => b.featured).map((b) => b.slug).sort();
    const others = businesses.filter((b) => !b.featured).map((b) => b.slug).sort();
    if (featured.length !== 5 || others.length !== 4) throw new Error("Los datos de ejemplo deberían tener 5 destacados y 4 más");
    // El carrusel muestra solo los 5 destacados
    const inCarousel = await page.locator('[data-testid="carousel-track"] a[href^="/site/"]').evaluateAll((els) => els.map((e) => e.getAttribute("href").replace("/site/", "")));
    if (inCarousel.slice().sort().join() !== featured.join()) throw new Error(`El carrusel muestra: ${inCarousel.join(", ")}`);
    // Los otros 4 aparecen abajo, en "Todos los negocios"
    const below = await page.getByRole("region", { name: "Más negocios" }).locator('a[href^="/site/"]').evaluateAll((els) => els.map((e) => e.getAttribute("href").replace("/site/", "")));
    if (below.slice().sort().join() !== others.join()) throw new Error(`La lista de abajo muestra: ${below.join(", ")}`);
    // Los rubros nuevos aparecen como filtros
    for (const rubro of ["Barbería", "Peluquería"]) {
      if (!(await page.getByRole("button", { name: rubro, exact: true }).count())) throw new Error(`Falta el filtro de rubro ${rubro}`);
    }
  });

  await check(browser, "Portada: el filtro 'Barbería' deja solo 1 negocio y los 9 son visibles al buscar", async (page) => {
    await goHome(page);
    const links = page.locator('a[href^="/site/"]');
    await page.getByRole("button", { name: "Barbería", exact: true }).click();
    await until(() => links.count(), 1, "El filtro Barbería no dejó 1 negocio");
    if (!(await page.locator('a[href="/site/barberia-don-ciro"]').count())) throw new Error("No quedó la barbería");
    await page.getByRole("button", { name: "Todos", exact: true }).click();
    await until(() => links.count(), 9, "El filtro Todos no volvió a mostrar 9");
    for (const zona of ["Flores", "Parque Patricios"]) {
      await page.getByPlaceholder(/Buscar/).fill(zona);
      await until(() => links.count(), 1, `Buscar '${zona}' no dejó 1 negocio`);
    }
  });

  await check(browser, "Portada: filtro por rubro y buscador", async (page) => {
    await goHome(page);
    const links = page.locator('a[href^="/site/"]');
    await page.getByRole("button", { name: "Masajes", exact: true }).click();
    await until(() => links.count(), 2, "El filtro Masajes no dejó 2 negocios");
    await page.getByRole("button", { name: "Todos", exact: true }).click();
    await until(() => links.count(), 9, "El filtro Todos no volvió a mostrar 9");
    await page.getByPlaceholder(/Buscar/).fill("Palermo");
    await until(() => links.count(), 2, "Buscar 'Palermo' no dejó 2 negocios");
  });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Portada en ${viewport.width}px: rubro y orden quedan en la dirección, se mantienen al recargar y al volver`, async (page) => {
      const sorted = (list) => [...list].sort((a, b) => a.name.localeCompare(b.name, "es")).map((item) => item.name);
      const expectQuery = async (expected, when) => {
        await page.waitForFunction((value) => window.location.search === value, expected, { timeout: 5000 })
          .catch(() => { throw new Error(`${when}: la dirección quedó "${new URL(page.url()).search}" y se esperaba "${expected}"`); });
      };
      const expectNames = async (expected, when) => {
        await page.waitForFunction((value) => [...document.querySelectorAll('[data-testid="business-list"] h2')].map((el) => el.innerText.trim()).join("|") === value,
          expected.join("|"), { timeout: 5000 })
          .catch(async () => { throw new Error(`${when}: se ve "${(await page.locator('[data-testid="business-list"] h2').allInnerTexts()).join(", ")}" y se esperaba "${expected.join(", ")}"`); });
        const count = expected.length === 1 ? "1 negocio" : `${expected.length} negocios`;
        if ((await page.locator("#negocios").getByRole("status").innerText()).trim() !== count) throw new Error(`${when}: el contador no dice "${count}"`);
      };
      const sort = page.getByRole("combobox", { name: "Orden" });
      const pressed = (name) => page.getByRole("button", { name, exact: true }).getAttribute("aria-pressed");

      await goHome(page);
      await page.locator('[data-testid="carousel-track"][data-ready]').waitFor();
      const rubro = "Manicura y pedicura";
      // Orden normal: primero los destacados, después el resto
      const inRubro = businesses.filter((item) => item.rubro === rubro).sort((a, b) => Number(b.featured) - Number(a.featured)).map((item) => item.name);
      await page.getByRole("button", { name: rubro, exact: true }).click();
      await expectQuery("?rubro=manicura-y-pedicura", "Al elegir un rubro");
      await expectNames(inRubro, "Al elegir un rubro");
      await page.reload({ waitUntil: "load" });
      await expectNames(inRubro, "Al recargar");
      if ((await pressed(rubro)) !== "true") throw new Error("Al recargar, el rubro no queda marcado");

      // Al entrar a un negocio y volver, el filtro sigue
      await page.locator('[data-testid="business-list"] a[href^="/site/"]').first().click();
      await page.waitForURL("**/site/manos-de-seda");
      await page.goBack();
      await expectQuery("?rubro=manicura-y-pedicura", "Al volver");
      await expectNames(inRubro, "Al volver");

      await page.getByRole("button", { name: "Todos", exact: true }).click();
      await expectQuery("", "Al elegir 'Todos'");
      await sort.selectOption("nombre");
      await expectQuery("?orden=nombre", "Al ordenar por nombre");
      await expectNames(sorted(businesses), "Al ordenar por nombre");
      await assertFits(page);
      await page.reload({ waitUntil: "load" });
      await expectNames(sorted(businesses), "Al recargar con orden");
      if ((await sort.inputValue()) !== "nombre") throw new Error("Al recargar, el orden no queda elegido");
      await sort.selectOption("destacados");
      await expectQuery("", "Al volver a destacados");
      await page.locator('[data-testid="carousel-track"]').waitFor();

      // Un link compartido abre filtrado; el logo vuelve a la portada completa
      await go(page, "/?rubro=masajes");
      await expectNames(["Calma Masajes", "Centro de masajes Raíz"], "Con un link compartido");
      await assertFits(page);
      await page.getByRole("banner").getByRole("link", { name: "Velune Nodo" }).click();
      await expectQuery("", "Al tocar el logo");
      await page.locator('[data-testid="carousel-track"]').waitFor();

      // Una dirección con un rubro que no existe muestra todo
      await go(page, "/?rubro=no-existe");
      await page.locator('[data-testid="carousel-track"][data-ready]').waitFor();
      if ((await pressed("Todos")) !== "true") throw new Error("Con un rubro inexistente no queda marcado 'Todos'");
    }, { viewport });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `Portada en ${viewport.width}px: la búsqueda encuentra servicios, vive en la dirección y hay orden 'Más nuevos'`, async (page) => {
      const norm = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      const names = () => page.locator('[data-testid="business-list"] h2').allInnerTexts();
      const expectNames = async (expected, when) => {
        await page.waitForFunction((value) => [...document.querySelectorAll('[data-testid="business-list"] h2')].map((el) => el.innerText.trim()).join("|") === value,
          expected.join("|"), { timeout: 5000 })
          .catch(async () => { throw new Error(`${when}: se ve "${(await names()).join(", ")}" y se esperaba "${expected.join(", ")}"`); });
      };
      const byService = businesses.filter((b) => b.categories.some((c) => c.services.some((s) => norm(s.name).includes("corte clasico")))).map((b) => b.name);
      if (!byService.length) throw new Error("Los datos de prueba no tienen un servicio 'Corte clásico'");
      await goHome(page);
      await page.locator('[data-testid="carousel-track"][data-ready]').waitFor();
      await page.getByPlaceholder(/Buscar/).fill("corte clásico");
      await expectNames(byService.sort((a, b) => Number(businesses.find((x) => x.name === b).featured) - Number(businesses.find((x) => x.name === a).featured)), "Buscar por servicio");
      await page.waitForFunction(() => window.location.search === "?q=corte+cl%C3%A1sico", undefined, { timeout: 5000 })
        .catch(() => { throw new Error(`La búsqueda no quedó en la dirección: "${new URL(page.url()).search}"`); });
      await page.reload({ waitUntil: "load" });
      await expectNames(await names().then(() => byService.slice().sort((a, b) => Number(businesses.find((x) => x.name === b).featured) - Number(businesses.find((x) => x.name === a).featured))), "Al recargar con búsqueda");
      if ((await page.getByPlaceholder(/Buscar/).inputValue()) !== "corte clásico") throw new Error("Al recargar, el campo de búsqueda queda vacío");
      await assertFits(page);
      // Sin resultados: botón Limpiar
      await page.getByPlaceholder(/Buscar/).fill("zzzz");
      await page.getByText("No encontramos negocios").waitFor();
      await page.getByRole("button", { name: "Limpiar", exact: true }).click();
      await page.locator('[data-testid="carousel-track"]').waitFor();
      if (new URL(page.url()).search) throw new Error("'Limpiar' no limpia la dirección");
      if (await page.getByPlaceholder(/Buscar/).inputValue()) throw new Error("'Limpiar' no vacía el campo");
      // Más nuevos: el último de la lista de datos primero
      await page.getByRole("combobox", { name: "Orden" }).selectOption("nuevos");
      await expectNames(businesses.map((b) => b.name).reverse(), "Orden 'Más nuevos'");
      if (new URL(page.url()).search !== "?orden=nuevos") throw new Error("El orden nuevo no queda en la dirección");
    }, { viewport });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `Portada en ${viewport.width}px: filtro por zona, combinado con rubro, en la dirección y con aviso si no hay nada`, async (page) => {
      const zones = page.getByRole("group", { name: "Zona" });
      const chip = (name) => zones.getByRole("button", { name, exact: true });
      const names = () => page.locator('[data-testid="business-list"] h2').allInnerTexts();
      const expect = async (query, expected, when) => {
        await page.waitForFunction(([search, list]) => window.location.search === search &&
          [...document.querySelectorAll('[data-testid="business-list"] h2')].map((el) => el.innerText.trim()).join("|") === list,
          [query, expected.join("|")], { timeout: 5000 })
          .catch(async () => { throw new Error(`${when}: "${new URL(page.url()).search}" con "${(await names()).join(", ")}"`); });
        const count = expected.length === 1 ? "1 negocio" : `${expected.length} negocios`;
        if ((await page.locator("#negocios").getByRole("status").innerText()).trim() !== count) throw new Error(`${when}: el contador no dice "${count}"`);
      };
      await goHome(page);
      await page.locator('[data-testid="carousel-track"][data-ready]').waitFor();
      const wanted = ["Todas las zonas", ...new Set(businesses.map((b) => b.zona ?? b.city))];
      const shown = (await zones.getByRole("button").allInnerTexts()).map((text) => text.trim());
      if (shown.join("|") !== wanted.join("|")) throw new Error(`Zonas: ${shown.join(", ")}`);
      if (businesses.some((b) => b.zona && b.zona !== b.city)) throw new Error("Hay una zona que no sale de los datos del negocio");

      await chip("Núñez").click();
      await expect("?zona=nunez", ["Brisa Spa"], "Al elegir una zona");
      await page.reload({ waitUntil: "load" });
      await expect("?zona=nunez", ["Brisa Spa"], "Al recargar");
      if ((await chip("Núñez").getAttribute("aria-pressed")) !== "true") throw new Error("La zona no queda marcada");
      // La zona elegida queda a la vista (en el celular la fila se desliza)
      await page.waitForFunction(() => {
        const box = document.querySelector('[data-testid="zone-chips"] [aria-pressed="true"]').getBoundingClientRect();
        return box.left >= 0 && box.right <= document.documentElement.clientWidth;
      }, undefined, { timeout: 5000 }).catch(() => { throw new Error("La zona elegida queda fuera de la pantalla"); });
      await assertFits(page);

      await page.getByRole("button", { name: "Spa", exact: true }).click();
      await expect("?zona=nunez&rubro=spa", ["Brisa Spa"], "Zona y rubro");
      await page.getByRole("button", { name: "Masajes", exact: true }).click();
      await expect("?zona=nunez&rubro=masajes", [], "Combinación sin negocios");
      await page.getByText("No encontramos negocios").waitFor();
      await assertFits(page);
      await page.getByRole("button", { name: "Limpiar", exact: true }).click();
      await page.locator('[data-testid="carousel-track"]').waitFor();
      if (new URL(page.url()).search) throw new Error("'Ver todos' no limpia la dirección");

      await go(page, "/?zona=caballito&rubro=masajes");
      await expect("?zona=caballito&rubro=masajes", ["Calma Masajes"], "Con un link compartido");
      await chip("Todas las zonas").click();
      await expect("?rubro=masajes", ["Calma Masajes", "Centro de masajes Raíz"], "Al quitar la zona");
    }, { viewport });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `Portada en ${viewport.width}px: cada tarjeta tiene 'Cómo llegar' a Google Maps, aparte del link al negocio`, async (page) => {
      await go(page, "/");
      await page.locator('[data-testid="carousel-track"][data-ready]').waitFor();
      const links = page.locator('#negocios a[href^="https://www.google.com/maps"]');
      await expectDirections(links, businesses, "Destacados");
      if (await page.locator("a a").count()) throw new Error("Hay un link dentro de otro");
      await go(page, "/?orden=nombre");
      await page.getByTestId("business-list").waitFor();
      await expectDirections(links, businesses, "Lista");
      await assertFits(page);
      // Con teclado, el contorno de los dos links de la tarjeta se ve entero (la tarjeta recorta lo que sobresale)
      await page.getByRole("combobox", { name: "Orden" }).focus();
      for (const link of [page.locator('#negocios a[href^="/site/"]').first(), links.first()]) {
        await tabTo(page, link);
        const offset = await link.evaluate((el) => parseFloat(getComputedStyle(el).outlineOffset));
        if (offset >= 0) throw new Error(`El contorno del foco queda recortado (separación ${offset}px)`);
      }
      // Tocarlo abre el mapa en otra pestaña y la portada queda donde estaba (sin salir a internet)
      await page.context().route("https://www.google.com/**", (route) => route.fulfill({ contentType: "text/html", body: "<title>Mapa</title>" }));
      const first = links.first();
      const [popup] = await Promise.all([page.waitForEvent("popup"), first.click()]);
      await popup.waitForURL("https://www.google.com/maps/**");
      await popup.close();
      if (new URL(page.url()).pathname !== "/") throw new Error(`La portada cambió a ${page.url()}`);
      // El link al negocio sigue andando
      await page.locator('[data-testid="business-list"] a[href^="/site/"]').first().click();
      await page.waitForURL("**/site/*");
    }, { viewport, session: null });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `Portada en ${viewport.width}px: sin scroll horizontal ni texto cortado, tarjetas parejas`, async (page) => {
      await go(page, "/");
      await assertFits(page);
      // Las tarjetas de una misma fila miden lo mismo
      const boxes = await page.locator('a[href^="/site/"]').evaluateAll((els) =>
        els.map((e) => e.getBoundingClientRect()).map((b) => [Math.round(b.top), Math.round(b.height)]));
      for (const [top, height] of boxes) {
        if (boxes.some(([t, h]) => t === top && Math.abs(h - height) > 1)) throw new Error("Hay tarjetas de distinta altura en la misma fila");
      }
    }, { viewport });
  }

  checkFormats();
  checkFechaDeResena();
  checkReglasDeTurnos();
  checkOpenNow();
  checkAccents();
  checkAllContrast();
  checkFeatured();
  checkPromo();
  checkAvatares();

  for (const viewport of VIEWPORTS) {
    await check(browser, `Promociones en ${viewport.width}px: la vigente se ve en la tarjeta y en el sitio; la vencida no`, async (page) => {
      await goHome(page);
      const card = (slug) => page.getByTestId("business-card").filter({ has: page.locator(`a[href="/site/${slug}"]`) }).filter({ visible: true }).first();
      await card("glowesthetic").getByTestId("promo").waitFor();
      if (await page.locator('[data-testid="promo"]', { hasText: "invierno" }).count()) throw new Error("Se ve la promo vencida en la portada");
      await assertFits(page);
      await go(page, "/site/glowesthetic");
      await page.getByTestId("promo").getByText("20% en tu primera visita").waitFor();
      await assertFits(page);
      await go(page, "/site/manos-de-seda");
      await page.getByRole("heading", { level: 1 }).waitFor();
      if (await page.getByTestId("promo").count()) throw new Error("El sitio muestra la promo vencida");
    }, { viewport, session: null });
  }

  await check(browser, "Portada en 390px: carrusel con la primera tarjeta al centro, la segunda asomando y 'Destacado' en todas", async (page) => {
    await go(page, "/");
    await page.locator('[data-testid="carousel-track"][data-ready]').waitFor();
    await expectCentered(page, 0);
    await settle(page); // termina de achicarse la vecina
    const boxes = await slideBoxes(page);
    if (boxes.length !== 5) throw new Error(`El carrusel tiene ${boxes.length} tarjetas`);
    const [first, second] = boxes;
    if (first.width < 390 * 0.72 || first.width > 390 * 0.84) throw new Error(`La tarjeta del centro mide ${Math.round(first.width)}px`);
    if (!(second.left < 390 - 12 && second.right > 390)) throw new Error(`La segunda no asoma (empieza en ${Math.round(second.left)}px)`);
    if (!(second.width < first.width * 0.95 && second.opacity < 1 && second.opacity >= 0.65)) throw new Error("La vecina no se ve más chica y apagada");
    const names = await page.locator('[data-testid="carousel-track"] h2').allInnerTexts();
    const expected = getFeaturedBusinesses().map((item) => item.name);
    if (names.join() !== expected.join()) throw new Error(`Orden del día incorrecto: ${names.join(", ")}`);
    if ((await page.locator('[data-testid="carousel-track"] a').getByText("Destacado", { exact: true }).count()) !== 5) throw new Error("Falta la etiqueta 'Destacado'");
    if ((await page.getByRole("heading", { name: "Más negocios" }).count()) !== 1) throw new Error("Falta 'Más negocios' con los 4 que no son destacados");
    if (await page.getByRole("heading", { name: "Todos los negocios" }).count()) throw new Error("Con carrusel, el título de la lista no debe decir 'Todos los negocios'");
    if ((await page.locator("#negocios").getByRole("status").innerText()).trim() !== "9 negocios") throw new Error("El contador no suma carrusel + lista (9)");
    // Con un filtro activo se ve el resultado completo, sin separar y sin el título "Más negocios"
    await page.getByRole("button", { name: "Barbería", exact: true }).click();
    await until(() => page.locator('a[href^="/site/"]').count(), 1, "El filtro Barbería no dejó 1 negocio");
    if (await page.getByRole("heading", { name: "Más negocios" }).count()) throw new Error("Con filtro no debe aparecer 'Más negocios'");
    if ((await page.locator("#negocios").getByRole("status").innerText()).trim() !== "1 negocio") throw new Error("El contador no coincide con el filtro");
    await assertFits(page);
  });

  await check(browser, "Portada en 390px: se desliza hasta la quinta, con puntitos, flechas y teclado", async (page) => {
    await go(page, "/");
    const track = page.locator('[data-testid="carousel-track"][data-ready]');
    await track.waitFor();
    const previous = page.getByRole("button", { name: "Negocio anterior" });
    const next = page.getByRole("button", { name: "Negocio siguiente" });
    if (!(await previous.isDisabled())) throw new Error("En la primera, 'anterior' debería estar apagado");
    // Deslizando como con el dedo
    for (let i = 1; i < 5; i++) {
      await track.evaluate((el) => el.scrollBy({ left: el.querySelector("li").offsetWidth + 12, behavior: "smooth" }));
      await expectCentered(page, i);
    }
    if (!(await next.isDisabled())) throw new Error("En la quinta, 'siguiente' debería estar apagado");
    await settle(page);
    const boxes = await slideBoxes(page);
    if (!(boxes[3].right > 0 && boxes[3].left < 0)) throw new Error("En la quinta no asoma la cuarta a la izquierda");
    await previous.click();
    await expectCentered(page, 3);
    await page.getByRole("button", { name: /\(1 de 5\)/ }).click();
    await expectCentered(page, 0);
    await next.click();
    await expectCentered(page, 1);
    // Teclado: desde una tarjeta, las flechas mueven el carrusel y el foco
    await page.locator('[data-testid="carousel-track"] a[href^="/site/"]').nth(1).focus();
    await page.keyboard.press("ArrowRight");
    await expectCentered(page, 2);
    const focused = await page.evaluate(() => [...document.querySelectorAll('[data-testid="carousel-track"] a[href^="/site/"]')].indexOf(document.activeElement));
    if (focused !== 2) throw new Error(`El foco quedó en la tarjeta ${focused + 1}`);
    await page.keyboard.press("ArrowLeft");
    await expectCentered(page, 1);
  });

  await check(browser, "Portada en 390px: al buscar o filtrar se ve una lista, al limpiar vuelve el carrusel; 'Ver todos como lista'", async (page) => {
    await go(page, "/");
    const carousel = page.getByTestId("carousel-track");
    await page.locator('[data-testid="carousel-track"][data-ready]').waitFor();
    const search = page.getByPlaceholder(/Buscar/);
    const expectList = async (count, when) => {
      await page.getByTestId("business-list").waitFor();
      if ((await carousel.count()) !== 0) throw new Error(`${when}: sigue el carrusel`);
      const boxes = await page.locator('[data-testid="business-list"] [data-testid="business-card"]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((b) => ({ left: b.left, height: b.height })));
      if (boxes.length !== count) throw new Error(`${when}: hay ${boxes.length} negocios en la lista`);
      if (new Set(boxes.map((b) => b.left)).size > 1 || boxes.some((b) => b.height > 290)) throw new Error(`${when}: no es una lista vertical compacta (${boxes.map((b) => Math.round(b.height)).join(", ")}px)`);
      await assertFits(page);
    };
    await search.fill("a");
    await expectList(9, "Al buscar");
    await search.fill("");
    await carousel.waitFor();
    await page.getByRole("button", { name: "Spa", exact: true }).click();
    await expectList(1, "Al filtrar");
    await page.getByRole("button", { name: "Todos", exact: true }).click();
    await carousel.waitFor();
    await page.getByRole("button", { name: "Ver todos como lista" }).click();
    await expectList(9, "Como lista");
    await page.getByRole("button", { name: "Ver destacados" }).click();
    await carousel.waitFor();
  });

  await check(browser, 'Portada en 390px con "reducir movimiento": las tarjetas no cambian de tamaño y se salta sin animación', async (page) => {
    await go(page, "/");
    await page.locator('[data-testid="carousel-track"][data-ready]').waitFor();
    const boxes = await slideBoxes(page);
    if (Math.abs(boxes[0].width - boxes[1].width) > 1) throw new Error("La vecina cambia de tamaño");
    await page.getByRole("button", { name: /\(5 de 5\)/ }).click();
    // Sin desplazamiento suave, ya está en su lugar al instante
    const offset = await page.locator('[data-testid="carousel-track"] > li').last().evaluate((li) => {
      const box = li.getBoundingClientRect();
      return Math.abs(box.left + box.width / 2 - document.documentElement.clientWidth / 2);
    });
    if (offset > 3) throw new Error(`Se desplazó con animación (quedó a ${Math.round(offset)}px)`);
    await assertStill(page, "Carrusel");
  }, { reducedMotion: "reduce" });

  await check(browser, "Portada en 1280px: grilla de tarjetas con 'Destacado', sin flechas ni puntitos", async (page) => {
    await go(page, "/");
    await page.locator('[data-testid="carousel-track"][data-ready]').waitFor();
    const boxes = await slideBoxes(page);
    if (new Set(boxes.slice(0, 3).map((b) => Math.round(b.top))).size !== 1 || boxes[3].top <= boxes[0].top) throw new Error("No es una grilla de 3 columnas");
    if (boxes.some((b) => b.opacity !== 1 || Math.abs(b.width - boxes[0].width) > 1 || b.right > 1280)) throw new Error("Hay tarjetas apagadas, distintas o fuera de la pantalla");
    if (await page.getByRole("button", { name: /Negocio (anterior|siguiente)|de 5\)|Ver todos como lista/ }).count()) throw new Error("Se ven controles del carrusel");
    if ((await page.locator('[data-testid="carousel-track"] a').getByText("Destacado", { exact: true }).count()) !== 5) throw new Error("Falta la etiqueta 'Destacado'");
  }, { viewport: VIEWPORTS[1] });

  await check(browser, "Portada: cada negocio con su portada de color, 'Ver y reservar' y rubros con ícono", async (page) => {
    await go(page, "/");
    const covers = await page.getByTestId("business-cover").evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundImage));
    if (covers.length !== 9 || covers.some((c) => !c.includes("linear-gradient")) || new Set(covers).size !== 9) throw new Error("Las portadas no tienen cada una su gradiente");
    if ((await page.locator("main img").count()) > 0) throw new Error("La portada del directorio usa fotos");
    // Como el sitio del negocio: logo redondo y un solo botón principal (relleno con su color, en compu)
    const logos = await page.getByTestId("card-logo").allInnerTexts();
    if (logos.length !== 9 || logos.some((text) => !text.trim())) throw new Error("Falta el logo en alguna tarjeta");
    if ((await page.locator('a[href^="/site/"]').getByText("Ver y reservar").count()) !== 9) throw new Error("Falta 'Ver y reservar' en las tarjetas");
    const chips = page.locator("#negocios button[aria-pressed]");
    if ((await chips.locator("svg").count()) !== (await chips.count())) throw new Error("Hay un rubro sin ícono");
    if ((await page.getByRole("contentinfo").getByRole("link", { name: "Para negocios" }).getAttribute("href")) !== "/negocios") throw new Error("El pie no lleva a /negocios");
    await page.getByRole("link", { name: `Conocer ${NOMBRE_PLATAFORMA}` }).click();
    await page.waitForURL("**/negocios");
  });

  // El error solo aparece en el sitio compilado (acá se prueba en modo desarrollo): se cuida la causa.
  await check(browser, "Portada: se arma en cada visita, para que no reaparezcan filtros viejos en el sitio publicado", async (page) => {
    const source = fs.readFileSync("app/page.tsx", "utf8");
    if (!/^\s*await connection\(\);/m.test(source) || /export const (revalidate|dynamic)\b/.test(source)) {
      throw new Error("app/page.tsx volvió a armar la portada de antemano");
    }
    await go(page, "/");
  });

  await check(browser, "Portada: búsqueda sin resultados avisa y permite volver a ver todo", async (page) => {
    await goHome(page);
    await page.waitForLoadState("networkidle");
    const search = page.getByPlaceholder(/Buscar/);
    await search.fill("zzzz");
    await page.getByText("No encontramos negocios").waitFor();
    await assertFits(page);
    await page.getByRole("button", { name: "Limpiar", exact: true }).click();
    await until(() => page.locator('a[href^="/site/"]').count(), 9, "No volvió a mostrar los 9 negocios");
    await search.fill("depilacion"); // sin tilde también encuentra
    await until(() => page.locator('a[href^="/site/"]').count(), (count) => count >= 1, "Buscar sin tilde no encontró nada");
  });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Portada en ${viewport.width}px: 'Reservá en 3 pasos' en una fila y enlace a preguntas frecuentes, entre la lista y 'Para negocios', sin desbordar`, async (page) => {
      await go(page, "/");
      await page.waitForLoadState("networkidle");
      const section = page.getByTestId("how-it-works");
      await section.getByRole("heading", { level: 2, name: "Reservá en 3 pasos" }).waitFor();
      const steps = (await section.getByTestId("how-steps").locator("h3").allInnerTexts()).map((t) => t.trim());
      if (steps.join("|") !== "1. Elegís negocio|2. Elegís horario|3. Listo") throw new Error(`Pasos: ${steps.join(", ")}`);
      const tops = await section.getByTestId("how-steps").locator("li").evaluateAll((items) => items.map((li) => Math.round(li.getBoundingClientRect().top)));
      if (new Set(tops).size !== 1) throw new Error(`Los 3 pasos no están en una sola fila: ${tops.join(", ")}`);
      if ((await section.locator("details").count()) > 2) throw new Error("Más de 2 preguntas en la portada");
      if ((await section.getByTestId("customer-faq").getAttribute("href")) !== "/ayuda") throw new Error("'Preguntas frecuentes' no lleva a /ayuda");
      if ((await section.getByRole("link", { name: "Cómo funciona →" }).getAttribute("href")) !== "/para-clientes") throw new Error("'Cómo funciona' no lleva a /para-clientes");
      const order = await page.evaluate(() => {
        const a = document.querySelector("#como-funciona"), b = document.querySelector("#para-negocios");
        return !!(a && b && a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      if (!order) throw new Error("'Cómo funciona' no está antes de 'Para negocios'");
      await assertFits(page);
      await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
      await section.getByTestId("customer-faq").click();
      await page.waitForURL("**/ayuda");
    }, { viewport, session: null });

    await check(browser, `Portada en ${viewport.width}px: el bloque para dueños va al final, compacto, legible y sin repetir los pasos`, async (page) => {
      await go(page, "/");
      await page.waitForLoadState("networkidle");
      const section = page.locator("#para-negocios");
      if (!(await page.locator("main > :last-child#para-negocios").count())) throw new Error("No es el último bloque antes del pie");
      await section.getByRole("heading", { level: 2, name: "¿Querés que tu negocio esté acá?" }).waitFor();
      if (await section.locator("ol, [data-testid='business-steps']").count()) throw new Error("Repite los pasos (van en /para-negocios)");
      await section.getByTestId("business-benefits").waitFor();
      const text = (await section.innerText()).replace("24 horas", "");
      if (/\$|\d ?%|\d{2,}|gratis|usuarios|opiniones/i.test(text)) throw new Error("Muestra precios, cifras o testimonios");
      // Arriba queda solo el link discreto
      if ((await page.getByRole("banner").getByRole("link").allInnerTexts()).join("|") !== "Velune Nodo|Soy un negocio") throw new Error("El encabezado tiene otros links");
      if ((await section.getByRole("link", { name: "Quiero sumar mi negocio" }).getAttribute("href")) !== "/para-negocios") throw new Error("'Quiero sumar mi negocio' no lleva a /para-negocios");
      if ((await section.getByRole("link", { name: /^Conocer / }).getAttribute("href")) !== "/negocios") throw new Error("'Conocer' no lleva a /negocios");
      await assertFits(page);
      await page.addStyleTag({ content: "*, *::before, *::after { animation: none !important; transition: none !important; }" });
      const own = await section.innerText();
      const low = (await contrastProblems(page)).filter((p) => own.includes(p.slice(1, p.lastIndexOf('"'))));
      if (low.length) throw new Error(`Poco contraste: ${low.join(", ")}`);
    }, { viewport, session: null });

    await check(browser, `Portada en ${viewport.width}px: de la lista de negocios al pie hay poco (menos de 1,3 pantallas de 844 en el celular) y el pie ocupa 2 filas como máximo`, async (page) => {
      await go(page, "/");
      await page.waitForLoadState("networkidle");
      const m = await page.evaluate(() => {
        const how = document.querySelector("#como-funciona"), footer = document.querySelector("footer");
        const nav = footer?.querySelector("nav");
        const rows = new Set([...(nav?.querySelectorAll("a") ?? [])].map((a) => Math.round(a.getBoundingClientRect().top)));
        return { tail: Math.round(footer.getBoundingClientRect().bottom - how.getBoundingClientRect().top), rows: rows.size };
      });
      if (m.tail > 844 * 1.3) throw new Error(`Debajo de la lista hay ${m.tail}px (máximo ${Math.round(844 * 1.3)})`);
      if (m.rows > 2) throw new Error(`El pie usa ${m.rows} filas de enlaces`);
    }, { viewport, session: null });

    await check(browser, `Portada en ${viewport.width}px: el bloque para dueños se ve entero SIN bajar (opacidad 1, sin animación y contraste ≥ 4,5:1)`, async (page) => {
      await go(page, "/");
      await page.waitForLoadState("networkidle");
      // Sin hacer scroll y con las animaciones activas: tal como sale en una captura de arriba a abajo
      const state = await page.locator("#para-negocios").evaluate((el) => {
        const items = [el, ...el.querySelectorAll("*")].map((node) => {
          let opacity = 1;
          for (let n = node; n && n !== el.parentElement; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity);
          return opacity;
        });
        return { animation: getComputedStyle(el).animationName, min: Math.min(...items) };
      });
      if (state.animation !== "none") throw new Error(`El bloque tiene animación "${state.animation}"`);
      if (state.min < 1) throw new Error(`El bloque se ve apagado (opacidad ${state.min})`);
      const own = await page.locator("#para-negocios").innerText();
      const low = (await contrastProblems(page)).filter((p) => own.includes(p.slice(1, p.lastIndexOf('"'))));
      if (low.length) throw new Error(`Poco contraste: ${low.join(", ")}`);
    }, { viewport, session: null });
  }

  section("Portada: modo Explorar");
  for (const reducedMotion of ["no-preference", "reduce"]) {
    await check(browser, `Explorar en 390px (${reducedMotion}): una tarjeta por pantalla, contador, botones y se cierra con Escape`, async (page) => {
      await go(page, "/");
      await page.waitForLoadState("networkidle");
      const opener = page.getByTestId("explore-open");
      await opener.click();
      const dialog = page.getByRole("dialog", { name: "Explorar negocios" });
      await dialog.waitFor();
      const feed = page.getByTestId("explore-feed");
      const slides = page.getByTestId("explore-slide");
      if ((await slides.count()) !== businesses.length) throw new Error(`Hay ${await slides.count()} tarjetas y se esperaban ${businesses.length}`);
      const viewportHeight = page.viewportSize().height;
      const heights = await slides.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)));
      if (heights.some((h) => h !== viewportHeight)) throw new Error(`Cada tarjeta debe ocupar la pantalla (${viewportHeight}px): ${heights.join(", ")}`);
      const snap = await feed.evaluate((el) => getComputedStyle(el).scrollSnapType);
      if (!/y mandatory/.test(snap)) throw new Error(`No hay scroll-snap vertical: "${snap}"`);
      if (await page.evaluate(() => document.body.style.overflow) !== "hidden") throw new Error("La portada de atrás sigue moviéndose");
      const position = page.getByTestId("explore-position");
      const total = businesses.length;
      await until(() => position.innerText(), `1 de ${total}`, "El contador no empieza en 1");
      // Se desliza de a un negocio
      const second = slides.nth(1);
      await second.evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
      await until(() => position.innerText(), `2 de ${total}`, "El contador no pasó a 2");
      // Botones del negocio que se ve
      const secondName = await second.getAttribute("aria-label");
      const business = businesses.find((b) => b.name === secondName);
      const toolbar = page.getByTestId("explore-toolbar");
      await toolbar.getByRole("button", { name: "Reservar" }).waitFor();
      const book = second.getByRole("link", { name: "Ver su página" });
      if ((await book.getAttribute("href")) !== `/site/${business.slug}`) throw new Error("'Ver su página' no lleva al sitio del negocio");
      await expectDirections(toolbar.getByRole("link", { name: /Cómo llegar/ }), [business], "Explorar");
      // La foto ocupa toda la pantalla, sin marcos, y la barra queda fija abajo
      const size = page.viewportSize();
      const photo = await second.getByTestId("explore-photo").first().boundingBox();
      if (Math.round(photo.width) !== size.width || Math.round(photo.height) !== size.height) throw new Error(`La foto mide ${photo.width}x${photo.height}`);
      const bar = await toolbar.boundingBox();
      if (Math.abs(bar.y + bar.height - size.height) > 1 || bar.height > 90) throw new Error(`Barra mal puesta: ${bar.y}+${bar.height}`);
      if (await second.getByRole("button", { name: "Foto siguiente" }).count()) throw new Error("En el celular no van las flechas");
      const { number } = readWhatsApp(await second.getByRole("link", { name: `WhatsApp de ${business.name}` }).getAttribute("href"));
      if (number !== BUSINESS_WHATSAPP[business.slug]) throw new Error(`WhatsApp: número ${number}`);
      const price = await second.getByTestId("explore-price").innerText();
      if (!/^Desde \$/.test(price)) throw new Error(`Precio destacado: ${price}`);
      const noOverflow = await feed.evaluate((el) => el.scrollWidth <= el.clientWidth);
      if (!noOverflow) throw new Error("Hay scroll horizontal");
      // Contraste del texto de la tarjeta (sobre el color del negocio, medido a mano)
      // Escape cierra, y el foco vuelve al botón "Explorar"
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
      await until(() => opener.evaluate((el) => el === document.activeElement), true, "El foco no volvió al botón Explorar");
      if (await page.evaluate(() => document.body.style.overflow) === "hidden") throw new Error("La portada quedó bloqueada");
      // También se cierra con el botón
      await opener.click();
      await dialog.waitFor();
      await dialog.getByRole("button", { name: "Cerrar" }).click();
      await dialog.waitFor({ state: "detached" });
    }, { viewport: VIEWPORTS[0], session: null, reducedMotion });
  }

  await check(browser, "Explorar en 390px: la imagen queda despejada y no hay botones repetidos en los 9 negocios", async (page) => {
    await go(page, "/explorar");
    await page.waitForLoadState("networkidle");
    const slides = page.getByTestId("explore-slide");
    for (let index = 0; index < businesses.length; index++) {
      await page.getByTestId("explore-feed").evaluate((el, i) => el.scrollTo({ top: i * el.clientHeight, behavior: "instant" }), index);
      await until(() => page.getByTestId("explore-position").innerText(), `${index + 1} de ${businesses.length}`, "No pasó de negocio");
      await slides.nth(index).getByTestId("first-slot").waitFor();
      // Parte de la pantalla tapada por lo que se ve encima de la foto (rectángulos de cada elemento)
      const covered = await slides.nth(index).evaluate((slide) => {
        const info = slide.querySelector('[data-testid="explore-info"] > div');
        const parts = [...info.children].flatMap((el) => (el.matches("figure") ? [el] : [...el.querySelectorAll("a, button, p, h2, span[data-testid=explore-logo]")]).concat());
        const column = slide.closest('[data-testid="explore-column"]');
        parts.push(column.querySelector('[data-testid="explore-toolbar"]'), ...column.firstElementChild.querySelectorAll("a, button, [role=status]"));
        const boxes = parts.map((el) => el.getBoundingClientRect()).filter((box) => box.width > 1 && box.height > 1);
        let hit = 0;
        let total = 0;
        for (let x = 2; x < innerWidth; x += 5) {
          for (let y = 2; y < innerHeight; y += 5) {
            total += 1;
            if (boxes.some((b) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom)) hit += 1;
          }
        }
        return hit / total;
      });
      if (covered > 0.4) throw new Error(`Negocio ${index + 1}: queda tapado el ${Math.round(covered * 100)}%`);
      if ((await slides.nth(index).getByTestId("example-tag").count()) > 1) throw new Error("Hay etiquetas 'Ejemplo' repetidas");
    }
    if ((await page.getByTestId("explore").getByRole("button", { name: "Reservar", exact: true }).count()) !== 1) throw new Error("'Reservar' repetido");
    await assertFits(page);
  }, { viewport: VIEWPORTS[0], session: null });

  // Fotos de prueba: una blanca, una negra y una con mucho detalle. Se mide el fondo detrás de cada texto.
  const squares = Array.from({ length: 400 }, (_, i) => `<rect x="${(i % 20) * 20}" y="${Math.floor(i / 20) * 40}" width="20" height="40" fill="${(i + Math.floor(i / 20)) % 2 ? "#fff" : "#222"}"/>`).join("");
  for (const [label, art] of [["clara", '<rect width="400" height="800" fill="#fff"/>'], ["oscura", '<rect width="400" height="800" fill="#000"/>'], ["con detalle", squares]]) {
    await check(browser, `Explorar: los textos pasan contraste AA sobre una foto ${label}`, async (page) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800" width="400" height="800" preserveAspectRatio="none">${art}</svg>`;
      await page.route(/\/_next\/image|\/gallery|\/demo\//, (route) => route.fulfill({ contentType: "image/svg+xml", body: svg }));
      await go(page, "/explorar/glowesthetic");
      await page.waitForLoadState("networkidle");
      const slide = page.getByTestId("explore-slide").and(page.getByLabel("Glow Esthetic", { exact: true }));
      await slide.getByTestId("first-slot").waitFor();
      const texts = [slide.locator("h2"), slide.locator("h2").locator("xpath=../following-sibling::p"), slide.getByTestId("explore-price"), slide.getByRole("link", { name: "Ver su página" }), page.getByTestId("explore-position"), page.getByRole("button", { name: /^Filtros/ }), page.locator("[data-explore-close]")];
      const boxes = [];
      for (const text of texts) boxes.push(await text.boundingBox());
      await page.addStyleTag({ content: '[data-testid="explore"] * { color: transparent !important; text-shadow: none !important; } [data-testid="explore"] svg { visibility: hidden; }' });
      for (const [index, box] of boxes.entries()) {
        // Se evita el borde redondeado
        const clip = { x: box.x + 8, y: box.y + box.height * 0.3, width: Math.max(2, box.width - 16), height: box.height * 0.4 };
        const shot = (await page.screenshot({ clip })).toString("base64");
        const ratio = await page.evaluate(async (data) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
          const context = canvas.getContext("2d");
          context.drawImage(image, 0, 0);
          const pixels = context.getImageData(0, 0, image.width, image.height).data;
          const light = [];
          const channel = (value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);
          for (let i = 0; i < pixels.length; i += 4) light.push(0.2126 * channel(pixels[i]) + 0.7152 * channel(pixels[i + 1]) + 0.0722 * channel(pixels[i + 2]));
          light.sort((a, b) => a - b);
          return 1.05 / (light[Math.floor(light.length * 0.95)] + 0.05);
        }, shot);
        if (ratio < 4.5) throw new Error(`Texto ${index + 1} con contraste ${ratio.toFixed(2)} sobre foto ${label}`);
      }
    }, { viewport: VIEWPORTS[0], session: null, reducedMotion: "reduce" });
  }

  await check(browser, "Explorar tiene dirección propia: /explorar, /explorar/<negocio>, filtros, Cerrar y 404", async (page) => {
    await go(page, "/explorar?rubro=masajes");
    const slides = page.getByTestId("explore-slide");
    await slides.first().waitFor();
    const expected = businesses.filter((b) => b.rubro === "Masajes");
    if ((await slides.count()) !== expected.length) throw new Error("/explorar no filtra por rubro");
    await page.getByRole("button", { name: "Cerrar" }).click();
    await page.getByTestId("explore").waitFor({ state: "detached" });
    await until(() => new URL(page.url()).pathname + new URL(page.url()).search, "/?rubro=masajes", "Cerrar no volvió a la portada con el filtro");
    const target = businesses[3];
    await go(page, `/explorar/${target.slug}`);
    await page.waitForLoadState("networkidle");
    await until(() => page.getByTestId("explore-feed").evaluate((el) => {
      const slide = [...el.children].find((c) => Math.abs(c.getBoundingClientRect().top) < 2);
      return slide?.getAttribute("aria-label");
    }), target.name, "No empieza en el negocio del link");
    const res = await page.request.get(`${BASE}/explorar/no-existe`);
    if (res.status() !== 404) throw new Error(`/explorar/no-existe respondió ${res.status()}`);
  }, { viewport: VIEWPORTS[0], session: null });

  await check(browser, "Explorar: se reserva sin salir, con horarios libres de verdad (390px)", async (page) => {
    await go(page, "/explorar/glowesthetic");
    await page.waitForLoadState("networkidle");
    const reserve = page.getByTestId("explore-toolbar").getByRole("button", { name: "Reservar" });
    await reserve.click();
    const sheet = page.getByRole("dialog", { name: "Reservar en Glow Esthetic" });
    await sheet.waitFor();
    await sheet.getByLabel("Servicio").selectOption("101");
    await sheet.getByTestId("sheet-day").nth(3).click();
    const times = sheet.getByTestId("sheet-time");
    await times.filter({ hasText: "09:00" }).waitFor();
    // Sofía está ocupada a las 10:00 (turno de 90 minutos en la base): no se ofrece
    if (await times.filter({ hasText: "10:00" }).count()) throw new Error("Ofrece un horario ocupado");
    await times.filter({ hasText: "13:00" }).click();
    const confirm = sheet.getByRole("button", { name: "Confirmar reserva" });
    await confirm.click();
    await sheet.getByRole("alert").getByText("Escribí tu nombre.").waitFor();
    await sheet.getByLabel("Tu nombre").fill("Cliente Explorar");
    await sheet.getByLabel("Tu teléfono").fill("11 2345 6789");
    const box = await confirm.boundingBox();
    if (box.y + box.height > page.viewportSize().height) throw new Error("El botón de confirmar queda fuera de la pantalla");
    await assertFits(page);
    await confirm.click();
    await sheet.getByText("¡Tu turno está listo!").waitFor();
    const rows = await dbRows("appointments");
    if (!rows.some((row) => row.customer === "Cliente Explorar" && row.time === "13:00" && row.date === isoDay(3))) throw new Error("No se guardó el turno");
    await sheet.getByRole("button", { name: "Seguir explorando" }).click();
    await sheet.waitFor({ state: "detached" });
    if (new URL(page.url()).pathname !== "/explorar/glowesthetic") throw new Error("Salió del Explorar");
    // El horario recién tomado ya no aparece
    await reserve.click();
    await sheet.getByLabel("Servicio").selectOption("101");
    await sheet.getByTestId("sheet-day").nth(3).click();
    await times.filter({ hasText: "09:00" }).waitFor();
    if (await times.filter({ hasText: "13:00" }).count()) throw new Error("Sigue ofreciendo el horario reservado");
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "detached" });
    if (!(await page.getByTestId("explore").count())) throw new Error("Escape cerró todo el Explorar");
    await go(page, "/mis-turnos");
    await page.getByTestId("my-booking").waitFor();
  }, { viewport: VIEWPORTS[0], session: null, data: [{ customer: "Ocupa Sofía", service_id: 1, staff_id: 1, date: isoDay(3), time: "10:00" }] });

  await check(browser, "Explorar: muestra el primer horario libre (sin los ocupados) y al tocarlo abre la reserva", async (page) => {
    // Reloj a la madrugada de Argentina: hoy todos los horarios están por venir.
    await page.clock.setFixedTime(new Date(`${isoDay(0)}T08:00:00Z`));
    await go(page, "/explorar/glowesthetic");
    const badge = page.getByTestId("explore-slide").filter({ has: page.getByRole("heading", { name: "Glow Esthetic" }) }).getByTestId("first-slot");
    // El servicio más corto es de 45 minutos y lo hace Camila (desde las 10:00): ocupada hasta las 11:00
    await until(() => badge.innerText(), "Libre hoy 11:00", "El primer horario libre no es el correcto");
    await badge.click();
    const sheet = page.getByRole("dialog", { name: "Reservar en Glow Esthetic" });
    await sheet.getByTestId("sheet-summary").getByText("Hoy 11:00 con Camila").waitFor();
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "detached" });
    const card = page.getByTestId("explore-slide").filter({ has: page.getByRole("heading", { name: "Glow Esthetic" }) });
    await card.getByTestId("explore-slot").waitFor();
    if (await card.getByRole("button", { name: /Reservar/ }).count()) throw new Error("La píldora del horario repite 'Reservar'");
    // Sin lugar en 14 días: no se muestra ni el horario ni su botón
    await fetch(`http://localhost:${MOCK_PORT}/__fault?match=taken_slots&body=${encodeURIComponent('[{"slot_time":"00:00","duration":1440}]')}`);
    await go(page, "/explorar/glowesthetic");
    await page.waitForLoadState("networkidle");
    await until(() => card.locator('[data-testid="explore-slot"], span.min-h-10').count(), 0, "Sin lugar igual muestra algo");
  }, { viewport: VIEWPORTS[0], session: null, data: [{ customer: "Ocupa Camila", service_id: 103, staff_id: 2, date: isoDay(0), time: "09:00" }] });

  await check(browser, "Explorar: guardar con el botón y con doble toque, y Guardados lo recuerda", async (page) => {
    await go(page, "/explorar/manos-de-seda");
    await page.waitForLoadState("networkidle");
    const heart = page.getByTestId("explore-save");
    await heart.click();
    await until(() => heart.getAttribute("aria-pressed"), "true", "El botón no guardó");
    const slide = page.getByTestId("explore-slide").filter({ has: page.getByRole("heading", { name: "Manos de Seda" }) });
    await slide.dblclick({ position: { x: 180, y: 250 } });
    await until(() => heart.getAttribute("aria-pressed"), "false", "El doble toque no quitó");
    await slide.dblclick({ position: { x: 180, y: 250 } });
    await until(() => heart.getAttribute("aria-pressed"), "true", "El doble toque no guardó");
    await assertFits(page);
    await page.getByTestId("explore-filters").getByRole("button", { name: /^Filtros/ }).click();
    await page.getByTestId("explore-filter-sheet").getByRole("link", { name: "Guardados" }).click();
    const saved = page.getByTestId("saved-business");
    await saved.getByRole("heading", { name: "Manos de Seda" }).waitFor();
    await page.getByText("Acá vas a ver lo nuevo de los negocios que guardaste").waitFor();
    await page.reload();
    await saved.getByRole("heading", { name: "Manos de Seda" }).waitFor();
    await assertFits(page);
    await saved.getByRole("button", { name: "Reservar" }).click();
    const sheet = page.getByRole("dialog", { name: "Reservar en Manos de Seda" });
    await sheet.waitFor();
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "detached" });
    await saved.getByRole("button", { name: "Quitar de guardados: Manos de Seda" }).click();
    await page.getByText("Todavía no guardaste ningún negocio").waitFor();
    await go(page, "/");
    await page.getByRole("link", { name: "Guardados" }).waitFor();
    await assertFits(page);
  }, { viewport: VIEWPORTS[0], session: null });

  await check(browser, "Explorar: compartir usa el menú del celular, o WhatsApp y copiar el link, y el link abre ahí", async (page) => {
    await go(page, "/explorar/manos-de-seda");
    await page.waitForLoadState("networkidle");
    const url = `${BASE}/explorar/manos-de-seda`;
    const share = page.getByTestId("explore-share");
    await page.evaluate(() => {
      navigator.share = async (data) => { window.shared = data; };
    });
    await share.click();
    await until(() => page.evaluate(() => window.shared?.url), url, "No usó el menú de compartir");
    const message = "Mirá este lugar: Manos de Seda, ";
    await until(() => page.evaluate(() => window.shared?.text.startsWith("Mirá este lugar: Manos de Seda, ")), true, "El mensaje para compartir no es el esperado");
    await page.evaluate(() => {
      navigator.share = undefined;
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text) => { window.copied = text; } }, configurable: true });
    });
    await share.click();
    const menu = page.getByTestId("explore-share-menu");
    const whatsapp = decodeURIComponent(await menu.getByRole("link", { name: "Compartir por WhatsApp" }).getAttribute("href"));
    if (!whatsapp.startsWith(`https://wa.me/?text=${message}`) || !whatsapp.endsWith(` ${url}`)) throw new Error(`Link de WhatsApp: ${whatsapp}`);
    await assertFits(page);
    await menu.getByRole("button", { name: "Copiar enlace" }).press("Escape");
    await menu.waitFor({ state: "detached" });
    await share.click();
    await menu.getByRole("button", { name: "Copiar enlace" }).click();
    await page.getByTestId("explore-share-notice").getByText("Link copiado").waitFor();
    await until(() => page.evaluate(() => window.copied), url, "No copió el link");
    await assertFits(page);
    const image = await page.locator('meta[property="og:image"]').getAttribute("content");
    const response = await page.request.get(BASE + new URL(image, BASE).pathname);
    if (!response.ok() || !response.headers()["content-type"].startsWith("image/")) throw new Error(`La imagen de vista previa no carga: ${image}`);
    if ((await page.locator('meta[property="og:title"]').getAttribute("content")) !== "Manos de Seda") throw new Error("La vista previa no tiene el nombre");
    await go(page, "/explorar/manos-de-seda");
    await until(() => page.getByTestId("explore-position").innerText().then((text) => text !== ""), true, "No abrió el link");
    await page.getByTestId("explore-share").and(page.getByRole("button", { name: "Compartir Manos de Seda" })).waitFor();
  }, { viewport: VIEWPORTS[0], session: null });

  await check(browser, "Explorar: vibra suave (y se puede apagar), trae el tema siguiente y no falla donde no vibra", async (page) => {
    await page.addInitScript(() => {
      window.buzz = [];
      Object.defineProperty(navigator, "vibrate", { value: (ms) => { window.buzz.push(ms); return true; }, configurable: true });
    });
    await go(page, "/explorar");
    await page.waitForLoadState("networkidle");
    const buzz = () => page.evaluate(() => window.buzz.length);
    const toggle = page.getByTestId("explore-vibration");
    const filtersButton = page.getByTestId("explore-filters").getByRole("button", { name: /^Filtros/ });
    const sheet = page.getByTestId("explore-filter-sheet");
    if ((await buzz()) !== 0) throw new Error("Vibró sin que nadie tocara");
    await page.getByTestId("explore-save").click();
    await until(buzz, 1, "Guardar no vibró");
    if ((await page.evaluate(() => window.buzz[0])) > 15) throw new Error("La vibración es muy larga");
    await page.getByTestId("explore-feed").evaluate((el) => el.scrollTo(0, el.clientHeight));
    await until(buzz, 2, "Pasar de negocio no vibró");
    await page.getByTestId("music-toggle").click();
    // Con el sonido puesto ya se está trayendo el tema del que sigue
    await page.getByTestId("explore-audio-next").waitFor({ state: "attached" });
    await filtersButton.click();
    await toggle.click();
    await until(() => toggle.getAttribute("aria-pressed"), "false", "No se apagó");
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "detached" });
    await page.getByTestId("explore-save").click();
    await page.waitForTimeout(200);
    if ((await buzz()) !== 2) throw new Error("Vibró estando apagada");
    await assertFits(page);
    await page.addInitScript(() => Object.defineProperty(navigator, "vibrate", { value: undefined, configurable: true }));
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.getByTestId("explore-save").click();
    await filtersButton.click();
    await sheet.waitFor();
    if (await toggle.count()) throw new Error("Muestra 'Vibración' donde no se puede vibrar");
  }, { viewport: VIEWPORTS[0], session: null });

  await check(browser, "Explorar: el color del negocio tiñe la pantalla y el texto se lee", async (page) => {
    await go(page, "/explorar");
    await page.waitForLoadState("networkidle");
    const column = page.getByTestId("explore-column");
    const accent = () => column.evaluate((el) => el.style.getPropertyValue("--explore-accent"));
    const slides = page.getByTestId("explore-slide");
    const colorOf = async (index) => {
      const name = await slides.nth(index).getAttribute("aria-label");
      return businesses.find((b) => b.name === name).accent.main;
    };
    if ((await accent()) !== (await colorOf(0))) throw new Error(`No usa el color del primero: ${await accent()}`);
    const bar = () => page.getByTestId("explore-toolbar").evaluate((el) => getComputedStyle(el).backgroundColor);
    const before = await bar();
    await page.getByTestId("explore-feed").evaluate((el) => el.scrollTo(0, el.clientHeight));
    const second = await colorOf(1);
    await until(accent, second, "No cambió de color al pasar");
    await until(async () => (await bar()) !== before, true, "La barra no cambió de color");
    const shade = await slides.nth(1).getByTestId("explore-info").evaluate((el) => getComputedStyle(el).backgroundImage);
    if (!shade.includes("gradient")) throw new Error("No hay degradé bajo el texto");
    await assertFits(page);
  }, { viewport: VIEWPORTS[0], session: null });

  await check(browser, "Explorar y portada: 'Cerca tuyo' ordena por distancia cuando se acepta la ubicación", async (page) => {
    await goHome(page);
    await page.getByLabel("Orden").selectOption("cerca");
    const cards = page.getByTestId("business-list").getByTestId("business-card");
    await until(() => cards.first().locator("h2").innerText(), "Brisa Spa", "El más cercano no quedó primero");
    await cards.first().getByTestId("distance").getByText(/^a \d+ m$/).waitFor();
    await page.getByTestId("location-note").getByText("no se guarda en ningún servidor").waitFor();
    await assertFits(page);
    await page.getByTestId("explore-open").click();
    const first = page.getByTestId("explore-slide").first();
    await until(() => first.getAttribute("aria-label"), "Brisa Spa", "Explorar no ordenó por distancia");
    await first.getByTestId("distance").waitFor();
    const toggleNear = async () => {
      await page.getByTestId("explore-filters").getByRole("button", { name: /^Filtros/ }).click();
      const sheet = page.getByTestId("explore-filter-sheet");
      await sheet.getByRole("button", { name: "Cerca tuyo" }).click();
      await sheet.getByRole("button", { name: "Aplicar" }).click();
    };
    await toggleNear();
    await until(() => page.getByTestId("distance").count(), 0, "No se apagó 'Cerca tuyo'");
    await toggleNear();
    await until(() => first.getAttribute("aria-label"), "Brisa Spa", "No volvió a ordenar");
    await assertFits(page);
  }, { viewport: VIEWPORTS[0], session: null, geolocation: { latitude: -34.544, longitude: -58.463 }, permissions: ["geolocation"] });

  await check(browser, "Portada: sin permiso de ubicación 'Cerca tuyo' avisa y deja el orden de antes", async (page) => {
    await go(page, "/?orden=nombre");
    await page.waitForLoadState("networkidle");
    const select = page.getByLabel("Orden");
    await until(() => select.inputValue(), "nombre", "No tomó el orden");
    const before = await page.getByTestId("business-card").first().locator("h2").innerText();
    await select.selectOption("cerca");
    await page.getByTestId("location-note").getByText("No pudimos usar tu ubicación").waitFor();
    if ((await select.inputValue()) !== "nombre") throw new Error("No volvió al orden anterior");
    if ((await page.getByTestId("business-card").first().locator("h2").innerText()) !== before) throw new Error("Cambió la lista");
    await assertFits(page);
  }, { viewport: VIEWPORTS[0], session: null, permissions: [] });

  await check(browser, "Explorar: atajos y buscador filtran, se combinan y se limpian con un toque (390px)", async (page) => {
    await addReviews(2, [5, 5, 5]);
    await addReviews(3, [4, 4, 4]);
    await addReviews(1, [3, 3, 3]);
    await go(page, "/explorar");
    await page.waitForLoadState("networkidle");
    const filters = page.getByTestId("explore-filters");
    const sheet = page.getByTestId("explore-filter-sheet");
    const names = () => page.getByTestId("explore-slide").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")).join("|"));
    const of = (list) => list.map((b) => b.name).join("|");
    const chip = (name) => filters.getByRole("button", { name, exact: true });
    const open = filters.getByRole("button", { name: /^Filtros/ });
    // Abre la hoja, toca esos filtros y aplica
    const apply = async (...options) => {
      await open.click();
      for (const name of options) await sheet.getByRole("button", { name, exact: true }).click();
      await sheet.getByRole("button", { name: "Aplicar" }).click();
      await sheet.waitFor({ state: "detached" });
    };
    const pressed = async (name) => {
      await open.click();
      const value = (await sheet.getByRole("button", { name, exact: true }).getAttribute("aria-pressed")) === "true";
      await page.keyboard.press("Escape");
      await sheet.waitFor({ state: "detached" });
      return value;
    };
    const box = await open.boundingBox();
    if (box.height < 44) throw new Error("El botón de filtros es chico para el dedo");
    if ((await filters.getByRole("button").count()) !== 2) throw new Error("Arriba debe haber solo la lupa y 'Filtros'");

    // Sin "Aplicar" no cambia nada, y Escape cierra solo la hoja
    await open.click();
    await sheet.getByRole("button", { name: "Masajes", exact: true }).click();
    await assertFits(page);
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "detached" });
    if ((await page.getByTestId("explore-slide").count()) !== businesses.length) throw new Error("Filtró sin 'Aplicar'");

    // Rubro, y arriba de todo otra vez
    await page.getByTestId("explore-feed").evaluate((el) => el.scrollTo(0, el.clientHeight));
    await apply("Masajes");
    const massage = businesses.filter((b) => b.rubro === "Masajes");
    await until(async () => (await names()).split("|").sort().join("|"), of(massage).split("|").sort().join("|"), "El rubro no filtró");
    await until(() => page.getByTestId("explore-position").innerText(), `1 de ${massage.length}`, "No volvió al primero");
    if (!(await pressed("Masajes")) || !page.url().includes("rubro=masajes")) throw new Error("El rubro no se ve activo o no quedó en la dirección");
    await filters.getByRole("button", { name: "Filtros · 1" }).waitFor();

    // Mejor puntuados se combina con el rubro
    await apply("Mejor puntuados");
    await until(names, businesses[2].name, "No se combinó con 'Mejor puntuados'");
    await filters.getByRole("button", { name: "Filtros · 2" }).waitFor();
    await apply("Masajes");
    await until(names, of([businesses[1], businesses[2]]), "'Mejor puntuados' no ordenó por promedio");
    await chip("Limpiar filtros").click();
    await until(() => page.getByTestId("explore-slide").count(), businesses.length, "'Limpiar' no limpió");
    if ((await pressed("Mejor puntuados")) || page.url().includes("rubro=")) throw new Error("Quedó un filtro puesto");

    // Buscador por nombre o servicio; Escape cierra solo el buscador
    await chip("Buscar").click();
    const input = page.getByRole("searchbox", { name: "Buscar por nombre o servicio" });
    await input.fill("manos de seda");
    await until(names, "Manos de Seda", "No buscó por nombre");
    await input.fill("zzzz");
    await page.getByTestId("explore-empty").waitFor();
    await assertFits(page);
    await input.press("Escape");
    await until(() => page.getByTestId("explore-slide").count(), businesses.length, "Escape no limpió la búsqueda");
    const service = businesses[0].categories[0].services[0].name;
    await chip("Buscar").click();
    await input.fill(service);
    await until(async () => (await names()).includes(businesses[0].name), true, "No buscó por servicio");
    await page.getByRole("button", { name: "Listo" }).click();
    await chip("Limpiar filtros").click();

    // Libre hoy: sin lugar en ninguno queda vacío, y desde ahí se limpia
    await fetch(`http://localhost:${MOCK_PORT}/__fault?match=taken_slots&body=${encodeURIComponent('[{"slot_time":"00:00","duration":1440}]')}`);
    await apply("Libre hoy");
    await page.getByTestId("explore-empty").waitFor();
    if (!(await pressed("Libre hoy"))) throw new Error("'Libre hoy' no se ve activo");
    await fetch(`http://localhost:${MOCK_PORT}/__reset`);
    await page.getByTestId("explore-empty").getByRole("button", { name: "Limpiar", exact: true }).click();
    await until(() => page.getByTestId("explore-slide").count(), businesses.length, "No volvieron todos");
    await assertFits(page);
  }, { viewport: VIEWPORTS[0], session: null });

  for (const saveData of [false, true]) {
    await check(browser, `Explorar: carga solo lo que sigue${saveData ? " (con ahorro de datos, nada)" : ""} y mantener apretado pausa`, async (page) => {
      if (saveData) await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true }));
      await go(page, "/explorar");
      await page.waitForLoadState("networkidle");
      const slides = page.getByTestId("explore-slide");
      const photos = (index) => slides.nth(index).getByTestId("explore-photo").locator("img").count();
      await until(() => photos(0), saveData ? 1 : 2, "Fotos del primero");
      await until(() => photos(1), saveData ? 0 : 1, "Del que sigue va solo la primera");
      if (await photos(2)) throw new Error("Cargó fotos de un negocio lejano");
      const goTo = (index) => page.getByTestId("explore-feed").evaluate((el, i) => el.scrollTo({ top: i * el.clientHeight, behavior: "instant" }), index);
      await goTo(2);
      await until(() => photos(0), 0, "No liberó lo que quedó lejos");
      await goTo(0);

      // Mantener apretado: se esconde el texto, y soltar no cuenta como toque
      const slide = slides.first();
      const info = slide.getByTestId("explore-info");
      // Sobre la foto, lejos de los botones
      await page.mouse.move(195, 220);
      await page.mouse.down();
      await until(() => info.evaluate((el) => getComputedStyle(el).opacity), "0", "No pausó");
      await page.mouse.up();
      await until(() => info.evaluate((el) => getComputedStyle(el).opacity), "1", "No volvió al soltar");
      await page.mouse.click(195, 220);
      if ((await page.getByTestId("explore-save").getAttribute("aria-pressed")) !== "false") throw new Error("Soltar la pausa contó como toque");
      await assertFits(page);
    }, { viewport: VIEWPORTS[0], session: null, reducedMotion: saveData ? "reduce" : "no-preference" });
  }

  await check(browser, "Explorar respeta los filtros de la portada y la lista queda como estaba", async (page) => {
    await go(page, "/?rubro=masajes");
    await page.waitForLoadState("networkidle");
    const expected = businesses.filter((b) => b.rubro === "Masajes");
    await page.getByTestId("explore-open").click();
    const slides = page.getByTestId("explore-slide");
    await slides.first().waitFor();
    const names = await slides.evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));
    if (names.join("|") !== expected.map((b) => b.name).join("|")) throw new Error(`Explorar muestra "${names.join(", ")}"`);
    if ((await page.getByTestId("explore-position").innerText()) !== `1 de ${expected.length}`) throw new Error("El contador no cuenta solo los filtrados");
    // Tab no se escapa de la ventana
    for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
    if (!(await page.evaluate(() => !!document.activeElement?.closest("[data-testid=explore]")))) throw new Error("El foco se escapó de Explorar");
    await page.keyboard.press("Escape");
    await page.getByTestId("explore").waitFor({ state: "detached" });
    if (!page.url().includes("rubro=masajes")) throw new Error("Se perdió el filtro al cerrar");
    // Sin resultados no hay botón
    await go(page, "/");
    await page.getByRole("searchbox", { name: "Buscar negocios" }).fill("zzzz");
    await page.getByText("No encontramos negocios").waitFor();
    if (await page.getByTestId("explore-open").count()) throw new Error("Hay botón Explorar sin negocios");
  }, { viewport: VIEWPORTS[0], session: null });

  await check(browser, "Explorar: las fotos de un negocio se deslizan con flechas y teclado, y se cargan de a una", async (page) => {
    await go(page, "/");
    await page.waitForLoadState("networkidle");
    await page.getByTestId("explore-open").click();
    const slide = page.getByTestId("explore-slide").first();
    await slide.waitFor();
    const name = await slide.getAttribute("aria-label");
    const total = businesses.find((b) => b.name === name).gallery.length;
    const position = slide.getByTestId("explore-photo-position");
    await until(() => slide.locator("img").count(), 2, "Debe cargar solo la foto actual y la siguiente");
    await slide.getByTestId("explore-photos").evaluate((el) => el.scrollTo({ left: el.clientWidth, behavior: "instant" }));
    await until(() => position.textContent(), `Foto 2 de ${total}`, "Al deslizar no pasó de foto");
    await until(() => slide.locator("img").count(), 3, "No precargó la siguiente");
    await page.keyboard.press("ArrowRight");
    await until(() => position.textContent(), `Foto 3 de ${total}`, "El teclado no pasó de foto");
    await page.keyboard.press("ArrowLeft");
    await until(() => position.textContent(), `Foto 2 de ${total}`, "El teclado no volvió");
    const snap = await slide.getByTestId("explore-photos").evaluate((el) => getComputedStyle(el).scrollSnapType);
    if (!/x mandatory/.test(snap)) throw new Error(`Sin scroll-snap horizontal: ${snap}`);
    await assertFits(page);
  }, { viewport: VIEWPORTS[0], session: null });

  // El aviso de sonido: al centro, chico (~160 px) y sin tapar ningún botón.
  const assertSoundPromptCentered = async (page, prompt) => {
    const box = await prompt.boundingBox();
    const view = page.viewportSize();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    if (box.width > 180 || box.height > 180) throw new Error(`El aviso de sonido es grande: ${box.width}x${box.height}`);
    if (Math.abs(cx - view.width / 2) > 8 || Math.abs(cy - view.height / 2) > view.height * 0.1) throw new Error(`El aviso de sonido no está al centro: ${cx},${cy}`);
    const covered = await page.getByTestId("explore").evaluate((root, b) => {
      const hit = [];
      for (const el of root.querySelectorAll("button, a")) {
        if (el.dataset.testid === "sound-prompt" || el.closest("[data-testid=sound-prompt]")) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(el).visibility === "hidden") continue;
        if (r.right > b.x && r.left < b.x + b.width && r.bottom > b.y && r.top < b.y + b.height) hit.push(el.getAttribute("aria-label") || el.textContent.trim());
      }
      return hit;
    }, box);
    // Las flechas de foto en compu quedan a los costados de la columna; cualquier otro botón tapado es un error.
    const real = covered.filter((name) => name && !/^Foto (anterior|siguiente)$/.test(name));
    if (real.length) throw new Error(`El aviso de sonido tapa: ${real.join(", ")}`);
  };

  await check(browser, "Explorar: aviso de sonido al centro al entrar, suena el tema de cada negocio (sin selector) y se silencia", async (page) => {
    await go(page, "/?orden=nombre");
    await page.waitForLoadState("networkidle");
    await page.getByTestId("explore-open").click();
    const slides = page.getByTestId("explore-slide");
    await slides.first().waitFor();
    const audio = page.getByTestId("explore-audio");
    const state = () => audio.evaluate((el) => `${el.getAttribute("src") ?? ""} ${el.paused ? "pausa" : "suena"}`);
    if ((await state()) !== " pausa") throw new Error(`Empieza con audio: ${await state()}`);
    const prompt = page.getByTestId("sound-prompt");
    await prompt.waitFor();
    await assertSoundPromptCentered(page, prompt);
    if (!/activar el sonido/i.test(await prompt.innerText())) throw new Error("El aviso no dice 'Tocá para activar el sonido'");
    await assertFits(page);
    const label = async (index) => {
      const name = await slides.nth(index).getAttribute("aria-label");
      return businesses.find((b) => b.name === name).music ?? "lofi-suave";
    };
    // Tocar la foto no prende nada; el globito sí
    await page.mouse.click(195, 300);
    if ((await state()) !== " pausa") throw new Error("Tocar la foto prendió el sonido");
    await prompt.click();
    await prompt.waitFor({ state: "detached" });
    await until(state, `/audio/${await label(0)}.mp3 suena`, "No sonó el tema del negocio");
    if (await page.getByRole("button", { name: "Elegir tema" }).count()) throw new Error("Sigue el selector de temas");
    await slides.nth(1).evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    await until(state, `/audio/${await label(1)}.mp3 suena`, "No cambió con el negocio");
    if (await prompt.count()) throw new Error("El aviso volvió a aparecer");
    const toggle = page.getByTestId("music-toggle");
    const box = await toggle.boundingBox();
    if (box.width < 44 || box.height < 44) throw new Error("El botón de sonido es chico");
    await toggle.click();
    await until(state, (value) => value.endsWith("pausa"), "No se silenció");
    if ((await toggle.getAttribute("aria-label")) !== "Activar sonido") throw new Error("El botón no ofrece activar");
    await toggle.click();
    await until(state, (value) => value.endsWith("suena"), "No volvió a sonar");
    if ((await toggle.getAttribute("aria-label")) !== "Silenciar") throw new Error("El botón no ofrece silenciar");
    // Al reabrir en la misma visita no vuelve el aviso
    await page.keyboard.press("Escape");
    await page.getByTestId("explore-open").click();
    await until(state, (value) => value.endsWith("suena"), "No respetó la elección");
    if (await prompt.count()) throw new Error("El aviso volvió al reabrir");
  }, { viewport: VIEWPORTS[0], session: null });

  await check(browser, "Explorar: sin tocar, el aviso de sonido se va solo y queda el botón 'Activar sonido'", async (page) => {
    await go(page, "/");
    await page.waitForLoadState("networkidle");
    await page.getByTestId("explore-open").click();
    await page.getByTestId("sound-prompt").waitFor();
    await page.getByTestId("sound-prompt").waitFor({ state: "detached", timeout: 9000 });
    await page.getByRole("button", { name: "Activar sonido" }).waitFor();
    if (!(await page.getByTestId("explore-audio").evaluate((el) => el.paused))) throw new Error("Sonó sin que nadie tocara");
    // Vuelve una sola vez, en el negocio siguiente
    const slides = page.getByTestId("explore-slide");
    await slides.nth(1).evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    await page.getByTestId("sound-prompt").waitFor({ timeout: 5000 });
    await page.getByTestId("sound-prompt").waitFor({ state: "detached", timeout: 9000 });
    await slides.nth(2).evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    await page.waitForTimeout(800);
    if (await page.getByTestId("sound-prompt").count()) throw new Error("El aviso apareció una tercera vez");
  }, { viewport: VIEWPORTS[0], session: null, reducedMotion: "reduce" });

  await check(browser, "Explorar en 1280px: el aviso de sonido al centro, se activa con un toque y no vuelve; a los costados la foto desenfocada", async (page) => {
    await go(page, "/?orden=nombre");
    await page.waitForLoadState("networkidle");
    await page.getByTestId("explore-open").click();
    const prompt = page.getByTestId("sound-prompt");
    await prompt.waitFor();
    await assertSoundPromptCentered(page, prompt);
    if (!(await page.getByTestId("explore-backdrop-photo").isVisible())) throw new Error("A los costados no está la foto desenfocada");
    const blur = await page.getByTestId("explore-backdrop-photo").evaluate((el) => getComputedStyle(el).filter);
    if (!/blur/.test(blur)) throw new Error(`La foto de los costados no está desenfocada: ${blur}`);
    await prompt.click();
    await prompt.waitFor({ state: "detached" });
    await until(() => page.getByTestId("explore-audio").evaluate((el) => (el.paused ? "pausa" : "suena")), "suena", "El toque no activó el sonido");
    await page.getByTestId("explore-slide").nth(1).evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    await page.waitForTimeout(800);
    if (await prompt.count()) throw new Error("El aviso volvió después de activar el sonido");
  }, { viewport: VIEWPORTS[1], session: null });

  await check(browser, "Explorar: sin archivos de audio todo funciona y el botón de música desaparece", async (page) => {
    await page.route("**/audio/*.mp3", (route) => route.fulfill({ status: 404, body: "" }));
    await go(page, "/");
    await page.waitForLoadState("networkidle");
    await page.getByTestId("explore-open").click();
    const toggle = page.getByTestId("music-toggle");
    await toggle.click();
    await toggle.waitFor({ state: "detached" });
    await page.getByTestId("explore-toolbar").getByRole("button", { name: "Reservar" }).waitFor();
    await page.keyboard.press("Escape");
  }, { viewport: VIEWPORTS[0], session: null });

  await check(browser, "Explorar: sin resultados avisa y limpia; foto que no carga se reintenta; Guardados vacío invita (390px)", async (page) => {
    let broken = true;
    await page.route(/gallery/, (route) => (broken ? route.abort() : route.continue()));
    await go(page, "/explorar/glowesthetic");
    const failed = page.getByTestId("explore-photo-failed").first();
    await failed.waitFor();
    broken = false;
    const before = await page.getByTestId("explore-photo-failed").count();
    await failed.getByRole("button", { name: "Reintentar" }).click();
    await until(() => page.getByTestId("explore-photo-failed").count(), before - 1, "Reintentar no volvió a pedir la foto");
    await go(page, "/explorar?q=zzzz");
    const empty = page.getByTestId("explore-empty");
    await empty.getByRole("heading", { name: "No encontramos nada con esos filtros" }).waitFor();
    await assertFits(page);
    await empty.getByRole("button", { name: "Limpiar", exact: true }).click();
    await until(() => page.getByTestId("explore-slide").count(), businesses.length, "'Limpiar' no limpió");
    await go(page, "/guardados");
    await page.getByText("Todavía no guardaste ningún negocio").waitFor();
    await page.getByRole("link", { name: "Explorar negocios" }).waitFor();
    await assertFits(page);
  }, { viewport: VIEWPORTS[0], session: null });

  await check(browser, "Explorar: solo con teclado (flechas, Enter, Escape), con anuncio y sin movimiento si se pide", async (page) => {
    await go(page, "/explorar");
    await page.waitForLoadState("networkidle");
    const position = page.getByTestId("explore-position");
    const announce = page.getByTestId("explore-announce");
    await page.keyboard.press("ArrowDown");
    await until(() => position.innerText(), `2 de ${businesses.length}`, "Flecha abajo no pasó de negocio");
    const second = await page.getByTestId("explore-slide").nth(1).getAttribute("aria-label");
    await until(() => announce.innerText().then((text) => text.startsWith(`${second},`)), true, "No anunció el negocio");
    await page.keyboard.press("ArrowUp");
    await until(() => position.innerText(), `1 de ${businesses.length}`, "Flecha arriba no volvió");
    if (await page.locator("video[autoplay]").count()) throw new Error("Hay video con autoplay");
    const moving = await page.getByTestId("explore").evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length);
    if (moving) throw new Error(`Con movimiento reducido hay ${moving} animaciones`);
    const feed = page.getByTestId("explore-feed");
    await feed.focus();
    const outline = await feed.evaluate((el) => getComputedStyle(el).outlineStyle);
    if (outline === "none") throw new Error("El foco no se ve");
    const first = await page.getByTestId("explore-slide").first().getAttribute("aria-label");
    const slug = businesses.find((b) => b.name === first).slug;
    await page.keyboard.press("Enter");
    await page.waitForURL(`**/site/${slug}`);
    await go(page, "/explorar");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Escape");
    await page.waitForURL((address) => new URL(address).pathname === "/");
  }, { viewport: VIEWPORTS[0], session: null, reducedMotion: "reduce" });

  await check(browser, "Explorar en 1280px: se ve centrado y sin cortes", async (page) => {
    await go(page, "/");
    await page.waitForLoadState("networkidle");
    await page.getByTestId("explore-open").click();
    await page.getByTestId("explore-slide").first().waitFor();
    const box = await page.getByTestId("explore-slide").first().locator("h2").boundingBox();
    if (!box || box.x < 0 || box.x + box.width > 1280) throw new Error("El título se corta");
    const column = await page.getByTestId("explore-column").boundingBox();
    if (Math.round(column.width) !== 480 || Math.abs(column.x - 400) > 1) throw new Error(`En compu la columna mide ${column.width} en x=${column.x}`);
    await page.getByTestId("explore-slide").first().getByRole("button", { name: "Foto siguiente" }).waitFor();
    if (!(await page.getByTestId("explore-backdrop").isVisible())) throw new Error("Falta el fondo difuminado a los costados");
    await page.keyboard.press("Escape");
  }, { viewport: VIEWPORTS[1], session: null });

  await check(browser, "Portada: 'Soy un negocio' lleva a /ingresar", async (page) => {
    await go(page, "/");
    await page.getByRole("link", { name: "Soy un negocio" }).click();
    await page.waitForURL("**/ingresar");
  });

  section("Sitio de cada negocio y reserva");
  const toTest = slugs.length ? slugs : ["glowesthetic", "manos-de-seda", "calma-masajes", "piel-suave", "brisa-spa"];
  for (const slug of toTest) {
    await check(browser, `Sitio ${slug}: desde la portada hasta reserva confirmada`, async (page) => {
      await go(page, "/");
      await page.locator(`a[href="/site/${slug}"]`).click();
      await page.waitForURL(`**/site/${slug}`);
      if (!(await page.locator("h1").first().innerText()).trim()) throw new Error("El negocio no muestra su nombre");
      const currentStep = (label) => page.locator('[aria-current="step"]', { hasText: label }).waitFor();
      // Los servicios están en la primera pantalla: cada fila reserva ese servicio.
      await page.getByTestId("service-row").first().getByRole("link", { name: /^Reservar/ }).click();
      await page.waitForURL("**/booking?serviceId=*");
      await currentStep("2. Día y hora");
      const serviceName = (await page.locator("h2").first().innerText()).trim();
      await page.locator('a[href*="staffId="]').first().click();
      await page.waitForURL("**staffId=*");
      await currentStep("2. Día y hora");
      await typeBookingDate(page, isoDay(3)); // al completar la fecha aparecen los horarios, sin botón
      await page.waitForURL("**date=*");
      await page.locator('a[href*="time="]').first().click();
      await page.waitForURL("**time=*");
      await expectAccent(page.locator('a[aria-current="true"][href*="time="]'), slug, "El horario elegido");
      await assertFits(page);
      await page.getByRole("link", { name: "Continuar" }).filter({ visible: true }).click();
      await page.waitForURL("**/confirmation*");
      await currentStep("3. Tus datos");
      await assertFits(page);
      const time = new URL(page.url()).searchParams.get("time");
      await page.locator('input[name="customer"]').fill("Cliente QA");
      await page.locator('input[name="phone"]').fill("11 2345 6789");
      if ((await page.getByRole("link", { name: "Escribinos por WhatsApp" }).count()) > 0) throw new Error("Muestra WhatsApp antes de confirmar");
      await page.getByRole("button", { name: "Confirmar reserva" }).click();
      await page.getByText("Reserva confirmada").waitFor();
      await checkBusinessWhatsApp(page, slug, ["Cliente QA", serviceName, time]);
      await expectAccent(page.getByRole("link", { name: "Volver al negocio" }), slug, "El botón final");
      const summary = await page.getByTestId("booking-summary").innerText();
      for (const expected of [serviceName, "Profesional", formatDateLong(isoDay(3)), time, "Cliente QA"]) {
        if (!summary.includes(expected)) throw new Error(`La confirmación no muestra "${expected}"`);
      }
      await assertFits(page);
    });
  }

  for (const slug of toTest) {
    await check(browser, `Sitio ${slug} en 390px: sin cortes y con "Reservar turno" fijo al bajar`, async (page) => {
      await go(page, `/site/${slug}`);
      await assertFits(page);
      await checkBusinessWhatsApp(page, slug, ["Hola", "consulta"], 2); // portada y bloque de contacto
      // Identidad propia: color, nombre en serif, rubro, ciudad, precios y duración, contacto
      const business = businesses.find((b) => b.slug === slug);
      const h1 = page.locator("h1");
      if ((await h1.innerText()).trim() !== business.name) throw new Error("El título no es el nombre del negocio");
      if (!/fraunces|georgia/i.test(await h1.evaluate((el) => getComputedStyle(el).fontFamily))) throw new Error("El nombre no usa la tipografía serif");
      const cover = page.locator(".ui-accent-panel").first();
      await expectAccent(cover, slug, "La portada");
      const coverText = await cover.innerText();
      for (const expected of [business.rubro, business.city]) {
        if (!coverText.includes(expected)) throw new Error(`La portada no muestra "${expected}"`);
      }
      const cards = await page.getByTestId("service-row").evaluateAll((els) => els.map((el) => el.textContent ?? ""));
      if (!cards.length || cards.some((t) => !/\$\s?\d/.test(t) || !/\d\s?(h|min)/.test(t))) throw new Error("Hay un servicio sin precio o duración");
      if ((await page.getByTestId("business-contact").getByRole("link", { name: "Escribinos por WhatsApp" }).count()) !== 1) throw new Error("Falta el bloque de contacto");
      if ((await page.getByText(/\+\s?\d+ client/i).count()) > 0) throw new Error("Muestra una cantidad de clientas inventada");
      // Sin horarios inventados ni botones que no llevan a ningún lado
      if ((await page.getByText(/Próximos turnos disponibles|(Hoy|Mañana) \d\d:\d\d/).count()) > 0) throw new Error("Muestra horarios inventados");
      if ((await page.locator('a[href="#"]').count()) > 0) throw new Error("Hay un link que no lleva a ningún lado");
      for (const href of await page.getByRole("link", { name: "Instagram" }).evaluateAll((els) => els.map((e) => e.href))) {
        if (!/^https:\/\/www\.instagram\.com\/[^/]+\/$/.test(href)) throw new Error(`Link de Instagram inválido: ${href}`);
      }
      // Sitio corto y rápido (tareas 262/266): logo, nombre, rubro y el primer servicio con su "Reservar" se ven sin bajar.
      const firstRow = page.getByTestId("service-row").first();
      for (const piece of [page.getByTestId("site-logo"), h1, page.getByTestId("site-hero").getByText(business.category, { exact: true }), firstRow.getByRole("link", { name: /^Reservar/ })]) {
        const place = await piece.boundingBox();
        if (!place || place.y + place.height > 844) throw new Error(`La primera pantalla no llega a mostrar el servicio (${Math.round(place?.y ?? -1)})`);
      }
      if ((await page.getByTestId("site-hero").getByRole("link", { name: "Servicios", exact: true }).count()) !== 0) throw new Error("Quedó el botón 'Servicios' repetido en el encabezado");
      const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      if (pageHeight > 3.5 * 844) throw new Error(`El sitio mide ${pageHeight}px: más de 3,5 pantallas de celular`);
      const button = page.getByTestId("book-bar").getByRole("link", { name: "Reservar turno" });
      await expectAccent(button, slug, "El botón fijo");
      // El botón fijo se ve siempre, arriba y al bajar, dentro de la pantalla.
      const bar = page.getByTestId("book-bar");
      for (const y of [0, 1200, 100000]) {
        await page.evaluate((top) => window.scrollTo(0, top), y);
        await page.waitForTimeout(250);
        if ((await bar.getAttribute("data-hidden")) !== "false") throw new Error("La barra fija tendría que verse siempre");
        const box = await button.boundingBox();
        if (!box || box.y < 0 || box.y + box.height > 844) throw new Error("El botón fijo no está a la vista");
      }
      // La barra no tapa el final de la página
      await page.getByRole("link", { name: /Soy el dueño/ }).click({ trial: true });
      await button.click();
      await page.waitForURL(`**/site/${slug}/services`);
      await page.locator("article").first().waitFor();
      await assertFits(page);
    });
  }

  await check(browser, "Sitio en 390px, servicios en filas finas: categorías desplegables, '+' con el detalle y cada fila reserva su servicio", async (page) => {
    for (const business of businesses) {
      await go(page, `/site/${business.slug}`);
      const categories = business.categories.filter((category) => category.services.length > 0);
      const all = categories.flatMap((category) => category.services);
      const rows = page.getByTestId("service-row");
      if ((await rows.count()) !== all.length) throw new Error(`${business.slug}: se esperaban ${all.length} servicios y hay ${await rows.count()}`);
      if (await page.getByRole("button", { name: "Ver todos los servicios" }).count()) throw new Error("Quedó 'Ver todos los servicios'");
      const groups = page.getByTestId("service-category");
      if (categories.length > 1 && all.length > 1) {
        if ((await groups.count()) !== categories.length) throw new Error(`${business.slug}: se esperaban ${categories.length} categorías`);
        for (const [index, category] of categories.entries()) {
          const group = groups.nth(index);
          const wanted = `${category.services.length} ${category.services.length === 1 ? "servicio" : "servicios"}`;
          if (!(await group.locator("summary").innerText()).includes(category.name) || !(await group.locator("summary").innerText()).includes(wanted)) throw new Error(`${business.slug}: la categoría ${category.name} no muestra nombre y cantidad`);
          if ((await group.evaluate((el) => el.open)) !== (index === 0)) throw new Error(`${business.slug}: solo la primera categoría arranca abierta`);
        }
        // Se abre y se cierra con el toque
        const last = groups.nth(categories.length - 1);
        await last.locator("summary").click();
        await until(() => last.evaluate((el) => el.open), true, "No abrió la categoría");
        await last.locator("summary").click();
        await until(() => last.evaluate((el) => el.open), false, "No cerró la categoría");
      } else if (await groups.count()) {
        throw new Error(`${business.slug}: con una sola categoría no van desplegables`);
      }
      await assertFits(page);
    }
    // El "+" muestra el detalle y la fila reserva ese servicio
    await go(page, "/site/glowesthetic");
    const service = businesses[0].categories[0].services[0];
    const row = page.getByTestId("service-row").first();
    await row.getByRole("button", { name: new RegExp(service.name) }).click();
    await row.getByTestId("service-detail").getByText(/Presencial/).waitFor();
    await row.getByRole("button", { name: new RegExp(service.name) }).click();
    await row.getByTestId("service-detail").waitFor({ state: "detached" });
    await row.getByRole("link", { name: `Reservar ${service.name}` }).click();
    await page.waitForURL(`**/booking?serviceId=${service.id}`);
  });

  await check(browser, "Sitio en 390px, pestañas: Trabajos, Reseñas, Equipo e Info se ven de a una, se enlazan con ?tab= y se recorren con flechas", async (page) => {
    await go(page, "/site/glowesthetic");
    const tabs = page.getByTestId("site-tabs").getByRole("tab");
    const names = (await tabs.allInnerTexts()).map((text) => text.trim());
    if (names.join("|") !== "Trabajos|Reseñas|Equipo|Info") throw new Error(`Pestañas: ${names.join(", ")}`);
    if ((await page.getByTestId("site-tabs").getByRole("tab", { selected: true }).innerText()) !== "Trabajos") throw new Error("Tendría que arrancar en Trabajos");
    const visiblePanels = () => page.getByTestId("site-tabs").getByRole("tabpanel").evaluateAll((els) => els.filter((el) => !el.hidden).length);
    if ((await visiblePanels()) !== 1) throw new Error("Se ve más de una pestaña a la vez");
    // La galería de fotos es chica (hasta 6) y lleva a Explorar
    const photos = await page.getByTestId("gallery-photo").count();
    if (photos < 1 || photos > 6) throw new Error(`La galería muestra ${photos} fotos`);
    if ((await page.getByTestId("gallery-explorar").getAttribute("href")) !== "/explorar/glowesthetic") throw new Error("'Ver más en Explorar' no lleva al negocio en Explorar");
    for (const [name, key, visible] of [["Reseñas", "resenas", "reviews"], ["Equipo", "equipo", "team"], ["Info", "info", "business-visit"]]) {
      await page.getByRole("tab", { name }).click();
      await page.getByTestId(visible).waitFor();
      if (new URL(page.url()).searchParams.get("tab") !== key) throw new Error(`La pestaña ${name} no queda en la dirección`);
      if ((await visiblePanels()) !== 1) throw new Error("Se ve más de una pestaña a la vez");
    }
    await assertFits(page);
    // Compartir: abrir con ?tab= cae en esa pestaña
    await go(page, "/site/glowesthetic?tab=equipo");
    await until(() => page.getByRole("tab", { selected: true }).innerText(), "Equipo", "?tab=equipo no abrió Equipo");
    // Flechas: pasan de una pestaña a la otra
    await page.getByRole("tab", { name: "Equipo" }).focus();
    await page.keyboard.press("ArrowRight");
    await until(() => page.getByRole("tab", { selected: true }).innerText(), "Info", "La flecha derecha no pasó a Info");
    await page.keyboard.press("ArrowLeft");
    await until(() => page.getByRole("tab", { selected: true }).innerText(), "Equipo", "La flecha izquierda no volvió");
    // Una dirección con una pestaña que no existe cae en la primera
    await go(page, "/site/glowesthetic?tab=nada");
    await until(() => page.getByRole("tab", { selected: true }).innerText(), "Trabajos", "Una pestaña inexistente tendría que caer en Trabajos");
  });

  await check(browser, "Sitio en 390px, 'Reservar de nuevo': aparece después de reservar, lleva a la fecha, se oculta y no aparece en un navegador limpio", async (page) => {
    const service = businesses[0].categories[0].services[0];
    const staffId = service.staffIds[0];
    const staffName = businesses[0].staff.find((member) => member.id === staffId).name;
    const card = page.getByTestId("repeat-booking");
    // Navegador limpio: sin tarjeta
    await go(page, "/site/glowesthetic");
    await page.getByTestId("service-row").first().waitFor();
    await page.waitForLoadState("networkidle");
    if (await card.count()) throw new Error("Aparece 'Reservar de nuevo' sin haber reservado");
    // Otro negocio no la muestra con la reserva de este
    await reservar(page, { slug: "glowesthetic", serviceId: service.id, staffId, date: isoDay(4), time: "10:00", name: "Cliente QA", phone: "11 2345 6789" });
    await page.getByText("Reserva confirmada").waitFor();
    await go(page, "/site/glowesthetic");
    await card.waitFor();
    const text = (await card.innerText()).replace(/\s+/g, " ");
    if (!text.includes(`Tu último turno: ${service.name} con ${staffName}`)) throw new Error(`Tarjeta: ${text}`);
    if (/Cliente QA|11 2345/.test(await page.evaluate(() => localStorage.getItem("tf-ultimo-turno-glowesthetic") ?? ""))) throw new Error("Guardó datos personales");
    await assertFits(page);
    await go(page, "/site/manos-de-seda");
    await page.getByTestId("service-row").first().waitFor();
    await page.waitForLoadState("networkidle");
    if (await card.count()) throw new Error("La tarjeta de un negocio aparece en otro");
    // Lleva directo al paso de elegir fecha, con servicio y profesional ya elegidos
    await go(page, "/site/glowesthetic");
    await card.getByRole("link", { name: "Reservar de nuevo" }).click();
    await page.waitForURL(`**/booking?serviceId=${service.id}&staffId=${staffId}`);
    await page.locator('input[type="date"]').waitFor({ state: "attached" });
    // Se oculta y sigue oculta al volver
    await go(page, "/site/glowesthetic");
    await card.getByRole("button", { name: "Ocultar este aviso" }).click();
    await card.waitFor({ state: "detached" });
    await page.reload({ waitUntil: "load" });
    await page.getByTestId("service-row").first().waitFor();
    await page.waitForLoadState("networkidle");
    if (await card.count()) throw new Error("La tarjeta oculta volvió a aparecer");
    // Una reserva nueva la vuelve a mostrar
    await reservar(page, { slug: "glowesthetic", serviceId: service.id, staffId, date: isoDay(5), time: "10:00", name: "Cliente QA", phone: "11 2345 6789" });
    await page.getByText("Reserva confirmada").waitFor();
    await go(page, "/site/glowesthetic");
    await card.waitFor();
    // Un dato guardado que ya no existe en el negocio no muestra nada
    await page.evaluate(() => localStorage.setItem("tf-ultimo-turno-glowesthetic", JSON.stringify({ serviceId: 999999, staffId: 1, service: "Viejo", staff: "Alguien" })));
    await page.reload({ waitUntil: "load" });
    await page.getByTestId("service-row").first().waitFor();
    await page.waitForLoadState("networkidle");
    if (await card.count()) throw new Error("Muestra un servicio que ya no existe");
    await page.evaluate(() => localStorage.setItem("tf-ultimo-turno-glowesthetic", "{roto"));
    await page.reload({ waitUntil: "load" });
    await page.getByTestId("service-row").first().waitFor();
    if (await card.count()) throw new Error("Un dato roto muestra la tarjeta");
  });

  await check(browser, "Reserva en 390px, WhatsApp obligatorio: con aviso claro, sin número válido no reserva y los formatos se guardan normalizados (+549...)", async (page) => {
    const service = businesses[0].categories[0].services[0];
    const staffId = service.staffIds[0];
    await go(page, `/site/glowesthetic/booking/confirmation?serviceId=${service.id}&staffId=${staffId}&date=${isoDay(6)}&time=10:00`);
    await page.waitForLoadState("networkidle");
    await page.getByText("Lo usa el negocio para recordarte el turno y avisarte si hay algún cambio").waitFor();
    const phone = page.locator('input[name="phone"]');
    if ((await phone.getAttribute("aria-required")) !== "true") throw new Error("El WhatsApp no figura como obligatorio");
    await page.locator('input[name="customer"]').fill("Clienta Formato");
    for (const bad of ["", "5555 0000", "123", "11 1234 56", "+1 305 555 0123", "99 1234 5678"]) {
      await phone.fill(bad);
      await page.getByRole("button", { name: "Confirmar reserva" }).click();
      await page.getByText(/Escribí un teléfono válido/).first().waitFor();
      if ((await page.getByText("Reserva confirmada").count()) > 0) throw new Error(`Reservó con el número "${bad}"`);
    }
    await assertFits(page);
    const formats = ["11 1234-5678", "011 1234-5678", "+54 9 11 1234 5678", "011 15 1234 5678", "(11) 15-1234-5678"];
    for (const [index, format] of formats.entries()) {
      await reservar(page, { slug: "glowesthetic", serviceId: service.id, staffId, date: isoDay(6), time: `${10 + index}:00`, name: "Clienta Formato", phone: format });
      await page.getByText("Reserva confirmada").waitFor();
    }
    const stored = (await dbRows("appointments")).filter((row) => row.customer === "Clienta Formato").map((row) => row.customer_phone);
    if (stored.length !== formats.length || stored.some((value) => value !== "+5491112345678")) throw new Error(`Guardados: ${stored.join(", ")}`);
  });

  await check(browser, "Servicios en 390px: las categorías van en una sola fila deslizable y se marca la de la sección que se ve", async (page) => {
    const wide = businesses.find((business) => business.categories.length >= 4);
    await go(page, `/site/${wide.slug}/services`);
    const row = page.getByTestId("category-chips");
    await row.waitFor();
    const chips = row.getByRole("button");
    if ((await chips.count()) !== wide.categories.length) throw new Error(`Hay ${await chips.count()} categorías y se esperaban ${wide.categories.length}`);
    const tops = await chips.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    if (Math.max(...tops) - Math.min(...tops) > 2) throw new Error(`Las categorías ocupan más de una fila: ${tops.join(", ")}`);
    const box = await row.boundingBox();
    if (box.height > 70) throw new Error(`La fila de categorías mide ${box.height}px de alto`);
    await until(() => row.getByRole("button", { name: wide.categories[0].name }).getAttribute("aria-current"), "true", "No marcó la primera categoría");
    // Tocar una categoría la abre y la marca; bajar hasta el final marca la última
    const last = wide.categories[wide.categories.length - 1];
    await row.getByRole("button", { name: last.name }).click();
    await until(() => row.getByRole("button", { name: last.name }).getAttribute("aria-current"), "true", "No marcó la categoría tocada");
    if ((await row.getByRole("button", { name: wide.categories[0].name }).getAttribute("aria-current")) === "true") throw new Error("Hay dos categorías marcadas");
    await page.evaluate(() => window.scrollTo(0, 0));
    await until(() => row.getByRole("button", { name: wide.categories[0].name }).getAttribute("aria-current"), "true", "Al volver arriba no se marcó la primera");
    await assertFits(page);
  });

  await check(browser, "Reserva: entrar sin servicio o con datos incompletos lleva al catálogo con un aviso amable, sin pantallas de error", async (page) => {
    const service = businesses[0].categories[0].services[0];
    for (const [route, aviso, text] of [
      ["/booking", "servicio", "Primero elegí el servicio"],
      ["/booking?serviceId=999999", "servicio", "Primero elegí el servicio"],
      ["/booking?staffId=999999", "servicio", "Primero elegí el servicio"],
      ["/booking/confirmation", "incompleta", "primero elegí el servicio, la profesional y el horario"],
      [`/booking/confirmation?serviceId=${service.id}&staffId=${service.staffIds[0]}`, "incompleta", "primero elegí el servicio, la profesional y el horario"],
    ]) {
      await go(page, `/site/glowesthetic${route}`);
      await page.waitForURL(`**/site/glowesthetic/services?aviso=${aviso}`);
      await page.getByTestId("booking-notice").getByText(text, { exact: false }).waitFor();
      if (await page.getByText(/No encontramos el servicio|Reserva incompleta/).count()) throw new Error(`${route}: muestra un cartel de error`);
      await page.locator("article").first().waitFor();
      await assertFits(page);
    }
    // Con el servicio elegido sigue funcionando, y el catálogo sin aviso no muestra nada
    await go(page, `/site/glowesthetic/booking?serviceId=${service.id}`);
    await page.getByRole("heading", { name: "Profesionales disponibles" }).waitFor();
    await go(page, "/site/glowesthetic/services");
    await page.locator("article").first().waitFor();
    if (await page.getByTestId("booking-notice").count()) throw new Error("Muestra aviso sin haber llegado desde la reserva");
  });

  // Tarea 293
  for (const theme of ["light", "dark"]) {
    await check(browser, `Sitio y reserva en 1280px (${theme}): fecha completa en la oferta, aviso del paso 1, reserva ancha y sin hueco bajo la tarjeta`, async (page) => {
      await page.addInitScript((t) => { try { localStorage.setItem("tf-theme", t); } catch {} }, theme);
      await go(page, "/site/glowesthetic");
      const promo = await page.getByTestId("promo").innerText();
      if (!/hasta el \d{2}\/\d{2}\/\d{4}$/.test(promo.trim())) throw new Error(`Fecha de la oferta: "${promo}"`);
      const hero = await page.getByTestId("site-hero").boundingBox();
      if (hero.height < 600 || hero.y + hero.height > 800) throw new Error(`La tarjeta del costado mide ${Math.round(hero.height)}px (termina en ${Math.round(hero.y + hero.height)} de 800)`);
      const service = businesses[0].categories[0].services[0];
      for (const route of ["/booking", `/booking?serviceId=${service.id}`]) {
        await go(page, `/site/glowesthetic${route}`);
        if (route === "/booking") await page.getByTestId("booking-notice").getByText("Primero elegí el servicio").waitFor();
        else await page.getByRole("heading", { name: "Profesionales disponibles" }).waitFor();
        const column = await page.locator("main > section").first().boundingBox();
        if (column.width < 640) throw new Error(`${route}: columna de ${Math.round(column.width)}px`);
        await assertFits(page);
      }
    }, { viewport: VIEWPORTS[1] });
  }

  await check(browser, "Reserva paso 1 en 390x844: encabezado compacto y el primer servicio a la vista sin bajar", async (page) => {
    await go(page, "/site/glowesthetic/services");
    const first = page.locator("article").first();
    await first.waitFor();
    if (await page.getByText("Catálogo", { exact: true }).count()) throw new Error("Sigue la etiqueta 'Catálogo'");
    if (await page.getByText(/explorá las categorías/).count()) throw new Error("Sigue la explicación larga");
    const box = await first.boundingBox();
    const navTop = await page.evaluate(() => Math.min(...[...document.querySelectorAll("nav, [data-testid='book-bar']")].map((el) => {
      const rect = el.getBoundingClientRect();
      return getComputedStyle(el).position === "fixed" && rect.top > 400 ? rect.top : 844;
    }), 844));
    if (!box || box.y + box.height > navTop) throw new Error(`El primer servicio termina en ${Math.round((box?.y ?? 0) + (box?.height ?? 0))}px y la pantalla útil llega a ${Math.round(navTop)}px`);
    await page.screenshot({ path: "/tmp/claude-0/paso1.png" });
  }, { viewport: VIEWPORTS[0] });

  await check(browser, "Sitios en 390px, ubicación: los 9 con dirección tienen el botón y el mapa abre y cierra; sin dirección no hay botón", async (page) => {
    await page.route("https://www.google.com/**", (route) => route.fulfill({ contentType: "text/html", body: "mapa" }));
    // Sin dirección cargada: dos botones
    await go(page, "/site/glowesthetic");
    await page.getByTestId("site-actions").waitFor();
    if ((await page.getByRole("button", { name: "Ver ubicación" }).count()) !== 0) throw new Error("Ofrece ubicación sin tener dirección");
    // Los 9 con dirección (sitio recién armado: se rearma cada 30 s, por eso se insiste)
    for (let id = 1; id <= businesses.length; id++) await patchMock("businesses", id, { address: `Calle Falsa ${99 + id}` });
    for (const [index, business] of businesses.entries()) {
      const toggle = page.getByTestId("site-actions").getByRole("button", { name: "Ver ubicación" });
      for (let attempt = 0; ; attempt++) {
        await go(page, `/site/${business.slug}`);
        if (await toggle.count()) break;
        if (attempt > 45) throw new Error(`${business.slug}: no aparece "Ver ubicación"`);
        await page.waitForTimeout(1000);
      }
      const actions = page.getByTestId("site-actions");
      const box = await toggle.boundingBox();
      if (!box || box.y + box.height > 844) throw new Error(`${business.slug}: "Ver ubicación" no entra sin bajar (${Math.round(box?.y ?? -1)})`);
      if ((await toggle.getAttribute("aria-expanded")) !== "false") throw new Error(`${business.slug}: arranca abierto`);
      await toggle.focus();
      await page.keyboard.press("Enter");
      const panel = page.getByTestId("site-location");
      const maps = panel.getByRole("link", { name: "Abrir en Maps" });
      const wanted = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Calle Falsa ${100 + index}, ${business.zona ?? business.city}`)}`;
      if ((await maps.getAttribute("href")) !== wanted) throw new Error(`${business.slug}: "Abrir en Maps" lleva a ${await maps.getAttribute("href")}`);
      await panel.locator("iframe").waitFor();
      await assertFits(page);
      await actions.getByRole("button", { name: "Ocultar ubicación" }).click();
      await panel.waitFor({ state: "hidden" });
    }
  }, { session: null });

  await check(browser, "Sitio en 390px, barra fija: Inicio y WhatsApp en inicio, servicios y reserva sin tapar botones", async (page) => {
    const service = businesses[0].categories[0].services[0];
    for (const route of ["", "/services", `/booking?serviceId=${service.id}`]) {
      await go(page, `/site/glowesthetic${route}`);
      const nav = page.getByTestId("site-nav");
      if ((await nav.getByRole("link", { name: "Inicio" }).getAttribute("href")) !== "/site/glowesthetic") throw new Error(`${route}: "Inicio" no lleva al negocio`);
      // En la prueba los negocios cuentan como reales (NEXT_PUBLIC_QA_REAL_BUSINESSES).
      const { number } = readWhatsApp(await nav.getByRole("link", { name: "WhatsApp" }).getAttribute("href"));
      if (number !== BUSINESS_WHATSAPP.glowesthetic) throw new Error(`${route}: WhatsApp ${number}`);
      await page.evaluate(() => window.scrollTo({ top: 100000, behavior: "instant" }));
      await page.waitForTimeout(400);
      const navBox = await nav.boundingBox();
      if (Math.abs(navBox.y + navBox.height - 844) > 1) throw new Error(`${route}: la barra no está pegada abajo`);
      for (const bar of await page.locator('[data-testid="booking-bar"], [data-testid="book-bar"][data-hidden="false"]').all()) {
        const box = await bar.boundingBox();
        if (box.y + box.height > navBox.y + 1) throw new Error(`${route}: la barra de Inicio tapa el botón de reservar`);
      }
    }
    await assertFits(page);
  });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Sitio en ${viewport.width}px, menú lateral: abre, cierra de tres formas, atrapa el foco y sus enlaces`, async (page) => {
      await go(page, "/site/glowesthetic/services");
      const open = page.getByRole("button", { name: "Abrir menú" });
      const menu = page.getByRole("dialog", { name: "Menú de Glow Esthetic" });
      const show = async () => { await open.click(); await menu.waitFor(); };
      await show();
      await menu.getByRole("button", { name: "Cerrar menú" }).click();
      await menu.waitFor({ state: "hidden" });
      await show();
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
      await show();
      await page.mouse.click(10, 400);
      await menu.waitFor({ state: "hidden" });
      await show();
      for (const key of ["Tab", "Shift+Tab"]) {
        for (let i = 0; i < 8; i++) {
          await page.keyboard.press(key);
          if (!(await page.evaluate(() => Boolean(document.activeElement.closest("dialog"))))) throw new Error(`Con ${key} el foco se escapa del menú`);
        }
      }
      const links = await menu.getByRole("link").evaluateAll((els) => els.map((e) => `${e.textContent}=${e.getAttribute("href")}`));
      const wanted = ["Principal=/site/glowesthetic", "Servicios=/site/glowesthetic#services", "Reservar un turno=/site/glowesthetic/services", "Cliente=/mis-turnos", "Negocio=/ingresar?negocio=glowesthetic"];
      if (links.join("|") !== wanted.join("|")) throw new Error(`Enlaces: ${links.join(", ")}`);
      await menu.getByRole("link", { name: "Principal" }).click();
      await page.waitForURL("**/site/glowesthetic");
      await menu.waitFor({ state: "hidden" });
      await assertFits(page);
    }, { viewport });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `Sitio en ${viewport.width}px, equipo: pestaña con un chip "Reservar con ..." por profesional (9 negocios)`, async (page) => {
      for (const business of businesses) {
        await go(page, `/site/${business.slug}?tab=equipo`);
        const team = page.getByTestId("team");
        if (business.staff.length < 2) {
          if (await team.count()) throw new Error(`${business.slug}: con una sola persona no hay pestaña Equipo`);
          continue;
        }
        await team.waitFor();
        const chips = team.getByTestId("staff-card");
        if ((await chips.count()) !== business.staff.length) throw new Error(`${business.slug}: se esperaban ${business.staff.length} profesionales y hay ${await chips.count()}`);
        for (const member of business.staff) {
          const link = team.getByRole("link", { name: `Reservar con ${member.name}` });
          if (!(await link.getAttribute("href"))?.endsWith(`/booking?staffId=${member.id}`)) throw new Error(`${business.slug}: "Reservar con ${member.name}" no abre la reserva con esa persona`);
          const box = await link.boundingBox();
          if (!box || box.height < 40 || box.height > 60) throw new Error(`${business.slug}: el chip de ${member.name} mide ${Math.round(box?.height ?? 0)}px de alto`);
        }
        await assertFits(page);
      }
    }, { viewport });
  }

  await check(browser, "Sitio: 'Próximo turno libre' muestra el primer horario real, abre la reserva con él y desaparece sin lugar", async (page) => {
    await page.clock.setFixedTime(new Date(`${isoDay(0)}T08:00:00Z`));
    await go(page, "/site/glowesthetic");
    const line = page.getByTestId("next-slot");
    // El servicio más corto (45 min) lo hace Camila desde las 10:00, ocupada hasta las 11:00
    await until(() => line.innerText(), "Próximo turno libre: hoy 11:00", "El próximo turno libre no es el correcto");
    await line.click();
    await page.waitForURL(`**/booking?serviceId=*&staffId=2&date=${isoDay(0)}&time=11:00`);
    await page.locator('a[aria-current="true"]').getByText("11:00", { exact: true }).waitFor();
    // Todo ocupado: no se muestra nada
    await fetch(`http://localhost:${MOCK_PORT}/__fault?match=taken_slots&body=${encodeURIComponent('[{"slot_time":"00:00","duration":1440}]')}`);
    await go(page, "/site/glowesthetic");
    await page.waitForLoadState("networkidle");
    await until(() => page.getByTestId("site-hero").locator("span.min-h-11, [data-testid=next-slot]").count(), 0, "Sin lugar igual muestra algo");
  }, { session: null, data: [{ customer: "Ocupa Camila", service_id: 103, staff_id: 2, date: isoDay(0), time: "09:00" }] });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Sitio en ${viewport.width}px, columna: servicios y reserva centrados (el inicio, en dos columnas desde 900px) y sin elementos estirados`, async (page) => {
      for (const route of ["", "/services", `/booking?serviceId=${businesses[0].categories[0].services[0].id}`]) {
        await go(page, `/site/glowesthetic${route}`);
        await page.locator("main h1").waitFor();
        await assertFits(page);
        const box = await page.locator("main").boundingBox();
        if (viewport.width < 768) {
          if (Math.abs(box.width - viewport.width) > 16) throw new Error(`${route}: en el celular la pantalla mide ${box.width}`);
        } else if (box.width > (viewport.width < 900 ? 562 : route === "" ? 1100 : 738) /* tarea 293: servicios y reserva, 736 px desde 900 */ || Math.abs(box.x * 2 + box.width - viewport.width) > 24) {
          throw new Error(`${route}: no es una columna centrada (x=${box.x}, ancho=${box.width})`);
        }
      }
    }, { viewport });
  }

  await check(browser, "Sitio: sin servicios se avisa y hay salida", async (page) => {
    await patchMock("businesses", 1, { description: "qa:sin-servicios" });
    // La portada se guarda 30 s: se insiste hasta que se rearme.
    for (const route of ["", "/services"]) {
      for (let attempt = 0; ; attempt++) {
        await go(page, `/site/glowesthetic${route}`);
        if (await page.getByTestId("no-services").count()) break;
        if (attempt > 45) throw new Error(`${route}: no avisa que no hay servicios`);
        await page.waitForTimeout(1000);
      }
      await page.getByTestId("no-services").getByText("Pronto habrá servicios").waitFor();
      await page.getByTestId("no-services").getByRole("link", { name: "Escribinos por WhatsApp" }).waitFor();
    }
  }, { session: null });

  await check(browser, "Reserva: sin horarios libres se avisa con salida por WhatsApp", async (page) => {
    await fetch(`http://localhost:${MOCK_PORT}/__fault?match=taken_slots&body=${encodeURIComponent('[{"slot_time":"00:00","duration":1440}]')}`);
    const service = businesses[0].categories[0].services[0];
    await go(page, `/site/glowesthetic/booking?serviceId=${service.id}&staffId=${service.staffIds[0]}`);
    const box = page.getByTestId("no-turns");
    await box.getByText("No hay turnos disponibles estos días, escribinos por WhatsApp.").waitFor();
    await box.getByRole("link", { name: "Escribinos por WhatsApp" }).waitFor();
  }, { session: null });

  await check(browser, "Sitio: si las imágenes no cargan no quedan fotos rotas", async (page) => {
    await page.route(/\/_next\/image|\/demo\//, (route) => route.abort());
    await go(page, "/site/glowesthetic");
    await page.evaluate(() => window.scrollTo(0, 100000));
    await until(
      () => page.locator('[data-testid="site-hero"] img, [data-testid="gallery-photo"] img').evaluateAll((els) => els.filter((e) => e.complete && !e.naturalWidth).length),
      0,
      "Quedan imágenes rotas",
    );
    await page.getByTestId("site-logo").waitFor();
  }, { session: null });

  await check(browser, "Servicios: cada uno con el ícono de su categoría, decorativo (9 negocios)", async (page) => {
    for (const business of businesses) {
      await go(page, `/site/${business.slug}/services`);
      const card = page.locator("article").first();
      await card.waitFor();
      const icons = page.locator("article [data-testid=service-icon]");
      if ((await icons.count()) !== (await page.locator("article").count())) throw new Error(`${business.slug}: hay servicios sin ícono`);
      if ((await icons.first().locator('svg[aria-hidden="true"]').count()) !== 1) throw new Error(`${business.slug}: el ícono no es decorativo`);
    }
  }, { session: null });

  await check(browser, "Accesibilidad del sitio en 390px: 9 negocios sin faltas de axe y con botones de 44px o más", async (page) => {
    for (const business of businesses) {
      const service = business.categories[0].services[0];
      for (const route of ["", "/services", `/booking?serviceId=${service.id}&staffId=${service.staffIds[0]}`]) {
        await go(page, `/site/${business.slug}${route}`);
        await page.locator("main h1").waitFor();
        const { violations } = await new AxeBuilder({ page }).exclude("nextjs-portal").analyze();
        if (violations.length) throw new Error(`${business.slug}${route}: ${violations.map((v) => v.id).join(", ")}`);
        const small = await page.locator("main a[href], main button, nav a, nav button").evaluateAll((els) =>
          els.map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height && (r.width < 43.5 || r.height < 43.5)).length);
        if (small) throw new Error(`${business.slug}${route}: ${small} botones de menos de 44px`);
      }
    }
  }, { session: null, reducedMotion: "reduce" });

  // Modo oscuro (tarea 286): un recorrido corto con tf-theme=dark y axe midiendo el contraste de cada texto
  // visible contra su fondo (4,5:1; 3:1 si es grande). Más los corazones de la galería sobre las fotos.
  await check(browser, "Modo oscuro en 390px: sitio, reserva, Mis turnos e Ingresar con todos los textos legibles (contraste AA)", async (page) => {
    await page.addInitScript(() => { try { localStorage.setItem("tf-theme", "dark"); } catch {} });
    const found = [];
    const routes = [];
    for (const business of businesses) {
      const service = business.categories[0].services[0];
      routes.push(`/site/${business.slug}`);
      if (business.slug === "glowesthetic") {
        const query = `serviceId=${service.id}&staffId=${service.staffIds[0]}`;
        routes.push(`/site/${business.slug}/services`, `/site/${business.slug}/booking?${query}&date=${isoDay(4)}&time=10:00`,
          `/site/${business.slug}/booking/confirmation?${query}&date=${isoDay(4)}&time=10:00`);
      }
    }
    routes.push("/mis-turnos", "/ingresar");
    for (const route of routes) {
      await go(page, route);
      await page.waitForLoadState("networkidle");
      if ((await page.evaluate(() => document.documentElement.dataset.theme)) !== "dark") throw new Error(`${route}: no quedó en modo oscuro`);
      await settle(page);
      const { violations } = await new AxeBuilder({ page }).withRules(["color-contrast"]).exclude("nextjs-portal").analyze();
      for (const v of violations) for (const node of v.nodes) found.push(`${route}: ${node.target.join(" ")} (${node.any[0]?.message ?? ""})`.slice(0, 260));
    }
    // El cartel de oferta se lee
    await go(page, "/site/glowesthetic");
    const promo = page.getByTestId("promo");
    if (await promo.count()) {
      const [fg, bg] = await textAndBackground(promo);
      if (contrastRatio(fg, bg) < 4.5) found.push(`cartel de oferta: ${fg} sobre ${bg}`);
    }
    // Corazones de la galería: el dibujo contra el fondo de su botón
    for (const like of await page.getByTestId("gallery-like").all()) {
      const [fg, bg] = await textAndBackground(like, "svg");
      if (contrastRatio(fg, bg) < 3) { found.push(`corazón de la galería: ${fg} sobre ${bg}`); break; }
    }
    if (found.length) throw new Error(`Textos que no se leen en modo oscuro: ${found.slice(0, 15).join(" | ")}`);
  }, { session: null, reducedMotion: "reduce" });

  await check(browser, "Sitio de un negocio en 1280px: sin cortes y sin barra fija", async (page) => {
    await go(page, "/site/glowesthetic");
    await assertFits(page);
    if (await page.getByTestId("book-bar").isVisible()) throw new Error("La barra del celular se ve en la compu");
    await page.getByTestId("service-row").first().getByRole("link", { name: /^Reservar/ }).click();
    await page.waitForURL("**/booking?serviceId=*");
    await assertFits(page);
  }, { viewport: VIEWPORTS[1] });

  await check(browser, "Sitio de un negocio en 1280px: dos columnas (portada a un lado, servicios al otro)", async (page) => {
    await go(page, "/site/glowesthetic");
    const hero = await page.getByTestId("site-hero").boundingBox();
    const services = await page.locator("#services").boundingBox();
    if (!hero || !services) throw new Error("Falta la portada o los servicios");
    if (services.x < hero.x + hero.width - 1) throw new Error(`Los servicios (x=${Math.round(services.x)}) no están a la derecha de la portada`);
    if (Math.abs(services.y - hero.y) > 120) throw new Error("Los servicios arrancan mucho más abajo que la portada");
    if (services.x + services.width > 1280 || services.width < 500) throw new Error(`Columna de servicios de ${Math.round(services.width)}px`);
    // Sin columnas vacías grandes: el sitio (y la barra de arriba) ocupa ~1100 px, no una columna de 560
    // (la barra del modo y el menú va dentro de la fila de arriba, a la derecha: no cuenta como bloque)
    const widths = await page.evaluate(() => [...document.querySelectorAll(".site-frame > :not(nav, dialog, script, [data-testid='site-topbar'])")].map((el) => Math.round(el.getBoundingClientRect().width)));
    if (widths.some((width) => width < 1000)) throw new Error(`Hay bloques angostos en computadora: ${widths.join(", ")}px`);
    // "Reservar turno" a la izquierda, fijo al bajar
    const book = page.getByTestId("site-hero-book");
    if (!(await book.isVisible())) throw new Error("Falta 'Reservar turno' en la columna de la portada");
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(300);
    const after = await book.boundingBox();
    if (!after || after.y < 0 || after.y + after.height > 800) throw new Error("'Reservar turno' no queda a la vista al bajar");
    // La tarjeta de la izquierda acompaña el scroll (fija) y sigue a la izquierda de los servicios
    const heroAfter = await page.getByTestId("site-hero").boundingBox();
    if (!heroAfter || heroAfter.y < -1 || heroAfter.y > 40) throw new Error(`La tarjeta del negocio no queda fija arriba al bajar (y=${Math.round(heroAfter?.y ?? -1)})`);
    await assertFits(page);
  }, { viewport: VIEWPORTS[1] });

  await check(browser, "Sitio de un negocio en 1280px: una sola fila arriba (← Velune Nodo a la izquierda; corazón, Compartir, modo y menú a la derecha)", async (page) => {
    await go(page, "/site/glowesthetic");
    const back = await page.locator("main[data-site-home] > header").getByRole("link", { name: /Velune Nodo/ }).boundingBox();
    const share = await page.locator("main[data-site-home] > header").getByRole("button", { name: /Compartir/ }).boundingBox();
    const toggle = await page.getByTestId("theme-toggle").boundingBox();
    const menu = await page.getByTestId("site-topbar").getByRole("button", { name: "Abrir menú" }).boundingBox();
    const services = await page.locator("#services").boundingBox();
    if (!back || !share || !toggle || !menu || !services) throw new Error("Falta algún botón de la barra de arriba");
    const centers = [back, share, toggle, menu].map((box) => box.y + box.height / 2);
    if (Math.max(...centers) - Math.min(...centers) > 4) throw new Error(`Los botones de arriba no están en una fila: ${centers.map(Math.round).join(", ")}`);
    if (!(back.x < share.x && share.x + share.width <= toggle.x && toggle.x + toggle.width <= menu.x)) throw new Error("El orden de arriba no es ← Velune Nodo · Compartir · modo · menú");
    // Alineados con el borde derecho del contenido (la columna de servicios)
    const contentRight = await page.locator("#services").evaluate((el) => el.getBoundingClientRect().right - parseFloat(getComputedStyle(el).paddingRight));
    if (Math.abs(menu.x + menu.width - contentRight) > 4) throw new Error(`El menú (borde ${Math.round(menu.x + menu.width)}) no se alinea con el contenido (${Math.round(contentRight)})`);
    if (back.y > 40) throw new Error("La fila de arriba quedó corrida hacia abajo");
    await assertFits(page);
  }, { viewport: VIEWPORTS[1] });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Sitio en ${viewport.width}px: la foto de portada se ve, con el nombre encima legible, y un servicio a la vista`, async (page) => {
      await go(page, "/site/glowesthetic");
      const cover = page.getByTestId("site-cover");
      const box = await cover.boundingBox();
      if (!box || box.height < 150) throw new Error(`La portada mide ${Math.round(box?.height ?? 0)}px de alto`);
      const title = await cover.locator("h1").boundingBox();
      if (!title || title.y < box.y || title.y + title.height > box.y + box.height) throw new Error("El nombre no está sobre la foto");
      const color = await cover.locator("h1").evaluate((el) => getComputedStyle(el).color);
      if (color !== "rgb(255, 255, 255)") throw new Error(`El nombre no es blanco: ${color}`);
      // El degradado de abajo llega casi a negro (85 %): con texto blanco el contraste supera AA.
      if (!(await cover.locator(".from-black\\/85").count())) throw new Error("Falta el degradado oscuro bajo el texto");
      const service = await page.locator("#services a, #services button").first().boundingBox();
      if (!service || service.y + 40 > viewport.height) throw new Error("La primera pantalla ya no muestra un servicio reservable");
      await page.screenshot({ path: `/tmp/claude-0/site-${viewport.width}.png` });
      await assertFits(page);
    }, { viewport });
  }

  await check(browser, "Sitio de un negocio en 390px: una sola columna como siempre", async (page) => {
    await go(page, "/site/glowesthetic");
    const hero = await page.getByTestId("site-hero").boundingBox();
    const services = await page.locator("#services").boundingBox();
    if (services.y < hero.y + hero.height - 1) throw new Error("En el celular los servicios tienen que ir debajo de la portada");
    if (await page.getByTestId("site-hero-book").isVisible()) throw new Error("En el celular el botón de la portada no va (está la barra de abajo)");
    await assertFits(page);
  }, { viewport: VIEWPORTS[0] });

  await check(browser, "Portada en 1280px: dos negocios a la derecha del título", async (page) => {
    await go(page, "/");
    const items = page.getByTestId("home-spotlight-item");
    if ((await items.count()) !== 2) throw new Error(`Se esperaban 2 negocios y hay ${await items.count()}`);
    const title = await page.locator("h1").boundingBox();
    const item = await items.first().boundingBox();
    if (!item || item.x < title.x + 300) throw new Error("Los negocios no están a la derecha del título");
    if (item.x + item.width > 1280) throw new Error("Se corta a la derecha");
  }, { viewport: VIEWPORTS[1], session: null });

  await check(browser, "Portada en 390px: los negocios de la derecha no se muestran", async (page) => {
    await go(page, "/");
    if (await page.getByTestId("home-spotlight-item").first().isVisible()) throw new Error("Se ve el panel de escritorio en el celular");
  }, { viewport: VIEWPORTS[0], session: null });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Sitios en ${viewport.width}px: 'Cómo llegar y horarios' y preguntas frecuentes, solo con datos cargados (5 negocios)`, async (page) => {
      for (const business of businesses) {
        await go(page, `/site/${business.slug}?tab=info`);
        const visit = page.getByTestId("business-visit");
        await visit.getByRole("heading", { level: 3, name: "Cómo llegar y horarios" }).waitFor();
        const text = await visit.innerText();
        if (!text.includes(business.city)) throw new Error(`${business.slug}: no dice el barrio`);
        // Sin dirección cargada no aparece ni la línea ni el mapa
        if (!business.address && /Dirección/.test(text)) throw new Error(`${business.slug}: muestra una dirección sin tener el dato`);
        await expectDirections(visit.getByRole("link"), [business], `Sitio de ${business.slug}`);
        const openLabel = await visit.getByTestId("open-now").innerText();
        if (!/^(Abierto ahora, cierra a las \d{1,2}:\d{2}|Cerrado, abre (hoy|mañana) a las \d{1,2}:\d{2})$/.test(openLabel.trim())) throw new Error(`${business.slug}: etiqueta "${openLabel}"`);
        const hours = (await visit.getByTestId("staff-hours").allInnerTexts()).map((row) => row.replace(/\s+/g, " ").trim());
        const expected = business.staff.map((m) => `${m.name} ${m.workingHours.start} a ${m.workingHours.end}`);
        if (hours.join("|") !== expected.join("|")) throw new Error(`${business.slug}: horarios "${hours.join(", ")}"`);
        const faq = page.getByTestId("business-faq");
        const questions = faq.locator("details");
        const wantedFaqs = business.faqs ?? [];
        if (wantedFaqs.length < 3 || wantedFaqs.length > 5) throw new Error(`${business.slug}: debe tener de 3 a 5 preguntas propias y tiene ${wantedFaqs.length}`);
        if ((await questions.count()) !== wantedFaqs.length) throw new Error(`${business.slug}: hay ${await questions.count()} preguntas y se esperaban ${wantedFaqs.length}`);
        const shownQuestions = (await questions.locator("summary").allInnerTexts()).map((t) => t.replace(/\s*\+\s*$/, "").trim());
        if (shownQuestions.join("|") !== wantedFaqs.map((f) => f.question).join("|")) throw new Error(`${business.slug}: las preguntas no son las del negocio`);
        // Con teclado: foco en la pregunta y Enter la abre
        await questions.nth(0).locator("summary").focus();
        await page.keyboard.press("Enter");
        await until(() => questions.nth(0).evaluate((el) => el.open), true, `${business.slug}: Enter no abre la pregunta`);
        for (let i = 1; i < wantedFaqs.length; i++) {
          await questions.nth(i).locator("summary").click();
          await questions.nth(i).locator("p").waitFor();
        }
        if (/\$\s?\d|\d+ ?(horas|hs) antes/i.test(await faq.innerText())) throw new Error(`${business.slug}: las preguntas inventan montos o plazos`);
        await assertFits(page);
      }
      await page.addStyleTag({ content: "*, *::before, *::after { animation: none !important; transition: none !important; }" });
      const low = (await contrastProblems(page)).filter((p) => !/solo se pudieron medir/.test(p));
      if (low.length) throw new Error(`Poco contraste: ${low.join(", ")}`);
    }, { viewport, session: null });
  }

  // La zona horaria del navegador no tiene que correr la hora del turno: se prueba lejos de Argentina.
  await check(browser, "Reserva confirmada: 'Agregar a Google Calendar' y 'Descargar para otro calendario' llevan el turno, y 'Compartir por WhatsApp' el resumen", async (page) => {
    const date = isoDay(8);
    const compact = date.replaceAll("-", "");
    await go(page, `/site/glowesthetic/booking/confirmation?serviceId=101&staffId=1&date=${date}&time=10:00`);
    const calendar = page.getByRole("button", { name: "Descargar para otro calendario" });
    const google = page.getByRole("link", { name: "Agregar a Google Calendar" });
    const share = page.getByRole("link", { name: "Compartir por WhatsApp" });
    await page.locator('input[name="customer"]').fill("Clienta Calendario");
    if ((await calendar.count()) + (await google.count()) + (await share.count()) > 0) throw new Error("Ofrece calendario o compartir antes de confirmar");
    await page.locator('input[name="phone"]').fill("11 2345 6789");
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await page.getByText("Reserva confirmada").waitFor();

    const business = businesses.find((b) => b.slug === "glowesthetic");
    const service = business.categories.flatMap((c) => c.services).find((s) => s.id === 101);
    const staff = business.staff.find((s) => s.id === 1);
    const [download] = await Promise.all([page.waitForEvent("download"), calendar.click()]);
    if (download.suggestedFilename() !== `turno-glowesthetic-${date}.ics`) throw new Error(`Nombre del archivo: ${download.suggestedFilename()}`);
    const raw = fs.readFileSync(await download.path(), "utf8");
    if (raw.split("\n").some((line) => line && !line.endsWith("\r"))) throw new Error("Las líneas del .ics tienen que terminar en CRLF");
    if (raw.split("\r\n").some((line) => Buffer.byteLength(line) > 75)) throw new Error("Hay líneas de más de 75 bytes");
    const ics = raw.replaceAll("\r\n ", ""); // une las líneas cortadas
    const hours = Number(service.duration.match(/(\d+)\s*h/)?.[1] ?? 0);
    const minutes = Number(service.duration.match(/(\d+)\s*min/)?.[1] ?? 0);
    const end = 10 * 60 + hours * 60 + minutes;
    const hhmm = `${String(Math.floor(end / 60)).padStart(2, "0")}${String(end % 60).padStart(2, "0")}`;
    for (const line of ["BEGIN:VCALENDAR", "BEGIN:VEVENT", "TZID:America/Argentina/Buenos_Aires", "TRIGGER:-PT1H",
      `DTSTART;TZID=America/Argentina/Buenos_Aires:${compact}T100000`, `DTEND;TZID=America/Argentina/Buenos_Aires:${compact}T${hhmm}00`,
      `SUMMARY:${service.name} en ${business.name}`, `LOCATION:${business.name}\\, ${business.city}`,
      "BEGIN:VALARM", "TRIGGER:-PT1H", "END:VALARM", "END:VEVENT", "END:VCALENDAR"]) {
      if (!ics.split("\r\n").includes(line)) throw new Error(`Al .ics le falta "${line}":\n${ics}`);
    }
    if (!/^DTSTAMP:\d{8}T\d{6}Z\r$/m.test(ics)) throw new Error("Falta DTSTAMP");
    // DTSTAMP es la hora actual y puede contener "2345" de casualidad: no se mira.
    const content = ics.replace(/^DTSTAMP:.*$/m, "");
    if (content.includes("Clienta Calendario") || content.includes("2345")) throw new Error("El .ics lleva datos personales");

    // Google Calendar: mismos datos y misma zona horaria, sin datos personales
    const g = new URL(await google.getAttribute("href"));
    if (g.origin !== "https://calendar.google.com" || g.pathname !== "/calendar/render" || g.searchParams.get("action") !== "TEMPLATE") throw new Error(`Link de Google Calendar: ${g.href}`);
    if (g.searchParams.get("text") !== `${service.name} en ${business.name}`) throw new Error(`Título de Google: ${g.searchParams.get("text")}`);
    if (g.searchParams.get("dates") !== `${compact}T100000/${compact}T${hhmm}00`) throw new Error(`Fechas de Google: ${g.searchParams.get("dates")}`);
    if (g.searchParams.get("ctz") !== "America/Argentina/Buenos_Aires") throw new Error(`Zona de Google: ${g.searchParams.get("ctz")}`);
    if (!g.searchParams.get("location").includes(business.name) || !g.searchParams.get("details").includes(staff.name)) throw new Error("A Google le faltan el lugar o el profesional");
    if (g.href.includes("Clienta") || g.href.includes("2345")) throw new Error("El link de Google lleva datos personales");
    await assertFits(page);

    const url = new URL(await share.getAttribute("href"));
    if (url.origin !== "https://wa.me" || url.pathname !== "/") throw new Error(`Link para compartir: ${url.href}`);
    const text = url.searchParams.get("text");
    for (const expected of [business.name, business.city, service.name, staff.name, formatDateLong(date).toLowerCase(), "a las 10:00", "Pendiente"]) {
      if (!text.includes(expected)) throw new Error(`El resumen para compartir no dice "${expected}": ${text}`);
    }
    if (text.includes("Clienta Calendario") || text.includes("2345")) throw new Error("El resumen lleva datos personales");

    // Un turno que pasa la medianoche y un texto con comas, punto y coma y barra
    const late = buildIcs({ business: "A; B, C \\ D", city: "X", service: "S", staff: "P", date: "2026-12-31", time: "23:30", duration: "1 h 15 min" }, "u");
    for (const line of ["DTSTART;TZID=America/Argentina/Buenos_Aires:20261231T233000", "DTEND;TZID=America/Argentina/Buenos_Aires:20270101T004500", "LOCATION:A\\; B\\, C \\\\ D\\, X"]) {
      if (!late.includes(`${line}\r\n`)) throw new Error(`buildIcs: falta "${line}":\n${late}`);
    }
    const placed = buildIcs({ business: "A", city: "X", address: "Calle 1", service: "S", staff: "P", date: "2026-12-31", time: "10:00", duration: "45 min" }, "u");
    if (!placed.includes("LOCATION:A\\, Calle 1\\, X\r\n")) throw new Error(`buildIcs sin dirección:\n${placed}`);
    await assertFits(page);
  }, { timezoneId: "Asia/Tokyo" });

  await check(browser, "Reserva en 390px: paso actual con barra de progreso, resumen fijo abajo y botón siempre a la vista", async (page) => {
    const service = businesses.find((b) => b.slug === "glowesthetic").categories[0].services[0];
    const bar = page.getByTestId("booking-bar");
    // En cada paso, sin bajar: el avance se ve y la barra (con servicio, precio y botón) está pegada abajo.
    const step = async (number, label, button, detail) => {
      await page.locator('[aria-current="step"]', { hasText: `${number}. ${label}` }).waitFor();
      const progress = page.getByRole("progressbar", { name: "Avance de la reserva" });
      if ((await progress.getAttribute("aria-valuenow")) !== String(number)) throw new Error(`La barra de progreso no marca el paso ${number}`);
      const filled = await progress.evaluate((el) => el.firstElementChild.getBoundingClientRect().width / el.getBoundingClientRect().width);
      if (Math.abs(filled - number / 3) > 0.02) throw new Error(`Paso ${number}: la barra está llena al ${Math.round(filled * 100)}%`);
      await bar.getByRole(button.role, { name: button.name }).waitFor();
      const text = await bar.innerText();
      const minutes = Number(service.duration.match(/(\d+)\s*h/)?.[1] ?? 0) * 60 + Number(service.duration.match(/(\d+)\s*min/)?.[1] ?? 0);
      if ((await page.getByTestId("step-count").innerText()).trim() !== `${number}/3`) throw new Error(`Falta el indicador ${number}/3`);
      for (const expected of [service.name, formatPrice(service.price), `1 servicio · ${minutes} min`, detail]) {
        if (!text.includes(expected)) throw new Error(`Paso ${number}: el resumen no dice "${expected}": ${text}`);
      }
      // El calendario y los horarios llegan después: se mide con la pantalla completa
      if (new URL(page.url()).searchParams.has("staffId") && !page.url().includes("confirmation")) {
        await page.getByTestId("booking-calendar").waitFor();
        if (new URL(page.url()).searchParams.has("date")) await page.locator('a[href*="time="]').first().waitFor();
      }
      const height = page.viewportSize().height;
      for (const y of [0, 100000]) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
        const box = await bar.boundingBox();
        const navTop = (await page.getByTestId("site-nav").boundingBox()).y; // debajo está Inicio y WhatsApp
        if (Math.abs(box.y + box.height - navTop) > 1 || box.height > height * 0.35) throw new Error(`Paso ${number}: la barra no está fija abajo (${Math.round(box.y)}+${Math.round(box.height)} de ${height})`);
      }
      // Al final de la pantalla la barra no tapa nada de lo anterior
      const covered = await page.evaluate(() => {
        const barEl = document.querySelector('[data-testid="booking-bar"]');
        const top = barEl.getBoundingClientRect().top;
        return [...document.querySelectorAll("main a, main button, main input")]
          .filter((el) => !barEl.contains(el) && el.getClientRects().length && el.getBoundingClientRect().bottom > top + 1)
          .map((el) => el.textContent.trim() || el.name);
      });
      if (covered.length) throw new Error(`Paso ${number}: la barra tapa ${covered.join(", ")}`);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await assertFits(page);
    };
    await go(page, `/site/glowesthetic/booking?serviceId=${service.id}`);
    await step(2, "Día y hora", { role: "link", name: "Elegir profesional" }, "Falta elegir profesional");
    await page.locator('a[href*="staffId="]').first().click();
    await page.waitForURL("**staffId=*");
    await step(2, "Día y hora", { role: "button", name: "Elegí fecha y horario" }, "falta el día");
    if (!(await bar.getByRole("button", { name: "Elegí fecha y horario" }).isDisabled())) throw new Error("Sin fecha ni horario el botón de abajo no está desactivado");
    if ((await page.getByRole("button", { name: "Continuar" }).count()) !== 0) throw new Error("Hay un botón 'Continuar' en el medio de la pantalla");
    await typeBookingDate(page, isoDay(4));
    await page.waitForURL("**date=*");
    await step(2, "Día y hora", { role: "button", name: "Elegí fecha y horario" }, "falta el horario");
    await page.locator('a[href*="time="]').first().click();
    await page.waitForURL("**time=*");
    const time = new URL(page.url()).searchParams.get("time");
    await step(2, "Día y hora", { role: "link", name: "Continuar" }, `${formatDateShort(isoDay(4))} · ${time}`);
    if ((await page.getByRole("link", { name: "Continuar" }).filter({ visible: true }).count()) !== 1) throw new Error("Hay más de un 'Continuar' a la vista");
    await bar.getByRole("link", { name: "Continuar" }).click();
    await page.waitForURL("**/confirmation*");
    await step(3, "Tus datos", { role: "button", name: "Confirmar reserva" }, `${formatDateShort(isoDay(4))} · ${time}`);
    // El aviso de error aparece en la barra, a la vista
    await bar.getByRole("button", { name: "Confirmar reserva" }).click();
    await bar.getByTestId("booking-error").waitFor();
    // En pantallas grandes no hay barra fija: el botón está en su lugar
    await page.setViewportSize(VIEWPORTS[1]);
    if ((await bar.evaluate((el) => getComputedStyle(el).position)) !== "static") throw new Error("En compu la barra queda fija");
    if (await page.getByTestId("booking-bar-summary").isVisible()) throw new Error("En compu se repite el resumen");
    await go(page, `/site/glowesthetic/booking?serviceId=${service.id}&staffId=${service.staffIds[0]}&date=${isoDay(4)}&time=${time}`);
    await page.getByRole("link", { name: "Continuar" }).filter({ visible: true }).waitFor();
    if (await page.getByTestId("booking-bar").isVisible()) throw new Error("En compu se ve la barra del celular");
  }, { session: null });

  await check(browser, "Reserva paso 2 en 390x844: elegir profesional, día y horario no sube la pantalla y hay un solo Continuar al final", async (page) => {
    const service = businesses.find((b) => b.slug === "glowesthetic").categories[0].services[0];
    await go(page, `/site/glowesthetic/booking?serviceId=${service.id}`);
    // Los tres pasos a la misma altura
    const tops = await page.getByTestId("booking-steps").locator("li").evaluateAll((items) => items.map((li) => Math.round(li.getBoundingClientRect().top)));
    if (new Set(tops).size !== 1) throw new Error(`Los pasos no están alineados: ${tops.join(", ")}`);
    const scrollY = () => page.evaluate(() => window.scrollY);
    const staff = page.locator(`a[href*="staffId=${service.staffIds[0]}"]`).first();
    await staff.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy({ top: 40, behavior: "instant" }));
    const before = await scrollY();
    if (before < 40) throw new Error("La pantalla no bajó para probar");
    await staff.click();
    await page.waitForURL("**staffId=*");
    await page.getByTestId("booking-calendar").waitFor();
    if ((await scrollY()) === 0) throw new Error("Elegir profesional subió la pantalla arriba de todo");
    // Sin "Continuar" en el medio: el campo de fecha queda plegado
    if ((await page.getByRole("button", { name: "Continuar" }).count()) !== 0) throw new Error("Sigue el 'Continuar' en el medio");
    if (await page.getByLabel("Fecha del turno").isVisible()) throw new Error("'Escribir la fecha' no está plegado");
    const day = page.locator('[data-testid="booking-calendar"] a[data-date]').nth(1);
    await day.scrollIntoViewIfNeeded();
    await day.click();
    await page.waitForURL("**date=*");
    await page.locator('a[href*="time="]').first().waitFor();
    // Se desplaza solo hasta los horarios (con animación suave)
    await page.waitForFunction(() => {
      const top = document.getElementById("horarios")?.getBoundingClientRect().top ?? -1;
      return top >= 0 && top < window.innerHeight / 2;
    }, null, { timeout: 5000 });
    if ((await scrollY()) === 0) throw new Error("Elegir el día subió la pantalla arriba de todo");
    await page.locator('a[href*="time="]').nth(1).click();
    await page.waitForURL("**time=*");
    await page.getByTestId("booking-review").waitFor();
    await page.waitForFunction(() => {
      const top = document.getElementById("resumen")?.getBoundingClientRect().top ?? -1;
      return top >= 0 && top < window.innerHeight;
    }, null, { timeout: 5000 });
    if ((await scrollY()) === 0) throw new Error("Elegir el horario subió la pantalla arriba de todo");
    const next = page.getByRole("link", { name: "Continuar" }).filter({ visible: true });
    if ((await next.count()) !== 1) throw new Error("Tiene que haber un solo 'Continuar' a la vista");
    if (!(await page.getByTestId("booking-bar").getByRole("link", { name: "Continuar" }).isVisible())) throw new Error("El 'Continuar' no está en la barra de abajo");
  }, { session: null, viewport: { width: 390, height: 844 } });

  await check(browser, "Listas vacías del sitio: el buscador de servicios y un día sin horarios ofrecen cómo seguir", async (page) => {
    await go(page, "/site/glowesthetic/services");
    await page.waitForLoadState("networkidle");
    const total = await page.locator("article").count();
    await page.getByRole("searchbox", { name: "Buscar servicio" }).fill("zzz nada");
    await page.getByText("No encontramos servicios").waitFor();
    await page.getByRole("button", { name: "Ver todos los servicios" }).click();
    await page.waitForFunction((count) => document.querySelectorAll("article").length === count, total);
    // Todo el día de Sofía ocupado
    await addAppointments(["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"].map((time) => ({ customer: "Día lleno", date: isoDay(13), time })));
    await go(page, `/site/glowesthetic/booking?serviceId=101&staffId=1&date=${isoDay(13)}`);
    await page.getByText("No quedan horarios disponibles ese día").waitFor();
    if ((await page.getByRole("link", { name: "Elegir otra fecha" }).getAttribute("href")) !== "#fecha") throw new Error("'Elegir otra fecha' no lleva a la fecha");
    // Y se ofrece el próximo día con lugar
    const nextHref = await page.getByTestId("next-day").getAttribute("href");
    if (!nextHref.includes(`date=${isoDay(14)}`)) throw new Error(`El próximo día con lugar debería ser ${isoDay(14)}: ${nextHref}`);
    await page.getByTestId("next-day").click();
    await page.waitForURL(`**date=${isoDay(14)}`);
    await page.locator('a[href*="time="]').first().waitFor();
    await assertFits(page);
  }, { session: null });

  await check(browser, "Reserva sin nombre ni teléfono no se guarda y avisa", async (page) => {
    await reservar(page, { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(5), time: "09:00" });
    await page.getByText("Escribí tu nombre").waitFor();
    if ((await page.getByText("Reserva confirmada").count()) > 0) throw new Error("Confirmó una reserva sin datos");
  });

  await check(browser, "Reserva con entradas hostiles: nombres con etiquetas, larguísimos o teléfonos con letras se rechazan; comillas y emojis se muestran como texto", async (page) => {
    const dialogs = [];
    page.on("dialog", (dialog) => { dialogs.push(dialog.message()); dialog.dismiss(); });
    const slot = { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(12), time: "09:00" };
    const name = page.locator('input[name="customer"]');
    const phone = page.locator('input[name="phone"]');
    const confirm = page.getByRole("button", { name: "Confirmar reserva" });
    await reservar(page, { ...slot, name: "<script>alert(1)</script>", phone: "11 2345 6789" });
    await page.getByText(/Escribí tu nombre sin los signos/).first().waitFor();
    await name.fill("<img src=x onerror=alert(2)>");
    await confirm.click();
    await page.getByText(/Escribí tu nombre sin los signos/).first().waitFor();
    // El campo corta en 80; si algo lo salteara, el aviso de la regla también existe
    if ((await name.getAttribute("maxlength")) !== "80") throw new Error("El nombre no tiene largo máximo");
    await name.fill("Ñ".repeat(200));
    if ((await name.inputValue()).length > 80) throw new Error("El campo del nombre acepta más de 80 letras");
    await name.evaluate((el) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, "Ñ".repeat(200));
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await confirm.click();
    await page.getByText(/Escribí tu nombre con hasta 80 letras/).first().waitFor();
    await name.fill("Clienta Válida");
    for (const bad of ["abc12345678", "11 2345 6789 ext 5", "1".repeat(40), "<b>1123456789</b>"]) {
      await phone.fill(bad);
      await confirm.click();
      await page.getByText(/Escribí un teléfono válido/).first().waitFor();
    }
    if ((await page.getByText("Reserva confirmada").count()) > 0) throw new Error("Confirmó una reserva con datos hostiles");
    // Comillas, ampersand y emojis son texto común: se guardan y se muestran tal cual, sin interpretarse
    const hostile = `Ana "Pepa" O'Brien & Co 😀`;
    await name.fill(hostile);
    await phone.fill("+54 9 11 2345-6789");
    await confirm.click();
    await page.getByText("Reserva confirmada").waitFor();
    if (!(await page.getByText(hostile, { exact: true }).count())) throw new Error("El nombre con comillas y emojis no se muestra tal cual");
    if (await page.locator("main script, main img[src='x']").count()) throw new Error("Se coló una etiqueta en la página");
    if (dialogs.length) throw new Error(`Se ejecutó código de la entrada: ${dialogs.join(", ")}`);
  });

  await check(browser, "Freno contra spam: el campo trampa lleno se rechaza, no se confirma antes de 3 segundos y el campo no se ve ni se alcanza con Tab", async (page) => {
    const slot = { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(15), time: "09:00", name: "Clienta Real", phone: "11 3456 7890" };
    await go(page, `/site/${slot.slug}/booking/confirmation?serviceId=101&staffId=1&date=${slot.date}&time=${slot.time}`);
    const trap = page.locator('input[name="website"]');
    if ((await trap.count()) !== 1) throw new Error("Falta el campo trampa");
    const box = await trap.boundingBox();
    if (box && box.x > -1000 && box.x < 2000 && box.y > -1000 && box.y < 5000 && box.x + box.width > 0) throw new Error(`El campo trampa se ve en pantalla (${Math.round(box.x)}, ${Math.round(box.y)})`);
    if ((await trap.getAttribute("tabindex")) !== "-1" || (await trap.evaluate((el) => el.closest("[aria-hidden='true']") !== null)) !== true) throw new Error("El campo trampa se alcanza con Tab o con lector de pantalla");
    await page.locator('input[name="customer"]').fill(slot.name);
    await page.locator('input[name="phone"]').fill(slot.phone);
    await trap.evaluate((el) => { el.value = "http://spam.example"; });
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await page.getByText("No pudimos enviar tu reserva").waitFor();
    if ((await page.getByText("Reserva confirmada").count()) > 0) throw new Error("Confirmó con el campo trampa lleno");
    // Una persona de verdad (campo vacío) confirma tocando rápido, pero no antes de 3 segundos desde que abrió el formulario
    await trap.evaluate((el) => { el.value = ""; });
    await page.goto(BASE + `/site/${slot.slug}/booking/confirmation?serviceId=101&staffId=1&date=${slot.date}&time=${slot.time}`, { waitUntil: "load" });
    const opened = Date.now();
    // Con la máquina cargada, `load` llega antes de que el formulario responda: un toque ahí se perdía.
    await page.waitForLoadState("networkidle");
    await page.locator('input[name="customer"]').fill(slot.name);
    await page.locator('input[name="phone"]').fill(slot.phone);
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await page.getByText("Reserva confirmada").waitFor({ timeout: 15000 });
    const elapsed = Date.now() - opened;
    if (elapsed < 2800) throw new Error(`Confirmó a los ${elapsed} ms: se esperaban al menos 3000`);
  });

  await check(browser, "Freno contra spam: 3 reservas por teléfono y día, la cuarta avisa y no se guarda; otro teléfono sigue pudiendo", async (page) => {
    const phone = "11 4567 8901";
    const times = ["09:00", "10:30", "12:00"];
    for (const time of times) {
      await reservar(page, { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(14), time, name: "Clienta Frecuente", phone });
      await page.getByText("Reserva confirmada").waitFor({ timeout: 15000 });
    }
    await reservar(page, { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(14), time: "13:30", name: "Clienta Frecuente", phone: "(11) 4567-8901" });
    await page.getByText(/Ya hiciste 3 reservas hoy con este teléfono/).waitFor();
    if ((await page.getByText("Reserva confirmada").count()) > 0) throw new Error("Guardó la cuarta reserva");
    // Otro teléfono, mismo navegador: pasa
    await page.locator('input[name="phone"]').fill("11 5678 9012");
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await page.getByText("Reserva confirmada").waitFor({ timeout: 15000 });
  });

  await check(browser, "Reserva con fecha pasada: lo explica y no ofrece horarios", async (page) => {
    await go(page, `/site/glowesthetic/booking?serviceId=101&staffId=1&date=${isoDay(-3)}`);
    await page.getByTestId("past-date").waitFor();
    if ((await page.locator('a[href*="time="]').count()) > 0) throw new Error("Ofrece horarios de un día que ya pasó");
    await assertFits(page);
  });

  await check(browser, "Reserva en un horario ya tomado es rechazada y ofrece horarios cercanos (3 del mismo día y el próximo día con lugar)", async (page) => {
    const slot = { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(6), time: "09:00", name: "Primera Clienta", phone: "11 2222 3333" };
    await reservar(page, slot);
    await page.getByText("Reserva confirmada").waitFor();
    await reservar(page, { ...slot, name: "Segunda Clienta" });
    await page.getByTestId("booking-error").waitFor();
    if (!(await page.getByTestId("booking-error").innerText()).includes("ya no está")) throw new Error("No explicó que el horario ya no está");
    const box = page.getByTestId("suggestions");
    await box.waitFor();
    if (!/Ese horario ya no está\. Probá con:/.test(await box.innerText())) throw new Error("Falta 'Ese horario ya no está. Probá con:'");
    // Servicio de 1 h: ocupado 09:00–10:00, así que lo más cerca es 10:00, 10:30 y 11:00
    const near = await box.getByRole("button").allInnerTexts();
    if (near.join() !== "10:00,10:30,11:00") throw new Error(`Cercanos: ${near.join()}`);
    const nextHref = await box.getByTestId("suggest-next-day").getAttribute("href");
    if (!nextHref.includes(`date=${isoDay(7)}`)) throw new Error(`Próximo día: ${nextHref}`);
    // Se elige uno y se confirma sin volver a escribir los datos
    await box.getByRole("button", { name: "10:30" }).click();
    if (new URL(page.url()).searchParams.get("time") !== "10:30") throw new Error("La dirección no tomó el horario nuevo");
    if ((await page.locator('input[name="customer"]').inputValue()) !== "Segunda Clienta") throw new Error("Se perdió lo escrito");
    if ((await page.getByTestId("suggestions").count()) !== 0) throw new Error("Las sugerencias siguen visibles");
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await page.getByText("Reserva confirmada").waitFor({ timeout: 15000 });
    if (!/10:30/.test(await page.getByTestId("booking-summary").innerText())) throw new Error("El resumen no muestra 10:30");
  });

  await check(browser, "Reserva: calendario mensual con el día completo sin enlace, marca de pocos lugares, flechas y cambio de mes", async (page) => {
    // Día 13 completo y día 14 con pocos lugares (turnos de Sofía)
    await addAppointments([
      ...["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"].map((time) => ({ customer: "Día lleno", date: isoDay(13), time })),
      ...["09:00", "10:30", "12:00", "13:30", "15:00"].map((time) => ({ customer: "Casi lleno", date: isoDay(14), time })),
    ]);
    await go(page, `/site/glowesthetic/booking?serviceId=101&staffId=1&mes=${isoDay(13).slice(0, 7)}`);
    const calendar = page.getByTestId("booking-calendar");
    const full = calendar.locator(`[data-date="${isoDay(13)}"]`);
    await full.waitFor();
    if ((await full.getAttribute("data-state")) !== "full" || (await full.evaluate((el) => el.tagName)) !== "SPAN") throw new Error("El día completo se puede elegir");
    if (!(await full.textContent()).includes("completo")) throw new Error("No se entiende por qué no se puede elegir");
    await calendar.getByText("Tachado: el día está completo").waitFor();
    await assertFits(page);
    await go(page, `/site/glowesthetic/booking?serviceId=101&staffId=1&mes=${isoDay(14).slice(0, 7)}`);
    await until(() => calendar.locator(`[data-date="${isoDay(14)}"]`).getAttribute("data-state"), "few", "El día 14 no se marca con pocos lugares");
    await go(page, `/site/glowesthetic/booking?serviceId=101&staffId=1&mes=${isoDay(0).slice(0, 7)}`);
    const days = calendar.locator("a[data-day]");
    await days.first().focus();
    await page.waitForLoadState("networkidle");
    if ((await days.count()) > 1) {
      // Las flechas responden recién cuando la pantalla terminó de activarse: se repite hasta que avance
      const second = await days.nth(1).getAttribute("data-date");
      await until(async () => {
        await days.first().focus();
        await page.keyboard.press("ArrowRight");
        return page.evaluate(() => document.activeElement?.getAttribute("data-date"));
      }, second, "La flecha no avanza un día");
    }
    await calendar.getByRole("link", { name: "Mes siguiente" }).click();
    await page.waitForURL("**mes=*");
    await calendar.getByRole("link", { name: "Mes anterior" }).waitFor();
    await calendar.locator("a[data-day]").first().click();
    await page.waitForURL("**date=*");
    await page.locator('a[href*="time="]').first().waitFor();
    await assertFits(page);
  }, { session: null });

  await check(browser, "Reserva: si el horario elegido se ocupó mientras tanto, la pantalla de horarios avisa 'Ese horario ya no está' con los 3 más cercanos", async (page) => {
    await go(page, `/site/glowesthetic/booking?serviceId=101&staffId=1&date=${isoDay(8)}&time=09:00`);
    const alert = page.getByTestId("slot-gone");
    await alert.waitFor();
    const near = await alert.getByRole("link").allInnerTexts();
    if (near.join() !== "10:00,10:30,11:00") throw new Error(`Cercanos: ${near.join()}`);
    await alert.getByRole("link", { name: "10:30" }).click();
    await page.waitForURL("**time=10:30");
    if ((await page.getByTestId("slot-gone").count()) !== 0) throw new Error("Sigue avisando con un horario libre");
  }, { session: null, data: [{ customer: "Ocupa 9", service_id: 101, staff_id: 1, date: isoDay(8), time: "09:00" }] });

  await check(browser, "Reserva del sitio aparece en el panel de Glow con su teléfono, y no se mezcla con otros negocios", async (page) => {
    await reservar(page, { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(0), time: "16:00", name: "Clienta Panel QA", phone: "11 5555 0000" });
    await page.getByText("Reserva confirmada").waitFor();
    await reservar(page, { slug: "manos-de-seda", serviceId: 101, staffId: 1, date: isoDay(0), time: "11:00", name: "Clienta Otro Negocio", phone: "11 6666 0000" });
    await page.getByText("Reserva confirmada").waitFor();
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Clienta Panel QA").first().waitFor();
    await page.getByText("Tel: +5491155550000").waitFor();
    if ((await page.getByText("Clienta Otro Negocio").count()) > 0) throw new Error("El panel de Glow muestra un turno de otro negocio");
  });

  await check(browser, "Sitio: un negocio que no existe muestra 'Negocio no encontrado'", async (page) => {
    const res = await go(page, "/site/no-existe");
    if (res.status() !== 404) throw new Error(`Devolvió ${res.status()} en vez de 404`);
    await page.getByText("Negocio no encontrado").waitFor();
  });

  section("Sitio del negocio con datos de la base");
  const glow = businesses.find((b) => b.slug === "glowesthetic");
  const glowMap = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${glow.name}, ${glow.zona ?? glow.city}`)}`;

  await check(browser, "Sitio con datos de la base: muestra descripción, WhatsApp, dirección y color del dueño", async (page) => {
    await patchMock("businesses", 1, {
      description: "  Descripción de QA escrita por la dueña  ",
      whatsapp: "11 5555-0101",
      address: "Av. Corrientes 1234",
      accent: "oceano",
    });
    const site = await readGlowSite(page);
    if (site.description !== "Descripción de QA escrita por la dueña") throw new Error(`Descripción: ${site.description}`);
    if (!site.metaDescription?.includes("Descripción de QA escrita por la dueña")) throw new Error(`Datos para buscadores: ${site.metaDescription}`);
    if (site.accent !== "#1d4ed8") throw new Error(`Color: ${site.accent}`);
    if (site.whatsapp.length !== 2 || site.whatsapp.some((n) => n !== "5491155550101")) throw new Error(`WhatsApp: ${site.whatsapp}`);
    if (!site.visit.includes("Av. Corrientes 1234")) throw new Error("No muestra la dirección");
    const wanted = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Av. Corrientes 1234, " + (glow.zona ?? glow.city))}`;
    if (site.map !== wanted) throw new Error(`Mapa: ${site.map}`);
    // El color también llega a los servicios y a la reserva
    await go(page, "/site/glowesthetic/services");
    await page.locator('[aria-current="step"]').waitFor();
    await expectAccentColor(page.getByTestId("business-theme"), "#1d4ed8");
    // Y a la tarjeta para compartir
    const image = await fetch(`${BASE}/site/glowesthetic/opengraph-image`);
    if (image.status !== 200 || !/image\/png/.test(image.headers.get("content-type") || "")) throw new Error("La tarjeta para compartir no se genera");
  });

  await check(browser, "Sitio con campos vacíos (null) en la base: muestra lo del archivo", async (page) => {
    await patchMock("businesses", 1, { description: null, whatsapp: null, address: null, accent: null });
    const site = await readGlowSite(page);
    if (site.description !== glow.description) throw new Error(`Descripción: ${site.description}`);
    if (site.accent !== glow.accent.main) throw new Error(`Color: ${site.accent}`);
    if (site.whatsapp.join() !== "5491100000001,5491100000001") throw new Error(`WhatsApp: ${site.whatsapp}`);
    if (site.map !== glowMap) throw new Error(`Mapa: ${site.map}`);
  });

  await check(browser, "Sitio con texto vacío en la base: descripción del archivo, y sin WhatsApp ni dirección", async (page) => {
    await patchMock("businesses", 1, { description: "   ", whatsapp: "", address: "" });
    const site = await readGlowSite(page);
    if (site.description !== glow.description) throw new Error(`La descripción vacía no usó la del archivo: ${site.description}`);
    if (site.whatsapp.length !== 0) throw new Error("Sigue mostrando WhatsApp aunque el dueño lo borró");
    if (site.map !== glowMap) throw new Error(`Mapa: ${site.map}`);
    if ((await page.getByTestId("business-contact").count()) !== 0) throw new Error("Muestra el bloque de contacto sin ningún medio");
  });

  await check(browser, "Sitio con valores inválidos en la base: ignora el color, el teléfono y el horario que no sirven", async (page) => {
    // Teléfono que no sirve (se oculta), color fuera de la lista (archivo), fin anterior al inicio (archivo)
    await patchMock("businesses", 1, { whatsapp: "abc", accent: "violeta", description: "x".repeat(501) });
    await patchMock("staff", 1, { start_hour: "17:00", end_hour: "09:00" });
    await patchMock("staff", 2, { start_hour: "nada", end_hour: "19:00" });
    const site = await readGlowSite(page);
    if (site.whatsapp.length !== 0) throw new Error("Muestra un teléfono que no sirve");
    if (site.accent !== glow.accent.main) throw new Error(`Color: ${site.accent}`);
    if (site.description !== glow.description) throw new Error("Usó una descripción de más de 500 letras");
    for (const member of glow.staff) {
      const { start, end } = member.workingHours;
      if (!site.visit.includes(`${start} a ${end}`)) throw new Error(`Horario de ${member.name}: se esperaba ${start} a ${end}`);
    }
  });

  await check(browser, "Reserva con horarios de la base: ofrece los horarios que cargó el dueño (también en formato 09:00:00)", async (page) => {
    await patchMock("staff", 1, { start_hour: "10:00:00", end_hour: "17:00:00" });
    await go(page, "/site/glowesthetic?tab=info");
    await page.getByTestId("business-visit").getByText("10:00 a 17:00").waitFor();
    await go(page, `/site/glowesthetic/booking?serviceId=101&staffId=1&date=${isoDay(5)}`);
    await page.locator('a[href*="time="]').first().waitFor();
    const times = await page.locator('a[href*="time="]').evaluateAll((els) => els.map((e) => new URL(e.href).searchParams.get("time")));
    if (times[0] !== "10:00") throw new Error(`El primer horario es ${times[0]} y se esperaba 10:00`);
    if (times.some((time) => time >= "17:00")) throw new Error(`Ofrece horarios fuera del turno: ${times.join(", ")}`);
    // El horario de Camila (otra fila, sin cambios) sigue igual
    await go(page, "/site/glowesthetic?tab=info");
    await page.getByTestId("business-visit").getByText("10:00 a 19:00").waitFor();
  });

  section("Errores y base");
  for (const viewport of VIEWPORTS) {
    await check(browser, `Errores: dirección inexistente en ${viewport.width}px: página amigable con link al inicio`, async (page) => {
      for (const route of ["/esta-pagina-no-existe", "/dashboard/no-existe", "/site/glowesthetic/otra-cosa"]) {
        const res = await go(page, route);
        if (res.status() !== 404) throw new Error(`${route} devolvió ${res.status()} en vez de 404`);
        await page.getByRole("heading", { level: 1, name: "No encontramos esa página" }).waitFor();
        if ((await page.getByText("This page could not be found").count()) > 0) throw new Error("Muestra la página en inglés de Next");
        await assertFits(page);
      }
      await page.getByRole("link", { name: "Volver al inicio" }).click();
      await page.waitForURL(BASE + "/");
      await page.locator('a[href^="/site/"]').first().waitFor();
    }, { viewport, expectedErrors: /404/ });
  }

  checkLog();

  await check(browser, "Reseñas: en un turno pasado se pide reseña por WhatsApp y se marca y deshace 'No asistió'; no en futuros ni cancelados", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    const card = (name) => page.getByTestId("appointment-card").filter({ hasText: name });
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    const past = card("Pasada Confirmada");
    const link = past.getByRole("link", { name: "Pedir reseña por WhatsApp" });
    const { text } = readWhatsApp(await link.getAttribute("href"));
    if (!text.includes(`${BASE}/resena/00000000-0000-4000-8000-000000000900`)) throw new Error(`El mensaje no trae el link: ${text}`);
    if (await card("Pasada Cancelada").getByTestId("visit-actions").count()) throw new Error("Un cancelado ofrece reseña");
    await assertFits(page);
    await past.getByRole("button", { name: "No asistió" }).click();
    await past.getByText("No asistió: no se le puede pedir reseña.").waitFor();
    if (await link.count()) throw new Error("Sigue el botón de reseña en un 'No asistió'");
    await until(async () => !!(await dbRows("appointments", "?id=eq.900"))[0].no_show_at, true, "No se guardó no_show_at");
    await past.getByRole("button", { name: "Deshacer" }).click();
    await link.waitFor();
    await until(async () => (await dbRows("appointments", "?id=eq.900"))[0].no_show_at, null, "No se deshizo");
    // El turno de mañana, aunque esté confirmado, todavía no se puede reseñar.
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
    await card("Sofía Ruiz").waitFor();
    if (await page.getByTestId("visit-actions").count()) throw new Error("Un turno futuro ofrece reseña");
  }, { data: [
    { customer: "Pasada Confirmada", customer_phone: "+54 9 11 5555 0000", date: isoDay(-2), time: "10:00" },
    { customer: "Pasada Cancelada", customer_phone: "+54 9 11 5555 0001", date: isoDay(-2), time: "11:00", status: "cancelled" },
  ] });

  await check(browser, "Reseñas con fecha clara: las recientes dicen 'hace X días/semanas' y las de hace un mes o más, la fecha", async (page) => {
    const day = 86400000;
    const res = await fetch(`http://localhost:${MOCK_PORT}/rest/v1/reviews`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify([2, 15, 400].map((days, index) => ({ id: 170 + index, business_id: 1, display_name: `Fecha ${index + 1}.`, rating: 5, comment: `Comentario ${index + 1}`, status: "published", reply: null, created_at: new Date(Date.now() - days * day).toISOString() }))),
    });
    if (!res.ok) throw new Error(`No se pudieron cargar reseñas (${res.status})`);
    const old = fechaDeResena(new Date(Date.now() - 400 * day).toISOString());
    const expected = ["hace 2 días", "hace 2 semanas", old.texto];
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(old.texto)) throw new Error(`La de hace 400 días dice "${old.texto}"`);
    // En el sitio
    await go(page, "/site/glowesthetic?tab=resenas");
    const reviews = page.getByTestId("reviews");
    await reviews.getByText("Fecha 1.").waitFor();
    while (await reviews.getByRole("button", { name: "Ver más" }).count()) await reviews.getByRole("button", { name: "Ver más" }).click();
    const dates = reviews.getByTestId("review-date");
    await until(() => dates.count(), 3, "No se ven las 3 fechas");
    const texts = (await dates.allInnerTexts()).map((text) => text.trim());
    if (JSON.stringify(texts) !== JSON.stringify(expected)) throw new Error(`Sitio: ${texts.join(", ")} (se esperaba ${expected.join(", ")})`);
    if ((await dates.last().getAttribute("dateTime")) !== old.dia || (await dates.last().getAttribute("title")) !== old.completa) throw new Error("La fecha no tiene dateTime y title con la fecha completa");
    // En el panel
    await go(page, "/dashboard/glowesthetic");
    await page.getByRole("tab", { name: "Mi página" }).click();
    const owner = page.getByTestId("owner-reviews").getByTestId("review-date");
    await until(() => owner.count(), 3, "El panel no muestra las 3 fechas");
    const ownerTexts = (await owner.allInnerTexts()).map((text) => text.trim());
    for (const text of expected) if (!ownerTexts.includes(text)) throw new Error(`Panel: falta "${text}" (${ownerTexts.join(", ")})`);
  });

  await check(browser, "Panel 'Hoy' en 390px: el filtro de equipo se lee entero y las 4 tarjetas de números tienen el mismo diseño", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    const select = page.getByLabel("Filtrar por profesional");
    await select.waitFor();
    // El texto elegido entra en el selector (descontando el relleno y la flecha)
    const fit = await select.evaluate((el) => {
      const style = getComputedStyle(el);
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const text = ctx.measureText(el.options[el.selectedIndex].text).width;
      return { text: Math.ceil(text), room: Math.floor(el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)) };
    });
    if (fit.text > fit.room) throw new Error(`El filtro de equipo se corta: ${fit.text}px de texto en ${fit.room}px`);
    const cards = await page.locator(".panel-stat").evaluateAll((els) => els.map((el) => {
      const label = el.querySelector(".panel-stat-label").getBoundingClientRect();
      const value = el.querySelector(".panel-stat-value").getBoundingClientRect();
      return { label: el.querySelector(".panel-stat-label").textContent, below: value.top >= label.bottom - 1, left: Math.abs(value.left - label.left) <= 1, size: parseFloat(getComputedStyle(el.querySelector(".panel-stat-value")).fontSize) };
    }));
    if (cards.length !== 4) throw new Error(`Hay ${cards.length} tarjetas de números`);
    const odd = cards.filter((card) => !card.below || !card.left);
    if (odd.length) throw new Error(`El número no queda abajo del título en: ${odd.map((card) => card.label).join(", ")}`);
    if (new Set(cards.map((card) => card.size)).size !== 1) throw new Error("Los números no tienen el mismo tamaño");
    if (cards[0].size < 20) throw new Error(`Número chico: ${cards[0].size}px`);
    await assertFits(page);
  });

  await check(browser, "Reseñas en el panel: filtrar, responder con vista previa y reportar; no hay borrar ni editar", async (page) => {
    await addReviews(1, [5, 2]);
    await patchMock("reviews", 100, { reply: "¡Gracias!" });
    await go(page, "/dashboard/glowesthetic");
    await page.getByRole("tab", { name: "Mi página" }).click();
    const section = page.getByTestId("owner-reviews");
    await section.getByText("No se pueden borrar ni editar").waitFor();
    const items = section.getByTestId("owner-review");
    await until(() => items.count(), 2, "No se ven las dos reseñas");
    await section.getByRole("button", { name: "Sin responder (1)" }).click();
    await until(() => items.count(), 1, "El filtro no deja solo la pendiente");
    const item = items.first();
    if (await item.getByRole("button", { name: /Borrar|Eliminar|Editar|Ocultar/ }).count()) throw new Error("Ofrece borrar o editar");
    await item.getByRole("button", { name: "Reportar" }).click();
    await item.getByLabel("Motivo del reporte").fill("Habla de otro local");
    await assertFits(page);
    await item.getByRole("button", { name: "Enviar reporte" }).click();
    await item.getByText("Reporte enviado").waitFor();
    await until(async () => (await dbRows("review_reports"))[0]?.reason, "Habla de otro local", "No se guardó el reporte");
    await item.getByRole("button", { name: "Responder" }).click();
    await item.getByLabel("Tu respuesta (la ve cualquiera)").fill("Gracias por contarnos.");
    await item.getByTestId("reply-preview").getByText("Gracias por contarnos.").waitFor();
    await item.getByRole("button", { name: "Publicar respuesta" }).click();
    await section.getByText("Respondiste todas las reseñas.").waitFor();
    await until(async () => (await dbRows("reviews", "?id=eq.101"))[0].reply, "Gracias por contarnos.", "No se guardó la respuesta");
  });

  await check(browser, "Cerrar turnos: solo lo realizado factura; 'Cerrar el día' lista, marca y se deshace", async (page) => {
    // Como la base real: la columna completed_at existe en todos los turnos.
    for (const row of await dbRows("appointments")) await patchMock("appointments", row.id, { completed_at: null });
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    const card = (name) => page.getByTestId("appointment-card").filter({ hasText: name });
    const revenue = page.locator(".panel-stat").filter({ hasText: "Facturado hoy" });
    const amount = () => revenue.locator("h2").innerText();
    await card("Ayer Uno").getByTestId("appointment-status").getByText("Falta cerrar").waitFor();
    await until(amount, formatPrice(0), "Sin cerrar no debería facturar");
    await revenue.getByText(`Falta cerrar: ${formatPrice(30000)}`).waitFor();
    await assertFits(page);

    await card("Ayer Uno").getByRole("button", { name: "Realizado", exact: true }).click();
    await card("Ayer Uno").getByTestId("appointment-status").getByText("Realizado").waitFor();
    await until(amount, formatPrice(12000), "No sumó el realizado");
    await card("Ayer Uno").getByRole("button", { name: "Deshacer realizado" }).click();
    await until(amount, formatPrice(0), "No se deshizo");

    const closeDay = page.getByTestId("close-day");
    await closeDay.getByRole("button", { name: "Cerrar el día (2)" }).click();
    await closeDay.getByText("Ayer Dos").waitFor();
    await closeDay.getByRole("button", { name: "Sí, marcar realizados" }).click();
    await until(amount, formatPrice(30000), "Cerrar el día no sumó");
    await until(async () => (await dbRows("appointments")).filter((a) => a.completed_at).length, 2, "No se guardó completed_at");
    await closeDay.getByRole("button", { name: "Deshacer el cierre" }).click();
    await until(amount, formatPrice(0), "No se deshizo el cierre");

    await card("Ayer Dos").getByRole("button", { name: "No asistió" }).click();
    await card("Ayer Dos").getByTestId("appointment-status").getByText("No asistió").waitFor();
    await revenue.getByText(`Falta cerrar: ${formatPrice(12000)}`).waitFor();
    await card("Ayer Uno").getByRole("button", { name: "Realizado", exact: true }).click();
    await page.getByRole("tab", { name: "Turnos" }).click();
    await until(() => page.getByTestId("stat-revenue").innerText(), formatPrice(12000), "Las estadísticas no usan lo realizado");
    await page.getByTestId("stat-closing").getByText("Previsto:").waitFor();
    await assertFits(page);
  }, { data: [
    { customer: "Ayer Uno", date: isoDay(-2), time: "10:00", service_id: 1 },
    { customer: "Ayer Dos", date: isoDay(-2), time: "12:00", service_id: 2 },
  ] });

  // El lunes de la semana pasada, para armar el resumen semanal.
  const lastMonday = -(((new Date().getDay() + 6) % 7) + 7);
  await check(browser, "Cerrar turnos: aviso de turnos por cerrar y resumen de la semana una sola vez", async (page) => {
    // Los de hoy y mañana quedan cerrados: según la hora a la que corra la prueba, contarían o no.
    for (const row of await dbRows("appointments")) await patchMock("appointments", row.id, { completed_at: row.id === 901 ? null : new Date().toISOString() });
    await go(page, "/dashboard/glowesthetic");
    await page.getByTestId("week-summary").getByText(`1 turno realizado, ${formatPrice(12000)} facturados, 1 sin cerrar`).waitFor();
    await assertFits(page);
    const banner = page.getByTestId("to-close");
    await banner.getByText("Tenés 1 turno por cerrar").waitFor();
    await banner.getByRole("button", { name: "Cerrar turnos" }).click();
    await page.getByTestId("close-day").getByRole("button", { name: "Cerrar el día (1)" }).click();
    await page.getByRole("button", { name: "Sí, marcar realizados" }).click();
    await banner.waitFor({ state: "detached" });
    await page.reload({ waitUntil: "load" });
    await page.getByText("Datos reales de Supabase").waitFor();
    if (await page.getByTestId("week-summary").count()) throw new Error("El resumen semanal salió dos veces");
  }, { data: [
    { customer: "Semana Uno", date: isoDay(lastMonday), time: "10:00" },
    { customer: "Semana Dos", date: isoDay(lastMonday + 1), time: "12:00" },
  ] });

  await check(browser, "Turnos protegidos: con reseña no se cambia ni se borra, el deshacer vence a los 30 minutos y lo cerrado se archiva", async (page) => {
    // Como la base real: la columna completed_at existe en todos los turnos.
    for (const row of await dbRows("appointments")) if (row.id < 900) await patchMock("appointments", row.id, { completed_at: null });
    await addReviews(1, [5], { appointment_id: 900 });
    await page.clock.install();
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    const card = (name) => page.getByTestId("appointment-card").filter({ hasText: name });
    const buttons = async (name) => {
      const target = card(name);
      await target.getByRole("button", { name: "Más" }).click();
      const names = (await target.locator("a, button").allInnerTexts()).map((text) => text.trim().replace(/\s+/g, " "));
      await target.getByRole("button", { name: "Más" }).click();
      return names;
    };
    const forbidden = /^(Editar|Deshacer|No asistió|Cancelar turno|Eliminar|Archivar|Marcar como pendiente|Confirmar)/;

    // (1) Con reseña recibida: solo el aviso y responder
    await card("Con Reseña").getByTestId("review-lock").getByText("Este turno tiene una reseña y no se puede cambiar.").waitFor();
    const reviewed = await buttons("Con Reseña");
    if (reviewed.some((name) => forbidden.test(name))) throw new Error(`Un turno con reseña ofrece: ${reviewed.join(" | ")}`);

    // (2) Realizado hace más de 30 minutos: cerrado, sin deshacer; se archiva en vez de eliminar
    await card("Cerrado Viejo").getByTestId("closed-lock").waitFor();
    const old = await buttons("Cerrado Viejo");
    if (old.some((name) => /^(Deshacer|No asistió|Cancelar turno|Eliminar|Editar)/.test(name))) throw new Error(`Un turno cerrado hace horas ofrece: ${old.join(" | ")}`);
    if (!old.includes("Archivar")) throw new Error(`Falta 'Archivar': ${old.join(" | ")}`);
    await card("Cerrado Viejo").getByRole("link", { name: "¿Fue un error? Escribinos" }).waitFor();

    // (3) Realizado recién: se puede deshacer, y a los 30 minutos ya no
    const undo = card("Recién Cerrado").getByRole("button", { name: /^Deshacer realizado/ });
    await undo.waitFor();
    await page.clock.fastForward("31:00");
    await card("Recién Cerrado").getByTestId("closed-lock").waitFor();
    if (await undo.count()) throw new Error("El 'Deshacer realizado' no venció a los 30 minutos");

    // (4) Pedir reseña bloquea el turno
    const ask = card("Para Pedir").getByRole("link", { name: "Pedir reseña por WhatsApp" });
    await ask.evaluate((link) => {
      link.addEventListener("click", (event) => event.preventDefault(), { once: true });
      link.click();
    });
    await card("Para Pedir").getByTestId("review-lock").waitFor();
    const asked = await buttons("Para Pedir");
    if (asked.some((name) => forbidden.test(name))) throw new Error(`Un turno con reseña pedida ofrece: ${asked.join(" | ")}`);

    // (5) Archivar oculta el turno sin borrarlo, y queda en el historial
    await menuAction(card("Cerrado Viejo"), "Archivar");
    await card("Cerrado Viejo").waitFor({ state: "detached" });
    const archivedRow = (await dbRows("appointments", "?id=eq.901"))[0];
    if (!archivedRow) throw new Error("Archivar borró el turno de la base");
    if (!archivedRow.archived_at) throw new Error("Archivar no guardó archived_at en la base");
    await assertFits(page);
    await page.getByRole("tab", { name: "Más" }).click();
    const log = page.getByTestId("status-log");
    await log.getByTestId("status-log-item").filter({ hasText: "Cerrado Viejo" }).filter({ hasText: "Realizado → Archivado" }).waitFor();
    await log.getByTestId("archived-count").getByText("1 turno archivado").waitFor();
    await assertFits(page);
  }, { data: [
    { customer: "Con Reseña", customer_phone: "+54 9 11 5555 0100", date: isoDay(-2), time: "10:00", completed_at: new Date(Date.now() - 2 * 3600000).toISOString() },
    { customer: "Cerrado Viejo", customer_phone: "+54 9 11 5555 0101", date: isoDay(-2), time: "12:00", completed_at: new Date(Date.now() - 2 * 3600000).toISOString() },
    { customer: "Recién Cerrado", customer_phone: "+54 9 11 5555 0102", date: isoDay(-2), time: "14:00", completed_at: new Date().toISOString() },
    { customer: "Para Pedir", customer_phone: "+54 9 11 5555 0103", date: isoDay(-2), time: "16:00", completed_at: null },
  ] });

  await check(browser, "Archivar e historial con la base: archived_at, 'Ver archivados', lo del navegador pasa a la base y los rechazos de la base se muestran", async (page) => {
    for (const row of await dbRows("appointments")) if (row.id < 900) await patchMock("appointments", row.id, { completed_at: null });
    // Archivado antes solo en este navegador (tarea 290): al abrir el panel pasa a la base.
    await page.addInitScript(() => {
      if (!sessionStorage.getItem("qa-archivo-viejo")) {
        sessionStorage.setItem("qa-archivo-viejo", "1");
        localStorage.setItem("tf-turnos-archivados-glowesthetic", "[901]");
      }
    });
    const openDay = async () => {
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("ArrowLeft");
      await card("Sin Cerrar").waitFor();
    };
    const card = (name) => page.getByTestId("appointment-card").filter({ hasText: name });
    await openDay();

    // (1) Lo archivado en el navegador quedó en la base, y el navegador ya no lo guarda
    await until(async () => Boolean((await dbRows("appointments", "?id=eq.901"))[0].archived_at), true, "No pasó a la base lo archivado en el navegador");
    await until(() => page.evaluate(() => localStorage.getItem("tf-turnos-archivados-glowesthetic")), null, "El navegador sigue guardando lo archivado");
    if (await card("Realizado Viejo").count()) throw new Error("Un turno archivado sigue en la lista");

    // (2) Un confirmado que ya pasó no se borra: solo se archiva, y queda en archived_at
    await card("Viejo Confirmado").getByRole("button", { name: "Más" }).click();
    if (await card("Viejo Confirmado").getByRole("button", { name: "Eliminar", exact: true }).count()) throw new Error("Un turno que ya pasó ofrece Eliminar");
    await card("Viejo Confirmado").getByRole("button", { name: "Archivar", exact: true }).click();
    await card("Viejo Confirmado").waitFor({ state: "detached" });
    await until(async () => Boolean((await dbRows("appointments", "?id=eq.900"))[0].archived_at), true, "Archivar no guardó archived_at");

    // (3) "Ver archivados" los muestra con su marca y se pueden sacar de archivados
    const toggle = page.getByTestId("archived-filter").getByRole("button");
    await until(() => toggle.innerText(), "Ver archivados (2)", "Falta 'Ver archivados'");
    await toggle.click();
    await card("Viejo Confirmado").getByTestId("archived-badge").waitFor();
    await card("Realizado Viejo").getByTestId("archived-badge").waitFor();
    await assertFits(page);
    await menuAction(card("Realizado Viejo"), "Sacar de archivados");
    await until(async () => (await dbRows("appointments", "?id=eq.901"))[0].archived_at, null, "No se sacó de archivados en la base");
    await page.getByRole("button", { name: "Ocultar archivados" }).click();
    await card("Viejo Confirmado").waitFor({ state: "detached" });
    await card("Realizado Viejo").waitFor();

    // (4) Al recargar, lo archivado sigue oculto (viene de la base, no del navegador)
    await openDay();
    if (await card("Viejo Confirmado").count()) throw new Error("Al recargar volvió a aparecer el archivado");

    // (5) La base rechaza un cambio que el panel no sabía prohibido: su mensaje tal cual y el turno se recarga
    await addReviews(1, [5], { appointment_id: 902 });
    await card("Sin Cerrar").getByRole("button", { name: "No asistió" }).click();
    await card("Sin Cerrar").getByTestId("rule-notice").getByText("Este turno tiene una reseña y no se puede cambiar.").waitFor();
    await card("Sin Cerrar").getByTestId("review-lock").waitFor();
    if ((await dbRows("appointments", "?id=eq.902"))[0].no_show_at) throw new Error("La base simulada guardó un cambio prohibido");
    if (await card("Sin Cerrar").getByTestId("save-error").count()) throw new Error("Se mostró un error genérico en vez del mensaje de la base");
    await assertFits(page);

    // (6) La base simulada rechaza borrar un pasado y escribir el historial, como la real
    const asPanel = { authorization: `Bearer ${qaSession("glowesthetic").access_token}`, apikey: "qa", "content-type": "application/json" };
    const del = await fetch(`http://localhost:${MOCK_PORT}/rest/v1/appointments?id=eq.900`, { method: "DELETE", headers: asPanel });
    const delBody = await del.json();
    if (del.status !== 400 || delBody.message !== "Un turno que ya pasó no se borra: se archiva.") throw new Error(`Borrar un pasado: ${del.status} ${JSON.stringify(delBody)}`);
    const write = await fetch(`http://localhost:${MOCK_PORT}/rest/v1/appointment_status_log`, { method: "POST", headers: asPanel, body: "{}" });
    if (write.status !== 403) throw new Error(`El historial se pudo escribir desde la página (${write.status})`);

    // (7) Más → Historial muestra lo que anotó la base
    await page.getByRole("tab", { name: "Más" }).click();
    const log = page.getByTestId("status-log");
    const item = (who, change) => log.getByTestId("status-log-item").filter({ hasText: who }).filter({ hasText: change });
    await item("Viejo Confirmado", "Confirmado → Archivado").waitFor();
    await item("Realizado Viejo", "Archivado → Realizado").waitFor();
    await item("Viejo Confirmado", "guardado en el sistema").first().waitFor();
    await log.getByTestId("archived-count").getByText("1 turno archivado").waitFor();
    await assertFits(page);
  }, { data: [
    { customer: "Viejo Confirmado", customer_phone: "+54 9 11 5555 0200", date: isoDay(-2), time: "10:00", completed_at: null },
    { customer: "Realizado Viejo", customer_phone: "+54 9 11 5555 0201", date: isoDay(-2), time: "12:00", completed_at: new Date(Date.now() - 2 * 3600000).toISOString() },
    { customer: "Sin Cerrar", customer_phone: "+54 9 11 5555 0202", date: isoDay(-2), time: "14:00", completed_at: null },
  ] });

  await check(browser, "Mi Explorar: el dueño escucha, guarda la música, queda elegida y suena en el Explorar", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByRole("tab", { name: "Mi página" }).click();
    const section = page.getByTestId("my-explore");
    await section.getByRole("button", { name: "Escuchar Funk" }).click();
    await until(() => section.getByTestId("my-explore-audio").getAttribute("src"), "/audio/funk-suave.mp3", "No carga el audio");
    await section.getByRole("radio", { name: "Funk" }).check();
    await assertFits(page);
    await section.getByRole("button", { name: "Guardar música" }).click();
    await section.getByText("Listo: tu música quedó guardada.").waitFor();
    await until(async () => (await dbRows("businesses", "?id=eq.1"))[0].music, "funk-suave", "No se guardó");
    await page.reload({ waitUntil: "load" });
    await page.getByRole("tab", { name: "Mi página" }).click();
    await until(() => section.getByRole("radio", { name: "Funk" }).isChecked(), true, "Al recargar no quedó elegida");

    // Si la base rechaza el guardado, aviso amable y el panel sigue.
    await injectFault(page, "businesses", ["PATCH"], { status: 400, body: JSON.stringify({ code: "PGRST204", message: "column music not found" }) });
    await section.getByRole("radio", { name: "Bossa" }).check();
    await section.getByRole("button", { name: "Guardar música" }).click();
    await section.getByText("No pudimos guardar la música").waitFor();

    await go(page, "/explorar/glowesthetic");
    await page.getByTestId("music-toggle").click();
    await until(() => page.getByTestId("explore-audio").getAttribute("src"), "/audio/funk-suave.mp3", "El Explorar no usa la música guardada");
  }, { expectedErrors: /400/ });

  await check(browser, "Errores: si una pantalla se rompe, aviso simple, 'Reintentar' la recupera y hay link al inicio", async (page) => {
    const logged = [];
    page.on("console", (m) => { if (m.type() === "error") logged.push(m.text()); });
    // Un turno de hoy sin hora (un dato roto) hace que el panel no se pueda dibujar.
    await page.route("**/rest/v1/appointments*", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify([{ id: 1, business_id: 1, customer: "Dato Roto QA", date: isoDay(0), time: null, status: "confirmed", service_id: 1, staff_id: 1 }]) }));
    await go(page, "/dashboard/glowesthetic");
    await page.getByRole("heading", { level: 1, name: "Algo salió mal" }).waitFor();
    await page.getByText("No pudimos mostrar tu panel").waitFor();
    const ours = await until(() => logged.find((text) => text.startsWith("[/dashboard/glowesthetic] mostrar el panel:")), Boolean, "El error no quedó anotado");
    if (ours.includes("Dato Roto")) throw new Error(`El registro copia datos de la persona: ${ours}`);
    if ((await page.getByRole("link", { name: "Volver al inicio" }).getAttribute("href")) !== "/") throw new Error("No hay link al inicio");
    if ((await page.getByRole("link", { name: "Explorar negocios" }).getAttribute("href")) !== "/explorar") throw new Error("No hay link a Explorar");
    await page.getByTestId("status-drawing").waitFor();
    await assertFits(page);
    await page.unroute("**/rest/v1/appointments*");
    await page.getByRole("button", { name: "Reintentar" }).click();
    await page.getByText("Datos reales de Supabase").waitFor();
    await page.getByRole("heading", { name: "Panel del negocio" }).waitFor();
  }, { expectedErrors: /split|Cannot read properties of null|error boundary|ErrorBoundary/i });

  await check(browser, "Páginas 404: la general y la de un negocio tienen dibujo y salida al inicio y a Explorar", async (page) => {
    for (const [route, title] of [["/no-existe", "No encontramos esa página"], ["/site/no-existe", "Negocio no encontrado"]]) {
      const res = await go(page, route);
      if (res.status() !== 404) throw new Error(`${route} respondió ${res.status()}`);
      await page.getByRole("heading", { level: 1, name: title }).waitFor();
      await page.getByTestId("status-drawing").waitFor();
      for (const [name, href] of [["Volver al inicio", "/"], ["Explorar negocios", "/explorar"]]) {
        if ((await page.getByRole("link", { name }).getAttribute("href")) !== href) throw new Error(`${route}: falta "${name}"`);
      }
      await assertFits(page);
    }
  }, { session: null, expectedErrors: /404/ });

  await checkKeepalive("Keepalive: responde ok con la base disponible", { ok: true });
  await checkEstado("Estado: /estado muestra versión, base (OK con ms) y hora, con noindex", { supabase: /OK: Responde \(\d+ ms\)/ });

  await check(browser, "Base: vercel.json llama a /api/keepalive una vez por día", async (page) => {
    const { crons = [] } = JSON.parse(fs.readFileSync("vercel.json", "utf8"));
    const cron = crons.find((c) => c.path === "/api/keepalive");
    if (!cron || !/^\d+ \d+ \* \* \*$/.test(cron.schedule)) throw new Error("Falta el cron diario en vercel.json");
    await go(page, "/");
  });

  await check(browser, "Cabeceras de seguridad: portada, sitio, panel y API las traen", async (page) => {
    const expected = {
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "x-frame-options": "DENY",
    };
    for (const route of ["/", "/negocios", "/site/glowesthetic", "/dashboard/glowesthetic", "/api/keepalive", "/robots.txt"]) {
      const res = await page.request.get(BASE + route);
      const headers = res.headers();
      for (const [key, value] of Object.entries(expected)) {
        if (headers[key] !== value) throw new Error(`${route}: falta ${key}: ${value} (dice "${headers[key]}")`);
      }
      if (!/camera=\(\)/.test(headers["permissions-policy"] ?? "") || !/geolocation=\(self\)/.test(headers["permissions-policy"] ?? "")) {
        throw new Error(`${route}: falta Permissions-Policy`);
      }
    }
    // Las pantallas siguen funcionando con las cabeceras (nada bloqueado)
    await go(page, "/");
    await page.getByRole("heading", { level: 1 }).waitFor();
  });

  section("Para negocios, términos, SEO y accesibilidad");
  for (const viewport of VIEWPORTS) {
    await check(browser, `/negocios en ${viewport.width}px: frase, 3 beneficios, demostración, 2 planes, preguntas y un solo botón`, async (page) => {
      await go(page, "/negocios");
      await page.getByText(NOMBRE_PLATAFORMA).first().waitFor();
      const h1 = page.getByRole("heading", { level: 1 });
      if ((await h1.count()) !== 1 || !(await h1.innerText()).includes("Tus turnos se reservan")) throw new Error("Falta el título principal");
      for (const title of ["Miralo funcionando", "Dos planes", "Preguntas frecuentes"]) {
        await page.getByRole("heading", { level: 2, name: title }).waitFor();
      }
      if ((await page.getByTestId("owner-benefits").locator("li svg").count()) !== 3) throw new Error("Faltan los 3 beneficios con ícono");
      if ((await page.locator("#planes li").count()) !== 2) throw new Error("Faltan los 2 planes");
      // Un solo llamado a la acción, a la vista al abrir
      const cta = page.getByRole("link", { name: "Quiero mi página", exact: true });
      if ((await cta.count()) !== 1) throw new Error("Debe haber un solo 'Quiero mi página'");
      const box = await cta.boundingBox();
      if (!box || box.y + box.height > viewport.height) throw new Error("El botón no se ve al abrir");
      const href = await cta.getAttribute("href");
      if (href !== `https://wa.me/5491157501801?text=Hola%2C%20quiero%20mi%20p%C3%A1gina%20en%20${encodeURIComponent(NOMBRE_PLATAFORMA)}`) throw new Error(`Link de WhatsApp incorrecto: ${href}`);
      if ((await page.locator("main .ui-btn-primary").count()) !== 1) throw new Error("Hay más de un botón principal");
      if ((await page.getByText(/\$\s?\d/).count()) > 0) throw new Error("Muestra precios o montos inventados");
      const questions = page.locator("#preguntas details");
      if ((await questions.count()) < 4) throw new Error("Faltan preguntas frecuentes");
      await page.waitForLoadState("networkidle");
      for (let i = 0; i < (await questions.count()); i++) await questions.nth(i).locator("summary").click();
      await page.getByText("solo dejan su nombre y su teléfono").waitFor();
      await assertFits(page);
      await page.getByRole("link", { name: "Ver el panel de ejemplo" }).click();
      await page.waitForURL("**/negocios/panel-de-ejemplo");
      await page.getByRole("heading", { level: 1, name: "Panel de ejemplo" }).waitFor();
      await assertFits(page);
      await go(page, "/negocios");
      await page.waitForLoadState("networkidle");
      await page.getByRole("link", { name: "Ver la página de ejemplo" }).click();
      await page.waitForURL("**/site/glowesthetic");
    }, { viewport, session: null });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `Términos y privacidad en ${viewport.width}px: se llega desde la portada y /negocios, con aviso y sin cortes`, async (page) => {
      for (const from of ["/", "/negocios", "/site/glowesthetic"]) {
        for (const [link, path, title] of [["Términos", "/terminos", "Términos de uso"], ["Privacidad", "/privacidad", "Política de privacidad"]]) {
          await go(page, from);
          // El botón de herramientas de Next (solo en desarrollo) tapa la esquina del pie en el celular.
          await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
          await page.locator("footer").getByRole("link", { name: link }).click();
          await page.waitForURL(`**${path}`);
          await page.getByRole("heading", { level: 1, name: title }).waitFor();
          await page.getByText("Borrador, pendiente de revisión legal").waitFor();
          await assertFits(page);
        }
      }
      const contact = await page.getByRole("link", { name: "Pedir que borren mis datos" }).getAttribute("href");
      if (!contact?.startsWith("https://wa.me/5491157501801?text=")) throw new Error(`Contacto incorrecto: ${contact}`);
    }, { viewport, session: null });
  }

  await check(browser, "Reserva: aviso de términos y privacidad bajo el botón, sin perder lo escrito", async (page) => {
    await go(page, `/site/glowesthetic/booking/confirmation?serviceId=101&staffId=1&date=${isoDay(3)}&time=10:00`);
    await page.locator('input[name="customer"]').fill("Ana Prueba");
    const notice = page.getByTestId("booking-legal");
    if (!/Al reservar aceptás los términos y la política de privacidad/.test(await notice.innerText())) throw new Error("Falta el aviso");
    const button = await page.getByRole("button", { name: "Confirmar reserva" }).boundingBox();
    if ((await notice.boundingBox()).y < button.y + button.height) throw new Error("El aviso no está debajo del botón");
    for (const [name, path] of [["términos", "/terminos"], ["política de privacidad", "/privacidad"]]) {
      const [popup] = await Promise.all([page.waitForEvent("popup"), notice.getByRole("link", { name }).click()]);
      await popup.waitForURL(`**${path}`);
      await popup.getByRole("heading", { level: 1 }).waitFor();
      await popup.close();
    }
    if ((await page.locator('input[name="customer"]').inputValue()) !== "Ana Prueba") throw new Error("Se perdió lo escrito");
  }, { session: null });

  await check(browser, "Marca: todas las pantallas principales muestran el mismo nombre y ninguno viejo", async (page) => {
    const routes = ["/", "/negocios", "/negocios/panel-de-ejemplo", "/terminos", "/privacidad", "/ayuda", "/para-negocios", "/planes", "/para-clientes", "/mis-turnos", "/ingresar", "/guardados", "/site/glowesthetic"];
    for (const route of routes) {
      await go(page, route);
      const text = await page.evaluate(() => [document.title, document.querySelector('meta[name="description"]')?.content ?? "", document.body.innerText].join("\n"));
      for (const old of NOMBRES_VIEJOS) {
        if (text.toLowerCase().includes(old.toLowerCase())) throw new Error(`${route}: aparece el nombre "${old}" en vez de ${NOMBRE_PLATAFORMA}`);
      }
      if (route !== "/site/glowesthetic" && !text.includes(NOMBRE_PLATAFORMA)) throw new Error(`${route}: no aparece ${NOMBRE_PLATAFORMA}`);
    }
    const manifest = await (await page.request.get(`${BASE}/manifest.webmanifest`)).json();
    if (manifest.name !== NOMBRE_PLATAFORMA || manifest.short_name !== NOMBRE_PLATAFORMA) throw new Error(`Manifiesto: ${manifest.name} / ${manifest.short_name}`);
  }, { session: null });

  await check(browser, "SEO: cada pantalla pública tiene su título y descripción", async (page) => {
    const expected = [
      ["/", "Velune Nodo | Turnos online de estética, masajes y manicura"],
      ["/negocios", `${NOMBRE_PLATAFORMA} | Turnos online para tu negocio`],
      ...businesses.map((b) => [`/site/${b.slug}`, `${b.name} · ${b.rubro} en ${b.city}`]),
    ];
    const descriptions = new Set();
    const titles = new Set(expected.map(([, title]) => title));
    if (titles.size !== expected.length) throw new Error("Hay títulos repetidos");
    for (const [route, title] of expected) {
      await go(page, route);
      await page.waitForFunction((t) => document.title === t, title)
        .catch(async () => { throw new Error(`${route}: título "${await page.title()}"`); });
      const description = await page.locator('meta[name="description"]').getAttribute("content");
      if (!description || description.length < 40) throw new Error(`${route}: sin descripción`);
      descriptions.add(description);
      // Cada negocio comparte su propia imagen (con su nombre y color), distinta de las demás
      if (route.startsWith("/site/")) {
        const image = await page.locator('meta[property="og:image"]').getAttribute("content");
        if (!image || !image.includes(route)) throw new Error(`${route}: og:image "${image}"`);
      }
    }
    if (descriptions.size !== expected.length) throw new Error("Hay descripciones repetidas");
  }, { session: null });

  await check(browser, "Accesibilidad: cada pantalla pública y del panel tiene un título propio y distinto", async (page) => {
    const routes = [
      ["/ingresar", /^Ingreso para negocios/],
      ["/terminos", /^Términos de uso/],
      ["/privacidad", /^Política de privacidad/],
      ["/site/glowesthetic/services", /^Servicios · Glow Esthetic/],
      ["/site/glowesthetic/booking?serviceId=101", /^Reservar turno · Glow Esthetic/],
      [`/site/glowesthetic/booking/confirmation?serviceId=101&staffId=1&date=${isoDay(3)}&time=10:00`, /^Confirmar reserva · Glow Esthetic/],
      ["/dashboard/glowesthetic", /^Panel · Glow Esthetic/],
      ["/dashboard/glowesthetic/new-appointment", /^Nuevo turno · Glow Esthetic/],
      ["/dashboard/glowesthetic/edit-appointment/1", /^Editar turno · Glow Esthetic/],
      ["/dashboard/glowesthetic/settings", /^Mi negocio · Glow Esthetic/],
      ["/dashboard/glowesthetic/settings/services", /^Servicios del negocio · Glow Esthetic/],
      ["/dashboard/glowesthetic/settings/staff", /^Personal · Glow Esthetic/],
      ["/dashboard/glowesthetic/settings/account", /^Mi cuenta · Glow Esthetic/],
    ];
    const seen = new Set();
    for (const [route, pattern] of routes) {
      await go(page, route);
      await page.waitForFunction((src) => new RegExp(src).test(document.title), pattern.source)
        .catch(async () => { throw new Error(`${route}: título "${await page.title()}"`); });
      const title = await page.title();
      if (seen.has(title)) throw new Error(`Título repetido: ${title}`);
      seen.add(title);
    }
    if ((await page.locator("html").getAttribute("lang")) !== "es") throw new Error("Falta lang=es");
  });

  await check(browser, "Accesibilidad: en la portada, con solo Tab, cada elemento enfocado se ve (anillo de foco)", async (page) => {
    await go(page, "/");
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press("Tab");
      const info = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return { ok: true };
        const cs = getComputedStyle(el, null);
        const after = getComputedStyle(el, "::after");
        const visible = (parseFloat(cs.outlineWidth) > 0 && cs.outlineStyle !== "none") || cs.boxShadow !== "none" || parseFloat(after.borderTopWidth) > 0;
        const name = el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 30) || el.tagName;
        return { ok: visible, name };
      });
      if (!info.ok) throw new Error(`Sin anillo de foco en "${info.name}" (Tab ${i + 1})`);
    }
  }, { session: null });

  await check(browser, "SEO: cada sitio trae datos estructurados LocalBusiness válidos, sin teléfono ni calle inventados", async (page) => {
    for (const business of businesses) {
      await go(page, `/site/${business.slug}`);
      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
      if (blocks.length !== 1) throw new Error(`${business.slug}: hay ${blocks.length} bloques JSON-LD`);
      const data = JSON.parse(blocks[0]);
      if (data["@context"] !== "https://schema.org" || data["@type"] !== "LocalBusiness") throw new Error(`${business.slug}: tipo ${data["@type"]}`);
      if (data.name !== business.name || new URL(data.url).pathname !== `/site/${business.slug}`) throw new Error(`${business.slug}: nombre o url incorrectos`);
      if (data.address.addressLocality !== (business.zona ?? business.city)) throw new Error(`${business.slug}: zona incorrecta`);
      if (!business.address && "streetAddress" in data.address) throw new Error(`${business.slug}: inventó una calle`);
      for (const forbidden of ["openingHours", "geo", "aggregateRating"]) {
        if (forbidden in data) throw new Error(`${business.slug}: tiene "${forbidden}" y no hay dato real`);
      }
      // El teléfono de relleno de los negocios de ejemplo no se publica
      if ("telephone" in data) throw new Error(`${business.slug}: publica un teléfono de relleno`);
      const spec = data.openingHoursSpecification?.[0];
      const starts = business.staff.map((m) => m.workingHours.start).sort();
      const ends = business.staff.map((m) => m.workingHours.end).sort();
      if (spec?.opens !== starts[0] || spec?.closes !== ends.at(-1) || spec.dayOfWeek.length !== 7) throw new Error(`${business.slug}: horarios ${JSON.stringify(spec)}`);
      const offers = data.makesOffer ?? [];
      const wantedServices = business.categories.flatMap((c) => c.services);
      if (offers.length !== wantedServices.length) throw new Error(`${business.slug}: ${offers.length} servicios y se esperaban ${wantedServices.length}`);
      if (offers.some((o, i) => o.itemOffered.name !== wantedServices[i].name || o.price !== String(wantedServices[i].price) || o.priceCurrency !== "ARS")) throw new Error(`${business.slug}: servicios con datos distintos`);
    }
  }, { session: null });

  await check(browser, "SEO: foto, rubro y vista previa propios de cada negocio; el promedio solo con reseñas suficientes", async (page) => {
    const [business] = businesses;
    const read = async () => {
      await go(page, `/site/${business.slug}`);
      return JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
    };
    const without = await read();
    if ("aggregateRating" in without) throw new Error("Sin reseñas no debe haber aggregateRating");
    if (without.keywords !== business.rubro || new URL(without.image).pathname !== business.heroImage) throw new Error(`Rubro o foto: ${without.keywords} ${without.image}`);
    const meta = (property) => page.locator(`meta[property="${property}"]`).getAttribute("content");
    if (!(await meta("og:title")).includes(business.name)) throw new Error("La vista previa no nombra al negocio");
    if (!(await meta("og:description")).includes(business.name)) throw new Error("Descripción de vista previa genérica");
    if (!(await meta("og:image")).includes(`/site/${business.slug}/opengraph-image`)) throw new Error("Imagen de vista previa genérica");
    const rated = buildLocalBusinessJsonLd({ ...business }, "https://ejemplo.test", null, { average: 4.5, total: 6 }).aggregateRating;
    if (rated?.ratingValue !== 4.5 || rated.reviewCount !== 6) throw new Error(`Promedio: ${JSON.stringify(rated)}`);
    await addReviews(1, [5, 5, 4]);
    const live = (await read()).aggregateRating;
    if (live?.reviewCount !== 3 || live.ratingValue !== 4.7) throw new Error(`En la página: ${JSON.stringify(live)}`);
  }, { session: null });

  await check(browser, "SEO: el JSON-LD publica teléfono real, omite el de relleno y se escapa sin poder cerrar el script", async (page) => {
    await go(page, "/"); // la prueba es de funciones, pero toda prueba abre una pantalla
    const base = { slug: "x", name: "Casa </script><b>&", description: "d\u2028e", city: "Núñez", staff: [{ workingHours: { start: "9:00", end: "18:00" } }], categories: [] };
    const real = buildLocalBusinessJsonLd({ ...base, whatsapp: "+5491157501801" }, "https://ejemplo.test");
    if (real.telephone !== "+5491157501801") throw new Error("No publica el teléfono real");
    const fake = buildLocalBusinessJsonLd({ ...base, whatsapp: "+5491100000001" }, "https://ejemplo.test");
    if ("telephone" in fake) throw new Error("Publica el teléfono de relleno");
    if ("makesOffer" in real) throw new Error("Sin servicios no debería haber ofertas");
    if (real.openingHoursSpecification[0].opens !== "09:00") throw new Error("Hora sin cero adelante mal normalizada");
    const text = serializeJsonLd(real);
    if (/[<>&\u2028]/.test(text)) throw new Error("El JSON-LD tiene caracteres sin escapar");
    if (JSON.parse(text).name !== base.name) throw new Error("El escapado cambia el contenido");
  }, { session: null });

  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    await check(browser, `/para-negocios en ${viewport.width}px: beneficios, panel, alta paso a paso, preguntas y WhatsApp, sin precios inventados`, async (page) => {
      await go(page, "/para-negocios");
      if (!/^Sumá tu negocio/.test(await page.title())) throw new Error(`Título: ${await page.title()}`);
      await page.getByRole("heading", { level: 1 }).waitFor();
      for (const name of ["Todo lo que necesitás", "Así se ve tu día", "Cómo es sumarte, paso a paso", "Preguntas frecuentes", "¿Hablamos"]) {
        await page.getByRole("heading", { level: 2, name: new RegExp(name) }).first().waitFor();
      }
      if ((await page.getByTestId("para-negocios-benefits").locator("li").count()) !== 4) throw new Error("Faltan beneficios");
      if ((await page.getByTestId("alta-steps").locator("li").count()) !== 4) throw new Error("Faltan los 4 pasos del alta");
      if ((await page.locator("details").count()) < 5) throw new Error("Faltan preguntas frecuentes");
      // La calculadora muestra números que pone el dueño: se deja fuera del control de precios inventados.
      const text = await page.locator("main").evaluate((el) => {
        const copy = el.cloneNode(true);
        copy.querySelector('[data-testid="calculator"]').remove();
        return copy.textContent;
      });
      if (/\$ ?\d|\d ?%|USD/i.test(text)) throw new Error("Muestra precios o porcentajes");
      if (!/consultanos/i.test(text)) throw new Error("Falta el 'consultá' en precios");
      for (const link of await page.getByRole("link", { name: "Hablar por WhatsApp" }).all()) {
        const { number, text: message } = readWhatsApp(await link.getAttribute("href"));
        if (number !== "5491157501801" || message !== "Hola, quiero sumar mi negocio a Velune Nodo") throw new Error(`WhatsApp: ${number} "${message}"`);
      }
      await assertFits(page);
    }, { viewport, session: null });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `/para-negocios en ${viewport.width}px: la calculadora de turnos perdidos cambia al mover los controles y aclara que es una estimación`, async (page) => {
      await go(page, "/para-negocios");
      const calc = page.getByTestId("calculator");
      const read = async (id) => (await calc.getByTestId(`calc-${id}`).innerText()).trim();
      // 40 turnos x 52/12 semanas x 10% = 17 turnos; x $15.000 = $260.000; 30% = $78.000.
      await until(() => read("lost"), "$260.000", "Cuenta inicial");
      await until(() => read("recovered"), "$78.000 por mes", "Recupero inicial");
      // Se usa el teclado, que además prueba que los controles se manejan sin mouse.
      await calc.getByTestId("calc-turns").press("End");
      await until(() => read("lost"), "$1.300.000", "No cambió con los turnos por semana");
      await until(() => read("missed"), "87", "Turnos perdidos");
      await calc.getByTestId("calc-absence").press("Home");
      await until(() => read("lost"), "$0", "Sin ausencias no se pierde nada");
      const text = await calc.innerText();
      if (!/estimación/i.test(text) || !/no una promesa/i.test(text)) throw new Error("Falta aclarar que es una estimación");
      await assertFits(page);
    }, { viewport, session: null });
  }

  await check(browser, "Navegación: desde un negocio se vuelve a la portada con el filtro elegido y 'atrás' recorre la reserva sin pantallas muertas", async (page) => {
    await goHome(page);
    await page.getByRole("button", { name: "Masajes", exact: true }).click();
    await page.waitForFunction(() => location.search === "?rubro=masajes");
    await page.locator('[data-testid="business-list"] a[href^="/site/"]').first().click();
    await page.waitForURL("**/site/**");
    const slug = new URL(page.url()).pathname.split("/")[2];
    // El link de arriba conserva el filtro
    await page.getByRole("link", { name: "← Velune Nodo" }).waitFor();
    await page.waitForFunction(() => document.querySelector('a[href^="/?rubro="]'));
    await page.getByRole("link", { name: "← Velune Nodo" }).click();
    await page.waitForURL("**/?rubro=masajes");
    // Flujo hacia adelante y "atrás" paso a paso
    await go(page, `/site/${slug}`);
    await page.getByRole("link", { name: /Ver servicios|Reservar turno/ }).first().click();
    await page.waitForURL(`**/site/${slug}/services`);
    await go(page, `/site/${slug}/booking?serviceId=${businesses.find((b) => b.slug === slug).categories[0].services[0].id}`);
    await page.goto(BASE + `/site/${slug}/booking/confirmation?serviceId=101&staffId=1&date=${isoDay(3)}&time=10:00`, { waitUntil: "load" });
    for (const expected of [/\/booking\?serviceId=/, /\/site\/[^/]+\/services$/]) {
      await page.goBack();
      // La dirección a veces cambia un instante después de que "atrás" ya respondió.
      await page.waitForURL(expected, { timeout: 15000 }).catch(() => {});
      if (!expected.test(page.url())) throw new Error(`Atrás llevó a ${page.url()}`);
      await page.locator("main").waitFor();
      if (/404|no encontrado/i.test(await page.title())) throw new Error(`Pantalla muerta en ${page.url()}`);
    }
  }, { session: null });

  await check(browser, "Navegación: en compu, servicios, reserva y confirmación tienen migas de pan que llevan al negocio y a servicios", async (page) => {
    for (const [route, last, count] of [
      ["/site/glowesthetic/services", "Servicios", 3],
      ["/site/glowesthetic/booking?serviceId=101", "Reserva", 4],
      [`/site/glowesthetic/booking/confirmation?serviceId=101&staffId=1&date=${isoDay(3)}&time=10:00`, "Confirmar", 5],
    ]) {
      await go(page, route);
      const nav = page.getByRole("navigation", { name: "Ruta" });
      await nav.waitFor();
      const items = (await nav.locator("li").allInnerTexts()).map((t) => t.replace("›", "").trim());
      if (items.length !== count || items[0] !== "Inicio" || items[1] !== "Glow Esthetic" || items.at(-1) !== last) throw new Error(`${route}: ${items.join(" > ")}`);
      if ((await nav.locator('[aria-current="page"]').innerText()) !== last) throw new Error(`${route}: falta aria-current`);
    }
    await go(page, "/site/glowesthetic/services");
    await page.getByRole("navigation", { name: "Ruta" }).getByRole("link", { name: "Glow Esthetic" }).click();
    await page.waitForURL("**/site/glowesthetic");
  }, { session: null, viewport: { width: 1280, height: 800 } });

  await check(browser, "Reserva con 'Cualquier profesional': junta los horarios libres y el turno queda a nombre de una profesional real", async (page) => {
    const date = isoDay(3);
    await go(page, "/site/glowesthetic/booking?serviceId=102");
    await page.getByRole("link", { name: /Cualquier profesional/ }).click();
    await page.waitForURL("**staffId=any*");
    await typeBookingDate(page, date);
    await page.waitForURL("**date=*");
    const times = await page.locator('a[href*="time="]').evaluateAll((links) => links.map((a) => [new URL(a.href).searchParams.get("time"), new URL(a.href).searchParams.get("staffId")]));
    const byTime = Object.fromEntries(times);
    // Sofía (09:00–18:00) y Camila (10:00–19:00), servicio de 1 h: de 09:00 a 18:00
    if (byTime["09:00"] !== "1") throw new Error(`09:00 debería ser de Sofía (1): ${JSON.stringify(byTime)}`);
    // Sofía tiene ocupado 10:00: ese horario pasa a Camila
    if (byTime["10:00"] !== "2") throw new Error(`10:00 debería pasar a Camila (2): ${JSON.stringify(byTime)}`);
    if (byTime["18:00"] !== "2") throw new Error("18:00 solo lo tiene libre Camila");
    await page.locator('a[href*="time=10:00"]').click();
    await page.waitForURL("**time=10:00*");
    if (!/Cualquier profesional: te atiende Camila/.test(await page.locator("main").innerText())) throw new Error("No dice quién atiende");
    if ((await page.getByRole("link", { name: /Cualquier profesional/ }).getAttribute("aria-current")) !== "true") throw new Error("'Cualquier profesional' no queda marcado");
    await page.getByRole("link", { name: "Continuar" }).filter({ visible: true }).click();
    await page.waitForURL("**/confirmation*");
    if (new URL(page.url()).searchParams.get("staffId") !== "2") throw new Error("La reserva no quedó con una profesional real");
    await page.locator('input[name="customer"]').fill("Cliente Cualquiera");
    await page.locator('input[name="phone"]').fill("11 2345 6789");
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await page.getByText("Reserva confirmada").waitFor();
    if (!/Camila/.test(await page.getByTestId("booking-summary").innerText())) throw new Error("El resumen no nombra a Camila");
    // Con una sola profesional no aparece la opción
    await go(page, "/site/glowesthetic/booking?serviceId=101");
    if ((await page.getByRole("link", { name: /Cualquier profesional/ }).count()) !== 0) throw new Error("Aparece con una sola profesional");
  }, { session: null, data: [{ customer: "Ocupa Sofía", service_id: 102, staff_id: 1, date: isoDay(3), time: "10:00" }] });

  for (const viewport of VIEWPORTS) {
    await check(browser, `/planes en ${viewport.width}px: Gratis y Pago con el tope de lib/plans.ts, sin precios y sin desbordar`, async (page) => {
      await go(page, "/planes");
      const limit = fs.readFileSync("lib/plans.ts", "utf8").match(/FREE_MONTHLY_BOOKINGS = (\d+)/)[1];
      const text = await page.getByTestId("plans").innerText();
      if (!text.includes(`Hasta ${limit}`) || !text.includes("Sin límite") || !text.includes("Consultá")) throw new Error(`Planes: ${text}`);
      if (!/borrador/i.test(await page.getByTestId("plans-draft").innerText())) throw new Error("No avisa que es un borrador");
      await assertFits(page);
      await go(page, "/para-negocios");
      await page.locator('footer a[href="/planes"]').click();
      await page.waitForURL("**/planes");
    }, { viewport, session: null });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `/para-clientes en ${viewport.width}px: razones reales, sin prometer reseñas y un solo botón 'Buscar negocios'`, async (page) => {
      await go(page, "/");
      await page.locator('footer a[href="/para-clientes"]').click();
      await page.waitForURL("**/para-clientes");
      await page.getByTestId("client-reasons").waitFor();
      if (/reseña|opini/i.test(await page.locator("main").innerText())) throw new Error("Promete reseñas");
      if ((await page.locator("main a").count()) !== 1) throw new Error("Tiene que haber un solo botón");
      await assertFits(page);
      await page.getByRole("link", { name: "Buscar negocios" }).click();
      await page.waitForURL((url) => url.pathname === "/");
    }, { viewport, session: null });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `Rubro y barrio en ${viewport.width}px: título y descripción propios, tarjetas, enlaces y 404 sin negocios`, async (page) => {
      const seen = new Set();
      for (const [route, heading, cards] of [
        ["/rubro/barberia", "Barberías: turnos online", 1],
        ["/zona/palermo", "Cuidado personal en Palermo", 2],
        ["/barberia/palermo", "Barberías en Palermo", 1],
      ]) {
        await go(page, route);
        await page.getByRole("heading", { level: 1, name: heading, exact: true }).waitFor();
        const found = await page.getByTestId("landing-list").getByTestId("business-card").count();
        if (found !== cards) throw new Error(`${route}: ${found} tarjetas`);
        seen.add(await page.title());
        seen.add(await page.locator('meta[name="description"]').getAttribute("content"));
        await assertFits(page);
      }
      if (seen.size !== 6) throw new Error("Hay títulos o descripciones repetidos");
      await page.getByRole("link", { name: "Todo en Palermo" }).click();
      await page.waitForURL("**/zona/palermo");
      for (const route of ["/rubro/no-existe", "/zona/no-existe", "/spa/palermo"]) {
        const response = await page.request.get(BASE + route);
        if (response.status() !== 404) throw new Error(`${route} respondió ${response.status()}`);
      }
    }, { viewport, session: null });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `/ayuda en ${viewport.width}px: se llega por el pie, el buscador filtra y los acordeones se abren con teclado`, async (page) => {
      await go(page, "/");
      await page.locator('footer a[href="/ayuda"]').click();
      await page.waitForURL("**/ayuda");
      for (const name of ["Soy cliente", "Tengo un negocio"]) await page.getByRole("heading", { level: 2, name }).waitFor();
      const items = page.locator("main details");
      const all = await items.count();
      const first = items.first();
      await first.locator("summary").focus();
      await page.keyboard.press("Enter");
      if ((await first.getAttribute("open")) === null) throw new Error("Enter no abre la pregunta");
      await page.keyboard.press("Space");
      if ((await first.getAttribute("open")) !== null) throw new Error("Espacio no la cierra");
      const search = page.getByLabel("Buscar en las preguntas");
      await search.fill("SENA");
      const found = await items.count();
      if (found < 1 || found >= all) throw new Error(`El buscador dejó ${found} de ${all}`);
      await search.fill("zzzz");
      await page.getByText("No encontramos nada con esas palabras.").waitFor();
      if ((await items.count()) !== 0) throw new Error("Quedaron preguntas sin coincidir");
      await search.fill("");
      if ((await items.count()) !== all) throw new Error("No vuelven todas");
      const whatsapp = await page.getByRole("link", { name: "Escribirnos por WhatsApp" }).getAttribute("href");
      if (!whatsapp.startsWith("https://wa.me/")) throw new Error("Sin WhatsApp");
      await assertFits(page);
    }, { viewport, session: null });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `Guía de primeros pasos en ${viewport.width}px: se llega desde /ayuda y /negocios, 5 pasos con dibujo y sin cortes`, async (page) => {
      for (const from of ["/ayuda", "/negocios"]) {
        await go(page, from);
        await page.getByRole("main").getByRole("link", { name: "Armá tu página en 5 minutos" }).click();
        await page.waitForURL("**/ayuda/primeros-pasos");
        await page.getByRole("heading", { level: 1, name: "Armá tu página en 5 minutos" }).waitFor();
      }
      const steps = page.getByTestId("guide-steps").locator("li");
      if ((await steps.count()) !== 5 || (await steps.locator("svg").count()) !== 5) throw new Error("Faltan pasos o dibujos");
      await assertFits(page);
    }, { viewport, session: null });
  }

  await check(browser, "SEO: sitemap.xml lista los negocios y robots.txt oculta el panel y el ingreso", async (page) => {
    const sitemap = await (await page.request.get(`${BASE}/sitemap.xml`)).text();
    if (/\/estado/.test(sitemap)) throw new Error("/estado aparece en el sitemap");
    const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname).sort();
    const wanted = ["/", "/explorar", "/negocios", "/para-negocios", "/planes", "/para-clientes", "/ayuda", "/ayuda/primeros-pasos", ...businesses.map((b) => `/site/${b.slug}`),
      ...new Set(businesses.flatMap((b) => [`/rubro/${pathPart(b.rubro)}`, `/zona/${pathPart(b.zona ?? b.city)}`, `/${pathPart(b.rubro)}/${pathPart(b.zona ?? b.city)}`]))].sort();
    if (businesses.length !== 9 || paths.join() !== wanted.join()) throw new Error(`sitemap: ${paths.join(", ")}`);
    const robots = await (await page.request.get(`${BASE}/robots.txt`)).text();
    for (const line of [/^Allow: \/$/m, /^Disallow: \/dashboard$/m, /^Disallow: \/ingresar$/m, /^Sitemap: https:\/\/.+\/sitemap\.xml$/m]) {
      if (!line.test(robots)) throw new Error(`robots.txt sin ${line}: ${robots}`);
    }
    await go(page, "/");
  }, { session: null });

  await check(browser, "SEO, compartir links: tarjeta PNG de TurnoFlow y de cada negocio, ícono de la app y etiquetas en las páginas", async (page) => {
    const png = async (url, width, height) => {
      const res = await page.request.get(url, { timeout: 60000 });
      if (res.status() !== 200 || !res.headers()["content-type"]?.startsWith("image/png")) {
        throw new Error(`${url}: ${res.status()} ${res.headers()["content-type"]}`);
      }
      const body = await res.body();
      // Firma de PNG y, en el encabezado, ancho y alto
      if (body.subarray(1, 4).toString() !== "PNG" || body.readUInt32BE(16) !== width || body.readUInt32BE(20) !== height) {
        throw new Error(`${url}: no es un PNG de ${width}x${height}`);
      }
      return body;
    };
    const cards = [await png(`${BASE}/opengraph-image`, 1200, 630)];
    for (const { slug } of businesses) cards.push(await png(`${BASE}/site/${slug}/opengraph-image`, 1200, 630));
    if (new Set(cards.map((card) => card.toString("base64"))).size !== cards.length) throw new Error("Hay tarjetas repetidas");
    const missing = await page.request.get(`${BASE}/site/no-existe/opengraph-image`);
    if (missing.status() !== 404) throw new Error(`Un negocio inexistente devuelve ${missing.status()}`);

    for (const [route, card] of [["/", "/opengraph-image"], ["/terminos", "/opengraph-image"],
      ["/site/glowesthetic", "/site/glowesthetic/opengraph-image"], ["/site/calma-masajes/services", "/site/calma-masajes/opengraph-image"]]) {
      await go(page, route);
      const image = await page.locator('meta[property="og:image"]').getAttribute("content");
      if (new URL(image).pathname !== card) throw new Error(`${route}: la tarjeta para compartir es ${image}`);
    }
    const icon = await page.locator('link[rel="icon"][type="image/png"]').getAttribute("href");
    await png(new URL(icon, BASE).href, 192, 192);
  }, { session: null });

  const booking = `/site/glowesthetic/booking`;
  const accessibleScreens = [
    ["portada y páginas de TurnoFlow", null, ["/", "/negocios", "/terminos", "/privacidad", "/no-existe"]],
    ["un sitio y su reserva", null, ["/site/glowesthetic", "/site/glowesthetic/services", `${booking}?serviceId=101`,
      `${booking}?serviceId=101&staffId=1&date=${isoDay(4)}`, `${booking}/confirmation?serviceId=101&staffId=1&date=${isoDay(4)}&time=10:00`,
      `${booking}/confirmation`, "/site/no-existe"]],
    ["ingreso", null, ["/ingresar"]],
    ["panel", "glowesthetic", ["/dashboard/glowesthetic", "/dashboard/glowesthetic/new-appointment",
      "/dashboard/glowesthetic/edit-appointment/1", "/dashboard/glowesthetic/settings", "/dashboard/glowesthetic/settings/services",
      "/dashboard/glowesthetic/settings/staff", "/dashboard/glowesthetic/settings/account"]],
  ];
  for (const [what, session, routes] of accessibleScreens) {
    await check(browser, `Accesibilidad (${what}): etiquetas, textos de botones, un solo h1, alt y foco visible`, async (page) => {
      const found = [];
      for (const route of routes) {
        await go(page, route);
        const problems = await accessibilityProblems(page);
        // En servicios y personal, los campos aparecen recién al tocar "Editar".
        if (/settings\/(services|staff)$/.test(route)) {
          await page.getByRole("button", { name: "Editar" }).first().click();
          await page.locator("input").first().waitFor();
          problems.push(...(await accessibilityProblems(page)));
          await go(page, route);
          await accessibilityProblems(page);
        }
        // La ventana de "¿Eliminar?" del panel
        if (route === "/dashboard/glowesthetic") {
          for (const tab of PANEL_TABS.slice(1)) {
            await openTab(page, tab);
            problems.push(...(await accessibilityProblems(page)));
            problems.push(...(await focusProblems(page)));
          }
          await openTab(page, "Hoy");
          await page.getByRole("button", { name: "Más" }).first().click();
          problems.push(...(await accessibilityProblems(page)));
          await page.getByRole("button", { name: "Eliminar" }).click();
          await page.getByText(/¿Eliminar/).first().waitFor();
          problems.push(...(await accessibilityProblems(page)));
          await go(page, route);
          await accessibilityProblems(page);
        }
        problems.push(...(await focusProblems(page)));
        if (problems.length) found.push(`${route}: ${[...new Set(problems)].join("; ")}`);
      }
      if (found.length) {
        console.log(found.map((f) => `      · ${f}`).join("\n"));
        throw new Error(found.join(" || "));
      }
    }, { session, reducedMotion: "reduce" });
  }

  section("Ingreso");
  async function ingresar(page, email, password) {
    await go(page, "/ingresar");
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole("button", { name: "Ingresar al panel" }).click();
  }
  const login = (slug) => [QA_USERS[slug].email, QA_PASSWORD];

  await check(browser, "Ingreso con clave incorrecta muestra error y no entra", async (page) => {
    await ingresar(page, QA_USERS["manos-de-seda"].email, "mal");
    await page.getByTestId("signin-error").getByText(/Email o clave incorrectos/).waitFor();
    if (!page.url().includes("/ingresar")) throw new Error("Entró al panel con clave incorrecta");
  }, { session: null });

  await check(browser, "Ingreso con un usuario sin negocio asignado no entra", async (page) => {
    await ingresar(page, ...login("sinnegocio"));
    await page.getByTestId("signin-error").getByText(/todavía no tiene un negocio/).waitFor();
    if (!page.url().includes("/ingresar")) throw new Error("Entró al panel sin tener negocio");
  }, { session: null });

  await check(browser, "Ingreso: sin iniciar sesión, el panel manda a /ingresar", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.waitForURL("**/ingresar?negocio=glowesthetic");
    if ((await page.getByText("María López").count()) > 0) throw new Error("Mostró datos sin sesión");
  }, { session: null });

  await check(browser, "Ingreso: /dashboard (sin negocio) lleva a /ingresar", async (page) => {
    await go(page, "/dashboard");
    await page.waitForURL("**/ingresar");
  }, { session: null });

  await check(browser, "Ingreso: un dueño no puede entrar al panel de otro negocio", async (page) => {
    await go(page, "/dashboard/manos-de-seda"); // la sesión es de Glow
    await page.getByText("No tenés acceso a este negocio").waitFor();
  });

  await check(browser, "Ingreso: cerrar sesión vuelve al inicio y el panel vuelve a pedir ingreso", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByRole("heading", { name: "Panel del negocio" }).waitFor();
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await page.waitForURL(BASE + "/");
    await go(page, "/dashboard/glowesthetic");
    await page.waitForURL("**/ingresar?negocio=glowesthetic");
  });

  await check(browser, "Ingreso: acceso discreto desde el sitio público preselecciona el negocio", async (page) => {
    await go(page, "/site/piel-suave");
    await page.getByRole("link", { name: /Soy el dueño/ }).click();
    await page.waitForURL("**/ingresar?negocio=piel-suave");
  });

  await check(browser, "Ingreso: si entra por el sitio de su negocio, el ingreso lo lleva a ese panel", async (page) => {
    await go(page, "/ingresar?negocio=piel-suave");
    await page.locator('input[type="email"]').fill(QA_USERS["piel-suave"].email);
    await page.locator('input[type="password"]').fill(QA_PASSWORD);
    await page.getByRole("button", { name: "Ingresar al panel" }).click();
    await page.waitForURL("**/dashboard/piel-suave");
  }, { session: null });

  await check(browser, "Panel de un negocio que no existe da 404", async (page) => {
    const res = await go(page, "/dashboard/no-existe");
    if (res.status() !== 404) throw new Error(`Devolvió ${res.status()} en vez de 404`);
  });

  await check(browser, "Ingreso Glow → panel real con turnos de Supabase", async (page) => {
    await ingresar(page, ...login("glowesthetic"));
    await page.waitForURL("**/dashboard/glowesthetic");
    await page.getByRole("heading", { name: "Panel del negocio" }).waitFor();
    await page.getByText("María López").first().waitFor();
    await page.getByText("Datos reales de Supabase").waitFor();
    if ((await page.getByText(/Modo ejemplo · datos de muestra/).count()) > 0) throw new Error("Muestra 'Modo ejemplo' aunque hay base de datos");
  }, { session: null });

  section("Panel sobre la base: turnos nuevos y edición");
  await check(browser, "Panel, estadísticas de Glow: números correctos y cambian al cancelar un turno", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await openTab(page, "Turnos");
    await page.getByTestId("stats-panel").waitFor();
    const txt = (id) => page.getByTestId(id).innerText();
    if ((await txt("stat-week")).trim() !== "3") throw new Error(`Turnos de la semana: se esperaba 3 y hay ${await txt("stat-week")}`);
    if (!(await txt("stat-revenue")).includes("42.000")) throw new Error(`Ingresos: se esperaba $42.000 y hay ${await txt("stat-revenue")}`);
    if (!(await txt("stat-top")).includes("Uñas semipermanentes (2)")) throw new Error(`Servicio más pedido incorrecto: ${await txt("stat-top")}`);
    if ((await txt("stat-cancelled")).trim() !== "1") throw new Error("Cancelados: se esperaba 1");
    await openTab(page, "Hoy");
    await menuAction(page.getByTestId("appointment-card").first(), "Cancelar turno");
    await page.getByText("Turno cancelado correctamente.").waitFor();
    await openTab(page, "Turnos");
    await page.waitForFunction(() => document.querySelector('[data-testid="stat-week"]')?.textContent?.trim() === "2");
    await page.waitForFunction(() => document.querySelector('[data-testid="stat-cancelled"]')?.textContent?.trim() === "2");
  });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en ${viewport.width}px: horarios pico, ocupación por profesional e ingresos por servicio coinciden con los datos`, async (page) => {
      await go(page, "/dashboard/glowesthetic");
      await openTab(page, "Turnos");
      await page.getByTestId("stats-panel").waitFor();
      const rows = async (id) => (await page.getByTestId(id).getByTestId("stat-row").allInnerTexts()).map((r) => r.replace(/\s+/g, " ").trim());
      const peak = await rows("stat-peak-hours");
      if (peak.join("|") !== "10:00 1|11:00 1|12:00 1") throw new Error(`Horarios pico: ${peak.join(" | ")}`);
      const staff = await rows("stat-staff");
      if (staff.join("|") !== "Sofía 2 turnos|Camila 1 turno") throw new Error(`Ocupación: ${staff.join(" | ")}`);
      const money = await rows("stat-service-revenue");
      if (money.join("|") !== "Uñas semipermanentes $24.000|Kapping gel $18.000") throw new Error(`Ingresos por servicio: ${money.join(" | ")}`);
      await assertFits(page);
    }, { viewport });
  }

  await check(browser, "Panel sin turnos: las estadísticas nuevas no aparecen y queda el texto amable", async (page) => {
    await go(page, "/dashboard/manos-de-seda");
    await page.getByText("Datos reales de Supabase").waitFor();
    await openTab(page, "Turnos");
    await page.getByText("Todavía no hay turnos para los próximos días").waitFor();
    if (await page.getByTestId("stat-peak-hours").count()) throw new Error("Muestra horarios pico sin turnos");
  }, { session: "manos-de-seda" });

  await check(browser, "Ingreso Manos de Seda → su propio panel sobre Supabase (sin datos de Glow)", async (page) => {
    await ingresar(page, ...login("manos-de-seda"));
    await page.waitForURL("**/dashboard/manos-de-seda");
    await page.getByRole("heading", { name: "Panel del negocio" }).waitFor();
    await page.getByText("Datos reales de Supabase").waitFor();
    if ((await page.getByText(/Modo ejemplo · datos de muestra/).count()) > 0) throw new Error("Muestra 'Modo ejemplo' aunque hay base de datos");
    if ((await page.getByText("María López").count()) > 0) throw new Error("Se mezclaron datos de Glow en otro negocio");
    await openTab(page, "Turnos");
    await until(async () => (await page.getByTestId("stat-week").innerText()).trim(), "0", "Manos de Seda debería empezar sin turnos");
  }, { session: null });

  await check(browser, "Panel: una reserva de Manos de Seda aparece en SU panel y no en el de Calma Masajes", async (page) => {
    await reservar(page, { slug: "manos-de-seda", serviceId: 101, staffId: 1, date: isoDay(0), time: "11:00", name: "Clienta Manos QA", phone: "11 7777 0000" });
    await page.getByText("Reserva confirmada").waitFor();
    await go(page, "/dashboard/manos-de-seda");
    await page.getByText("Clienta Manos QA").first().waitFor();
    await page.getByText("Tel: +5491177770000").waitFor();
    await setSession(page, "calma-masajes");
    await go(page, "/dashboard/calma-masajes");
    await page.getByText("Datos reales de Supabase").waitFor();
    if ((await page.getByText("Clienta Manos QA").count()) > 0) throw new Error("Se mezclaron datos entre negocios");
  }, { session: "manos-de-seda" });

  await check(browser, "Reserva: los horarios ya ocupados no se ofrecen al reservar", async (page) => {
    const slot = { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(7), time: "09:00", name: "Clienta Ocupa Horario", phone: "11 8888 0000" };
    await reservar(page, slot);
    await page.getByText("Reserva confirmada").waitFor();
    await go(page, `/site/glowesthetic/booking?serviceId=101&staffId=1&date=${isoDay(7)}`);
    await page.locator('a[href*="time=10:00"]').first().waitFor();
    if ((await page.locator('a[href*="time=09:00"]').count()) > 0) throw new Error("Ofrece las 09:00, que ya están ocupadas");
    if ((await page.locator('a[href*="time=09:30"]').count()) > 0) throw new Error("Ofrece las 09:30, que se pisan con el turno de 09:00");
  });

  await check(browser, "Panel: a las 22:30 de Argentina el panel muestra el día de hoy (no el de mañana en UTC)", async (page) => {
    await page.clock.setFixedTime(new Date("2026-12-01T01:30:00Z")); // 30/11/2026 22:30 en Buenos Aires
    await go(page, "/dashboard/glowesthetic");
    await page.getByRole("heading", { name: "Panel del negocio" }).waitFor();
    await page.getByTestId("date-nav").getByText("lun 30/11").waitFor();
    if ((await page.getByTestId("date-nav").getByText("mar 1/12").count()) > 0) throw new Error("Muestra el día siguiente por usar hora UTC");
    await page.getByTestId("reminders").getByText(/Martes 1 de diciembre/).waitFor(); // eso es "mañana"
  }, { timezoneId: "America/Argentina/Buenos_Aires" });

  await check(browser, "Panel: crear un turno desde el panel lo guarda en Supabase", async (page) => {
    await go(page, "/dashboard/glowesthetic/new-appointment");
    await page.locator('input[placeholder^="Ej:"]').fill("Alta Panel QA");
    await page.locator("select").nth(0).selectOption("1");
    await page.locator("select").nth(1).selectOption("1");
    await page.getByText("Horarios disponibles").waitFor();
    await page.locator("button", { hasText: /^\d\d:\d\d$/ }).first().click();
    await page.getByRole("button", { name: "Crear turno" }).click();
    await page.waitForURL("**/dashboard/glowesthetic");
    await page.getByText("Alta Panel QA").first().waitFor();
  });

  await check(browser, "Panel: 'Nuevo turno' rechaza nombres con etiquetas o larguísimos y avisa en español", async (page) => {
    await go(page, "/dashboard/glowesthetic/new-appointment");
    const input = page.locator('input[placeholder^="Ej:"]');
    if ((await input.getAttribute("maxlength")) !== "80") throw new Error("El nombre del cliente no tiene largo máximo");
    await page.locator("select").nth(0).selectOption("1");
    await page.locator("select").nth(1).selectOption("1");
    await page.getByText("Horarios disponibles").waitFor();
    await page.locator("button", { hasText: /^\d\d:\d\d$/ }).first().click();
    await input.fill("<script>alert(1)</script>");
    await page.getByRole("button", { name: "Crear turno" }).click();
    await page.getByText(/Ingresá el nombre del cliente sin los signos/).first().waitFor();
    await input.evaluate((el) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, "X".repeat(200));
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await page.getByRole("button", { name: "Crear turno" }).click();
    await page.getByText(/Ingresá el nombre del cliente con hasta 80 letras/).first().waitFor();
    if (!page.url().includes("new-appointment")) throw new Error("Salió de la pantalla con un nombre inválido");
  });

  // Profesionales que ofrece la lista "Personal" / "Empleado" (sin la opción vacía).
  const staffOptions = (page) =>
    page.locator("select").nth(1).locator("option:not([value=''])").evaluateAll((els) => els.map((e) => e.textContent.trim().split(" (")[0]));
  // La lista puede tardar en actualizarse mientras cargan los datos: se espera a que muestre
  // lo esperado y recién si no llega se informa qué ofrece.
  const waitForStaff = async (page, names, context) => {
    try {
      await page.waitForFunction((expected) => {
        const select = document.querySelectorAll("select")[1];
        if (!select) return false;
        const found = [...select.options].filter((o) => o.value !== "").map((o) => o.textContent.trim().split(" (")[0]);
        return found.join(",") === expected;
      }, names.join(","), { timeout: 15000 });
    } catch {
      throw new Error(`${context} se esperaba ${names} y se ofrece ${await staffOptions(page)}`);
    }
  };
  const expectStaff = async (page, serviceId, names) => {
    await page.locator("select").nth(0).locator(`option[value="${serviceId}"]`).waitFor({ state: "attached" });
    await page.locator("select").nth(0).selectOption(String(serviceId));
    await waitForStaff(page, names, `Para el servicio ${serviceId}`);
  };

  await check(browser, "Panel, nuevo turno en Glow: ofrece a quien hace cada servicio (y a todos si no se sabe)", async (page) => {
    await go(page, "/dashboard/glowesthetic/new-appointment");
    await expectStaff(page, 1, ["Sofía", "Camila"]); // servicio viejo, solo está en la base
    await expectStaff(page, 103, ["Sofía"]);
    await page.locator('input[placeholder^="Ej:"]').fill("Alta Glow 103 QA");
    await page.locator("select").nth(1).selectOption("1");
    await page.locator('input[type="date"]').fill(isoDay(0));
    await page.locator("button", { hasText: /^\d\d:\d\d$/ }).last().click();
    await page.getByRole("button", { name: "Crear turno" }).click();
    await page.waitForURL("**/dashboard/glowesthetic");
    await page.getByText("Alta Glow 103 QA").first().waitFor();
  });

  await check(browser, "Panel, nuevo turno en Manos de Seda: muestra profesionales y guarda el turno", async (page) => {
    await go(page, "/dashboard/manos-de-seda/new-appointment");
    await expectStaff(page, 2201, ["Marina"]);
    await expectStaff(page, 2101, ["Lucía"]);
    await page.locator('input[placeholder^="Ej:"]').fill("Alta Manos QA");
    await page.locator("select").nth(1).selectOption("201");
    await page.getByText("Horarios disponibles").waitFor();
    await page.locator("button", { hasText: /^\d\d:\d\d$/ }).first().click();
    await page.getByRole("button", { name: "Crear turno" }).click();
    await page.waitForURL("**/dashboard/manos-de-seda");
    await page.getByText("Alta Manos QA").first().waitFor();
    await page.getByText("Datos reales de Supabase").waitFor();
  }, { session: "manos-de-seda" });

  await check(browser, "Panel, editar turno en Manos de Seda: muestra profesionales y guarda quien se ve en la lista", async (page) => {
    await go(page, "/dashboard/manos-de-seda");
    const card = page.getByTestId("appointment-card").filter({ hasText: "Alta Manos QA" });
    await card.getByRole("link", { name: "Editar" }).click();
    await page.waitForURL("**/edit-appointment/*");
    const staffSelect = page.locator("select").nth(1);
    // Antes de cargar el turno la lista muestra a todo el equipo: hay que esperar la lista filtrada.
    await waitForStaff(page, ["Lucía"], "Al abrir el turno");
    await page.waitForFunction(() => document.querySelectorAll("select")[1]?.value === "201");
    await expectStaff(page, 2201, ["Marina"]);
    if ((await staffSelect.inputValue()) !== "202") throw new Error("Cambió el servicio y no pasó a quien lo hace");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await page.waitForURL("**/dashboard/manos-de-seda");
    await card.getByText("Pedicura clásica").first().waitFor();
    await card.getByText("Marina").first().waitFor();
  }, { session: "manos-de-seda", data: [{ business_id: 2, customer: "Alta Manos QA", date: isoDay(0), time: "09:00", service_id: 2101, staff_id: 201 }] });

  // Tarea 159: en los 9 negocios, cualquier servicio real ofrece al menos un profesional
  for (const slug of ["glowesthetic", "manos-de-seda", "calma-masajes", "piel-suave", "brisa-spa", "barberia-don-ciro", "tijera-viva", "estudio-lima", "centro-raiz"]) {
    await check(browser, `Panel, nuevo turno en ${slug}: cada servicio ofrece al menos un profesional`, async (page) => {
      // Calma queda vacío en la base simulada (lo usa "Primeros pasos"): se le cargan sus datos acá
      if (slug === "calma-masajes") {
        const post = (table, rows) => fetch(`http://localhost:${MOCK_PORT}/rest/v1/${table}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(rows) });
        await post("services", [101, 102, 103, 201].map((n) => ({ id: 3000 + n, name: `Servicio ${n}`, duration: 60, price: 10000, business_id: 3 })));
        await post("staff", [{ id: 301, name: "Diego", start_hour: "10:00", end_hour: "19:00", business_id: 3 }, { id: 302, name: "Ana", start_hour: "12:00", end_hour: "21:00", business_id: 3 }]);
      }
      await go(page, `/dashboard/${slug}/new-appointment`);
      const values = async () => page.locator("select").nth(0).locator("option").evaluateAll((os) => os.map((o) => o.value).filter((v) => v !== ""));
      await page.waitForFunction(() => document.querySelectorAll("select")[0]?.querySelectorAll("option").length > 1);
      // La lista de servicios se vuelve a armar cuando llegan los datos de la base: esperar a que se quede quieta
      let ids = await values();
      for (let quiet = 0; quiet < 3; ) {
        await page.waitForTimeout(700);
        const now = await values();
        quiet = now.join() === ids.join() ? quiet + 1 : 0;
        ids = now;
      }
      if (ids.length === 0) throw new Error("No hay servicios para elegir");
      for (const id of ids) {
        await page.locator("select").nth(0).selectOption(id);
        await page.waitForFunction(() => [...(document.querySelectorAll("select")[1]?.options ?? [])].some((o) => o.value !== ""), null, { timeout: 15000 })
          .catch(() => { throw new Error(`El servicio ${id} no ofrece ningún profesional`); });
      }
    }, { session: slug });
  }

  section("Panel: mi cuenta");
  async function cambiarClave(page, password, { repeat = password, current = QA_PASSWORD } = {}) {
    await page.locator('input[name="current-password"]').fill(current);
    await page.locator('input[name="new-password"]').fill(password);
    await page.locator('input[name="repeat-password"]').fill(repeat);
    await page.getByRole("button", { name: "Cambiar clave" }).click();
  }

  await check(browser, "Portada en 390px: la cantidad de negocios y el orden entran en una sola línea", async (page) => {
    await goHome(page);
    const count = await page.getByTestId("business-count").boundingBox();
    const label = await page.locator("#negocios label").getByText("Orden").boundingBox();
    const select = await page.getByLabel("Orden").boundingBox();
    if (count.height > 24 || label.height > 24) throw new Error(`Se parte en dos líneas (${count.height}, ${label.height})`);
    const middle = (box) => box.y + box.height / 2;
    if (Math.abs(middle(count) - middle(select)) > 3 || Math.abs(middle(label) - middle(select)) > 3) throw new Error("La fila está desalineada");
    if (count.x + count.width > label.x || select.x + select.width > 390) throw new Error("La cantidad y el selector se pisan o se salen");
    await assertFits(page);
  }, { viewport: VIEWPORTS[0], session: null });

  await check(browser, "Configuración en 390px: mismo estilo que Hoy (fondo, botón de volver grande, tarjetas) y barra de pestañas abajo", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByTestId("panel-tabbar").waitFor();
    const hoyBackground = await page.locator("main").first().evaluate((el) => getComputedStyle(el).backgroundColor);
    for (const [route, ready] of [["settings", () => page.getByRole("heading", { level: 1 })],
      ["settings/services", () => page.getByText("Nail Art").first()],
      ["settings/staff", () => page.getByText("Sofía").first()],
      ["settings/account", () => page.locator('input[name="current-password"]')]]) {
      await go(page, `/dashboard/glowesthetic/${route}`);
      await ready().waitFor({ state: "attached" });
      const shell = page.getByTestId("settings-shell");
      const background = await shell.evaluate((el) => getComputedStyle(el).backgroundColor);
      if (background !== hoyBackground) throw new Error(`${route}: el fondo es ${background} y el de Hoy ${hoyBackground}`);
      const back = await page.getByTestId("settings-back").boundingBox();
      if (!back || back.height < 44) throw new Error(`${route}: el botón de volver mide ${back?.height}px de alto`);
      const bar = page.getByTestId("settings-tabbar");
      const links = await bar.getByRole("link").allInnerTexts();
      if (links.map((t) => t.trim()).join("|") !== "Hoy|Turnos|Servicios|Mi página|Más") throw new Error(`${route}: pestañas ${links.join(", ")}`);
      const box = await bar.boundingBox();
      if (Math.abs(box.y + box.height - 844) > 2) throw new Error(`${route}: la barra no está pegada abajo (${box.y + box.height})`);
      if ((await page.locator("main [class*='bg-slate-'], main [class*='text-emerald-'], main [class*='text-sky-']").count()) !== 0) throw new Error(`${route}: quedan colores sueltos`);
      await assertFits(page);
    }
    // La barra de abajo vuelve al panel en la pestaña elegida
    await go(page, "/dashboard/glowesthetic/settings");
    await page.getByTestId("settings-tabbar").getByRole("link", { name: "Turnos" }).click();
    await page.waitForURL("**/dashboard/glowesthetic");
    await page.getByRole("tab", { name: "Turnos", selected: true }).waitFor();
  }, { viewport: VIEWPORTS[0] });

  await check(browser, "Cambiar clave: claves cortas o distintas muestran error", async (page) => {
    await go(page, "/dashboard/glowesthetic/settings");
    await page.getByRole("link", { name: /Mi cuenta/ }).click();
    await page.waitForURL("**/settings/account");
    const error = page.getByTestId("password-error");
    await cambiarClave(page, "clave-larga-1", { current: "" });
    await error.getByText(/Escribí tu clave actual/).waitFor();
    await cambiarClave(page, "corta");
    await error.getByText(/al menos 8 caracteres/).waitFor();
    await cambiarClave(page, "clave-larga-1", { repeat: "clave-larga-2" });
    await error.getByText(/no coinciden/).waitFor();
    if ((await page.getByTestId("password-success").count()) > 0) throw new Error("Dice que cambió la clave");
  });

  await check(browser, "Cambiar clave: con la clave actual incorrecta avisa y no cambia nada", async (page) => {
    await go(page, "/dashboard/glowesthetic/settings/account");
    await cambiarClave(page, "clave-nueva-qa", { current: "no-es-mi-clave" });
    await page.getByTestId("password-error").getByText(/La clave actual no es correcta/).waitFor();
    if ((await page.getByTestId("password-success").count()) > 0) throw new Error("Dice que cambió la clave");
    await assertFits(page);
    // La clave nueva no sirve para ingresar y la sesión sigue abierta
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await page.waitForURL(BASE + "/");
    await ingresar(page, QA_USERS.glowesthetic.email, "clave-nueva-qa");
    await page.getByTestId("signin-error").getByText(/Email o clave incorrectos/).waitFor();
    await ingresar(page, ...login("glowesthetic")); // la de siempre sigue sirviendo
    await page.waitForURL("**/dashboard/glowesthetic");
  });

  await check(browser, "Cambiar clave: se cambia y sirve para volver a ingresar", async (page) => {
    await go(page, "/dashboard/glowesthetic/settings/account");
    await cambiarClave(page, "clave-nueva-qa");
    await page.getByTestId("password-success").waitFor();
    await cambiarClave(page, "clave-nueva-qa", { current: "clave-nueva-qa" });
    await page.getByTestId("password-error").getByText(/distinta de la actual/).waitFor();
    await go(page, "/dashboard/glowesthetic");
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await page.waitForURL(BASE + "/");
    await ingresar(page, ...login("glowesthetic")); // la clave vieja ya no sirve
    await page.getByTestId("signin-error").getByText(/Email o clave incorrectos/).waitFor();
    await ingresar(page, QA_USERS.glowesthetic.email, "clave-nueva-qa");
    await page.waitForURL("**/dashboard/glowesthetic");
  });

  await check(browser, "Cambiar clave sin iniciar sesión manda a /ingresar", async (page) => {
    await go(page, "/dashboard/glowesthetic/settings/account");
    await page.waitForURL("**/ingresar?negocio=glowesthetic");
  }, { session: null });

  section("Panel: tamaño de pantalla");
  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en ${viewport.width}px: sin scroll horizontal ni texto cortado, botones grandes`, async (page) => {
      // Un turno con nombre y teléfono largos no tiene que romper la pantalla
      await reservar(page, { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(0), time: viewport.width < 500 ? "17:00" : "17:30",
        name: "Maximiliana Fernández de la Santísima Trinidad Rodríguez", phone: "+54 9 11 5555 0000" });
      await page.getByText("Reserva confirmada").waitFor();
      await go(page, "/dashboard/glowesthetic");
      await page.getByTestId("appointment-card").first().waitFor();
      await assertFits(page);
      const controls = page.locator('[data-testid="appointment-card"] a, [data-testid="appointment-card"] button, [data-testid="date-nav"] button, nav[aria-label="Acciones del panel"] a, nav[aria-label="Acciones del panel"] button');
      const small = await controls.evaluateAll((els) => els
        .filter((e) => { const b = e.getBoundingClientRect(); return b.height < 43.5 || b.width < 43.5; })
        .map((e) => e.textContent.trim()));
      if (small.length) throw new Error(`Botones demasiado chicos: ${small.join(", ")}`);
      for (const tab of PANEL_TABS.slice(1)) {
        await openTab(page, tab);
        await assertFits(page);
      }
      await openTab(page, "Hoy");
      await page.getByRole("button", { name: "Más" }).first().click();
      await assertFits(page);
      const options = await page.locator('[data-testid="appointment-card"] [role="group"] > *').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
      if (!options.length || options.some((height) => height < 43.5)) throw new Error(`Opciones del menú demasiado chicas: ${options.join(", ")}`);
      await page.getByRole("button", { name: "Eliminar" }).click();
      await page.getByText("¿Eliminar este turno?").waitFor();
      await assertFits(page);
    }, { viewport });
  }

  await check(browser, "Panel en 390x844: el primer turno de 'Hoy' se ve sin scroll, con la navegación del día en una sola fila", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    const first = page.getByTestId("appointment-card").first();
    await first.waitFor();
    // La barra de abajo ocupa ~72px: el principio del turno (nombre y hora) tiene que quedar por encima
    const top = await first.evaluate((el) => Math.round(el.getBoundingClientRect().top));
    const barTop = await page.getByTestId("panel-tabbar").evaluate((el) => Math.round(el.getBoundingClientRect().top));
    if (top + 48 > barTop) throw new Error(`El primer turno empieza a ${top}px y la barra de abajo a ${barTop}px: no se ve en la primera pantalla`);
    // ‹ fecha › y "Ir a hoy" en una sola fila
    const rows = await page.getByTestId("date-nav").locator("> *").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    if (new Set(rows).size !== 1) throw new Error(`La navegación del día ocupa varias filas: ${rows.join(", ")}`);
    // Las acciones del panel, en una sola fila
    const actions = await page.locator('nav[aria-label="Acciones del panel"] > *').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    if (new Set(actions).size !== 1) throw new Error(`Las acciones del panel ocupan varias filas: ${actions.join(", ")}`);
    await page.getByRole("button", { name: /Día siguiente/ }).click();
    await assertFits(page);
  }, { viewport: VIEWPORTS[0] });

  await check(browser, "Portada en 390x844: rubros y zonas en una fila cada uno y el primer negocio se ve sin scroll", async (page) => {
    await go(page, "/");
    await page.locator('[data-testid="carousel-track"][data-ready]').waitFor();
    await page.waitForTimeout(1500); // termina la entrada animada
    const rows = await page.evaluate(() => ["rubro-chips", "zone-chips"].map((id) => {
      const box = document.querySelector(`[data-testid="${id}"]`);
      const chips = [...box.querySelectorAll("button")].map((b) => Math.round(b.getBoundingClientRect().top));
      return { id, tops: new Set(chips).size, scrolls: box.scrollWidth > box.clientWidth, mask: getComputedStyle(box).maskImage || getComputedStyle(box).webkitMaskImage };
    }));
    for (const row of rows) {
      if (row.tops !== 1) throw new Error(`${row.id}: los chips ocupan ${row.tops} filas`);
      if (!row.scrolls) throw new Error(`${row.id}: no se desliza`);
      if (!/gradient/.test(row.mask)) throw new Error(`${row.id}: falta el degradé que avisa que hay más`);
    }
    // "Orden" junto al contador; "Explorar" y "Ver todos como lista" en una fila
    const tops = await page.evaluate(() => {
      const top = (el) => Math.round(el.getBoundingClientRect().top);
      return {
        status: top(document.querySelector('#negocios [role="status"]')),
        order: top(document.querySelector('#negocios select')),
        explore: top(document.querySelector('[data-testid="explore-open"]')),
        list: top([...document.querySelectorAll("#negocios button")].find((b) => /Ver todos como lista/.test(b.textContent))),
      };
    });
    if (Math.abs(tops.status - tops.order) > 12) throw new Error(`El contador y 'Orden' están en filas distintas (${tops.status}, ${tops.order})`);
    if (Math.abs(tops.explore - tops.list) > 4) throw new Error(`'Explorar' y 'Ver todos como lista' están en filas distintas (${tops.explore}, ${tops.list})`);
    // Zonas táctiles de 44px o más
    const small = await page.locator('#negocios [data-testid="rubro-chips"] button, #negocios [data-testid="zone-chips"] button, [data-testid="explore-open"], #negocios select').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.textContent.trim()));
    if (small.length) throw new Error(`Zonas táctiles chicas: ${small.join(", ")}`);
    // El primer negocio, a la vista
    const first = await page.locator('[data-testid="carousel-track"] a[href^="/site/"]').first().evaluate((el) => Math.round(el.getBoundingClientRect().top));
    if (first > 844 - 120) throw new Error(`El primer negocio empieza a ${first}px: no se ve en la primera pantalla`);
    // Con teclado el foco se ve
    await page.getByRole("button", { name: "Todos", exact: true }).focus();
    const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    if (outline === "none") throw new Error("El foco no se ve en los rubros");
    // Elegir un rubro que está lejos lo deja a la vista y los filtros siguen andando
    await page.getByRole("button", { name: "Peluquería", exact: true }).scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Peluquería", exact: true }).click();
    await until(() => page.locator('a[href^="/site/"]').count(), 1, "El filtro Peluquería no dejó 1 negocio");
    await assertFits(page);
  }, { viewport: VIEWPORTS[0], session: null });

  // Ninguna pantalla se desborda en el celular. Anota todas las fallas antes de frenar.
  section("Todas las pantallas: desbordes y formatos");
  const noOverflow = async (page, found, where) => {
    try { await assertFits(page); } catch (error) { found.push(`${where}: ${error.message}`); }
    found.push(...(await clippedPlaceholders(page)).map((problem) => `${where}: ${problem}`));
  };
  const reportOverflow = (found) => {
    if (!found.length) return;
    console.log(found.map((f) => `      · ${f}`).join("\n"));
    throw new Error(found.join(" | "));
  };
  // Un nombre largo y sin espacios, como el que cualquiera puede escribir al reservar
  const LONG_NAME = "Maximilianaaaaaaaaaaaaaaaaaaaaaa Fernández-Etchegoyen de la Santísima Trinidad";

  for (const viewport of PHONES) {
    await check(browser, `Sin desbordes en ${viewport.width}px: portada, /negocios, sitios, servicios, reserva e ingreso`, async (page) => {
      const found = [];
      const visit = async (route) => { await go(page, route); await noOverflow(page, found, route); };
      await visit("/");
      await page.getByRole("button", { name: "Ver todos como lista" }).click();
      await noOverflow(page, found, "/ (lista)");
      await page.getByPlaceholder(/Buscar/).fill("nada que exista".repeat(4));
      await noOverflow(page, found, "/ (sin resultados)");
      for (const route of ["/negocios", "/terminos", "/privacidad", "/ingresar", "/no-existe"]) await visit(route);
      await page.waitForLoadState("networkidle");
      await go(page, "/ingresar");
      await page.waitForLoadState("networkidle");
      await page.locator('input[type="email"]').fill("alguien-con-un-correo-larguisimo@ejemplo-de-negocio.com.ar");
      await page.locator('input[type="password"]').fill("mala");
      await page.getByRole("button", { name: "Ingresar al panel" }).click();
      await page.getByTestId("signin-error").waitFor();
      await noOverflow(page, found, "/ingresar (error)");
      for (const { slug, categories } of businesses) {
        const service = categories[0].services[0];
        const booking = `/site/${slug}/booking`;
        const query = `serviceId=${service.id}&staffId=${service.staffIds[0]}&date=${isoDay(9)}`;
        await visit(`/site/${slug}`);
        await visit(`/site/${slug}/services`);
        await visit(`${booking}?serviceId=${service.id}`);
        await go(page, `${booking}?${query}`);
        await page.locator('a[href*="time="]').first().waitFor();
        await noOverflow(page, found, `${booking} (horarios)`);
        await visit(`${booking}/confirmation?${query}&time=12:00`);
        await visit(`${booking}/confirmation`);
      }
      const slot = viewport.width === 390 ? "12:00" : "14:00";
      await go(page, `/site/glowesthetic/booking/confirmation?serviceId=101&staffId=1&date=${isoDay(11)}&time=${slot}`);
      await page.waitForLoadState("networkidle");
      await page.getByRole("button", { name: "Confirmar reserva" }).click();
      await page.getByTestId("booking-error").waitFor();
      await noOverflow(page, found, "reserva sin datos");
      await page.locator('input[name="customer"]').fill(LONG_NAME);
      await page.locator('input[name="phone"]').fill("+54 9 11 5555 0000");
      await page.getByRole("button", { name: "Confirmar reserva" }).click();
      await page.getByText("Reserva confirmada").waitFor();
      await noOverflow(page, found, "reserva confirmada");
      reportOverflow(found);
    }, { viewport, session: null });

    const LONG_ROWS = [
      { customer: LONG_NAME, customer_phone: "+54 9 11 5555 0000", date: isoDay(0), time: "17:00", status: "pending" },
      { customer: LONG_NAME, customer_phone: "+54 9 11 5555 0000", date: isoDay(1), time: "17:00" },
    ];
    await check(browser, `Sin desbordes en ${viewport.width}px: el panel y todas sus pantallas`, async (page) => {
      const found = [];
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      for (const tab of PANEL_TABS) {
        await openTab(page, tab);
        await noOverflow(page, found, `panel (${tab})`);
      }
      await openTab(page, "Hoy");
      const card = page.getByTestId("appointment-card").filter({ hasText: "Maximiliana" });
      await menuAction(card, "Eliminar");
      await noOverflow(page, found, "panel (¿Eliminar?)");
      for (const [route, ready] of [["new-appointment", () => page.locator('select option[value="103"]').first()],
        ["edit-appointment/900", () => page.getByRole("button", { name: "Guardar cambios" })],
        ["settings", () => page.getByRole("heading", { level: 1 })],
        ["settings/services", () => page.getByText("Nail Art").first()],
        ["settings/staff", () => page.getByText("Sofía").first()],
        ["settings/account", () => page.locator('input[name="current-password"]')]]) {
        await go(page, `/dashboard/glowesthetic/${route}`);
        await ready().waitFor({ state: "attached" });
        await noOverflow(page, found, route);
        if (/services|staff/.test(route)) {
          await page.getByRole("button", { name: "Editar" }).first().click();
          await noOverflow(page, found, `${route} (editando)`);
        }
      }
      reportOverflow(found);
    }, { data: LONG_ROWS, viewport });
  }

  // Barrido de TODAS las pantallas a 390px: las públicas (incluidas las de rubro y zona del sitemap) y las
  // del panel. Ninguna se desliza hacia el costado y ningún botón mide menos de 40px de alto.
  const shortButtons = (page) => page.evaluate(() => [...document.querySelectorAll('button, [role="button"], [role="tab"], select, input[type="submit"], input[type="button"], .ui-btn')]
    .filter((el) => el.offsetHeight > 1 && el.offsetHeight < 40 && getComputedStyle(el).visibility !== "hidden"
      && !el.closest("nextjs-portal, [aria-hidden='true'], [inert]")
      // Un dibujo de botón dentro de un link (las tarjetas): lo que se toca es el link entero.
      && !(el.parentElement.closest("a[href]")?.offsetHeight >= 40))
    .map((el) => `botón de ${el.offsetHeight}px de alto: "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)}"`));
  // axe-core: lo grave y crítico hace fallar; lo moderado y leve se avisa al final.
  const axeMinor = new Map();
  const axeProblems = async (page) => {
    await settle(page);
    const { violations } = await new AxeBuilder({ page }).exclude("nextjs-portal").analyze();
    const serious = (v) => v.impact === "serious" || v.impact === "critical";
    violations.filter((v) => !serious(v)).forEach((v) => axeMinor.set(v.id, v.help));
    return violations.filter(serious).map((v) => `axe ${v.id} (${v.nodes.length}): ${v.nodes[0].target.join(" ")}`);
  };
  const sweep = async (page, routes) => {
    const found = [];
    for (const route of routes) {
      await go(page, route);
      await page.waitForLoadState("networkidle");
      await page.waitForFunction(() => !document.querySelector('[data-testid$="skeleton"]'));
      await noOverflow(page, found, route);
      found.push(...[...new Set(await shortButtons(page))].map((problem) => `${route}: ${problem}`));
      found.push(...(await axeProblems(page)).map((problem) => `${route}: ${problem}`));
    }
    if (axeMinor.size) console.log(`      · axe, moderado o leve: ${[...axeMinor.keys()].join(", ")}`);
    reportOverflow(found);
  };
  await check(browser, "Barrido en 390px: todas las pantallas públicas sin scroll horizontal y con botones de 40px o más, sin fallas graves de axe", async (page) => {
    const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
    const listed = [...sitemap.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || "/");
    const { slug, categories } = businesses[0];
    const service = categories[0].services[0];
    const query = `serviceId=${service.id}&staffId=${service.staffIds[0]}`;
    await sweep(page, [...new Set([...listed, "/privacidad", "/terminos", "/estado", "/guardados", "/mis-turnos", "/ingresar", "/no-existe",
      ...businesses.map((b) => `/site/${b.slug}`), `/site/${slug}/services`, `/site/${slug}/booking?${query}`,
      `/site/${slug}/booking/confirmation?${query}&date=${isoDay(3)}&time=10:00`])]);
  // Sin animaciones: axe mide los colores ya quietos (no a mitad de la aparición al bajar).
  }, { session: null, reducedMotion: "reduce" });
  await check(browser, "Barrido en 390px: todas las pantallas del panel sin scroll horizontal y con botones de 40px o más, sin fallas graves de axe", async (page) => {
    await sweep(page, ["", "/new-appointment", "/edit-appointment/1", "/settings", "/settings/services", "/settings/staff", "/settings/account"]
      .map((route) => `/dashboard/glowesthetic${route}`));
    // Las otras dos pestañas del panel no tienen dirección propia: se abren y se revisan aparte.
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    const found = [];
    for (const tab of PANEL_TABS.slice(1)) {
      await openTab(page, tab);
      found.push(...(await axeProblems(page)).map((problem) => `panel (${tab}): ${problem}`));
    }
    reportOverflow(found);
  }, { reducedMotion: "reduce" });

  // Como puede venir de la base: hora con segundos
  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en ${viewport.width}px: 'Mi código QR' se lee, cambia con servicio y profesional e imprime el cartel`, async (page) => {
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      await openTab(page, "Mi página");
      const qr = page.getByTestId("qr-poster");
      const svg = qr.getByRole("img", { name: /Código QR/ });
      await until(() => scanQr(svg), `${BASE}/site/glowesthetic`, "El QR no lleva a la página del negocio");
      const glow = business0(businesses, "glowesthetic");
      const service = glow.categories[0].services[0];
      const person = glow.staff.find((s) => service.staffIds.includes(s.id));
      await qr.getByLabel("Servicio").selectOption(String(service.id));
      await qr.getByLabel("Profesional").selectOption(String(person.id));
      const link = `${BASE}/site/glowesthetic/booking?servicio=${service.id}&profesional=${person.id}`;
      await until(() => scanQr(svg), link, "El QR no lleva al servicio y la persona elegidos");
      await until(() => qr.getByTestId("qr-link").innerText(), link, "El link escrito no coincide");
      await page.evaluate(() => { window.print = () => { window.__printed = document.body.dataset.print; }; });
      await qr.getByRole("button", { name: "Imprimir cartel" }).click();
      await until(() => page.evaluate(() => window.__printed), "poster", "No pidió imprimir el cartel");
      await assertFits(page);
      await page.emulateMedia({ media: "print" });
      const poster = page.getByTestId("print-poster");
      if (!(await poster.isVisible()) || (await page.getByTestId("print-agenda").isVisible())) throw new Error("Al imprimir no sale solo el cartel");
      if (!(await poster.innerText()).includes(glow.name)) throw new Error("El cartel no tiene el nombre del negocio");
      if ((await scanQr(poster.locator("svg"))) !== link) throw new Error("El QR del cartel es distinto");
      if ((await poster.getByTestId("poster-initial").innerText()) !== glow.name.charAt(0)) throw new Error("El cartel no tiene la inicial");
      // En A5 y en A4 el cartel entra en una sola hoja de ese tamaño (medidas del PDF en puntos).
      for (const [paper, width] of [["a5", 420], ["a4", 595]]) {
        await page.emulateMedia({ media: "screen" });
        await qr.getByLabel("Tamaño del cartel").selectOption(paper);
        await qr.getByRole("button", { name: "Imprimir cartel" }).click();
        await until(() => page.evaluate(() => document.body.dataset.paper), paper, "No quedó elegido el tamaño");
        await page.emulateMedia({ media: "print" });
        const file = await page.pdf({ preferCSSPageSize: true, printBackground: true });
        if (process.env.QA_PDF_DIR) fs.writeFileSync(`${process.env.QA_PDF_DIR}/cartel-${paper}.pdf`, file);
        const pdf = file.toString("latin1");
        const pages = pdf.match(/\/Type\s*\/Page(?!s)/g)?.length;
        if (pages !== 1) throw new Error(`El cartel ${paper} sale en ${pages} hojas`);
        const box = Number(pdf.match(/\/MediaBox\s*\[\s*0 0 ([\d.]+)/)?.[1]);
        if (Math.abs(box - width) > 3) throw new Error(`La hoja de ${paper} mide ${box} puntos de ancho`);
      }
    }, { viewport });
  }

  await check(browser, "Link directo: ?servicio y ?profesional dejan todo elegido en la reserva", async (page) => {
    const glow = business0(businesses, "glowesthetic");
    const service = glow.categories[0].services[0];
    const person = glow.staff.find((s) => service.staffIds.includes(s.id));
    await go(page, `/site/glowesthetic/booking?servicio=${service.id}&profesional=${person.id}`);
    await page.getByRole("heading", { name: "Elegí fecha y hora" }).waitFor();
    await page.getByText(`Profesional seleccionada: ${person.name}`).waitFor();
    await go(page, `/site/glowesthetic/booking?profesional=${person.id}`);
    await page.getByTestId("staff-link").getByRole("link", { name: service.name }).click();
    await page.getByText(`Profesional seleccionada: ${person.name}`).waitFor();
    await assertFits(page);
  });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en ${viewport.width}px: 'Compartir mi página' muestra el link y copia el link y los textos`, async (page) => {
      await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      await openTab(page, "Mi página");
      const card = page.getByTestId("share-card");
      const link = `${BASE}/site/glowesthetic`;
      await until(async () => (await card.getByTestId("share-link").innerText()).trim(), link, "El link público no es el del negocio");
      const copied = () => page.evaluate(() => navigator.clipboard.readText());
      await card.getByRole("button", { name: "Copiar link" }).click();
      await card.getByText("Link copiado.").waitFor();
      await until(copied, link, "No se copió el link");
      for (const [id, button] of [["instagram", "Copiar texto para la bio de instagram"], ["whatsapp", "Copiar texto para mandar por whatsapp"]]) {
        await card.getByRole("button", { name: button }).click();
        const shown = await card.getByTestId(`share-${id}`).locator("p").innerText();
        if (!shown.includes("Glow Esthetic") || !shown.includes(link)) throw new Error(`El texto de ${id} no tiene el nombre y el link: ${shown}`);
        await until(copied, shown, `No se copió el texto de ${id}`);
      }
      const href = new URL(await card.getByRole("link", { name: "Compartir por WhatsApp" }).getAttribute("href"));
      if (href.origin !== "https://wa.me" || href.pathname !== "/" || !href.searchParams.get("text").includes(link)) throw new Error(`Link de WhatsApp incorrecto: ${href}`);
      // Si el navegador no deja copiar, lo explica
      await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error("bloqueado")); });
      await card.getByRole("button", { name: "Copiar link" }).click();
      await card.getByText(/No se pudo copiar/).waitFor();
      await assertFits(page);
    }, { viewport });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en ${viewport.width}px: 'Mi link' tiene Compartir y Descargar QR (imagen PNG con el nombre del negocio)`, async (page) => {
      await page.addInitScript(() => {
        window.__shared = [];
        navigator.share = (data) => {
          window.__shared.push(data);
          return window.__shareFail ? Promise.reject(new DOMException("cerrado", "AbortError")) : Promise.resolve();
        };
      });
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      await openTab(page, "Mi página");
      const card = page.getByTestId("share-card");
      const link = `${BASE}/site/glowesthetic`;
      await card.getByRole("button", { name: "Copiar link" }).waitFor();
      // Compartir: abre el menú del teléfono con el link; cerrarlo sin elegir no da error
      await card.getByRole("button", { name: "Compartir", exact: true }).click();
      const shared = await page.evaluate(() => window.__shared);
      if (shared.length !== 1 || shared[0].url !== link || !shared[0].title.includes("Glow Esthetic")) throw new Error(`Compartir: ${JSON.stringify(shared)}`);
      await page.evaluate(() => { window.__shareFail = true; });
      await card.getByRole("button", { name: "Compartir", exact: true }).click();
      if (await card.getByText(/No se pudo copiar/).count()) throw new Error("Cerrar el menú sin elegir mostró un error");
      // Descargar QR: PNG de 1080x1350 con el nombre del negocio; cambia al elegir un servicio
      const download = async () => {
        const [file] = await Promise.all([page.waitForEvent("download"), card.getByRole("button", { name: "Descargar QR" }).click()]);
        if (file.suggestedFilename() !== "qr-glowesthetic.png") throw new Error(`Archivo: ${file.suggestedFilename()}`);
        const bytes = fs.readFileSync(await file.path());
        if (bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error("No es un PNG");
        if (bytes.readUInt32BE(16) !== 1080 || bytes.readUInt32BE(20) !== 1350) throw new Error(`Tamaño ${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`);
        return bytes;
      };
      const whole = await download();
      await card.getByLabel("Servicio").selectOption({ index: 1 });
      const single = await download();
      if (whole.equals(single)) throw new Error("El QR de un servicio puntual es igual al del negocio");
      if ((await card.getByTestId("qr-poster").locator("svg").first().getAttribute("data-link")) === link) throw new Error("El QR mostrado no cambió con el servicio");
      await assertFits(page);
    }, { viewport });
  }

  for (const viewport of VIEWPORTS) {
    // Calma Masajes no tiene nada cargado en la base simulada.
    await check(browser, `Panel en ${viewport.width}px: 'Primeros pasos' aparece en un negocio vacío y avanza con lo que se hace`, async (page) => {
      await go(page, "/dashboard/calma-masajes");
      await page.getByText("Datos reales de Supabase").waitFor();
      const card = page.getByTestId("first-steps");
      const state = async () => (await card.locator("li").evaluateAll((items) => items.map((item) => item.dataset.done))).join();
      await card.getByText("0 de 4 listos").waitFor();
      for (const [name, path] of [["Ver servicios", "settings/services"], ["Ver personal", "settings/staff"]]) {
        const href = await card.getByRole("link", { name }).getAttribute("href");
        if (href !== `/dashboard/calma-masajes/${path}`) throw new Error(`"${name}" lleva a ${href}`);
      }
      if ((await card.getByRole("link", { name: "Abrir mi página" }).getAttribute("href")) !== "/site/calma-masajes/services") throw new Error("La reserva de prueba no abre la página del negocio");
      await assertFits(page);
      // "Ir a compartir" lleva a la tarjeta; al copiar el link, el paso queda tildado
      await card.getByRole("button", { name: "Ir a compartir" }).click();
      await page.waitForFunction(() => document.activeElement?.textContent === "Compartir mi página");
      await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
      await page.getByRole("button", { name: "Copiar link" }).click();
      await page.getByText("Link copiado.").waitFor();
      await openTab(page, "Hoy");
      await card.getByText("1 de 4 listos").waitFor();
      await until(state, "false,false,true,false", "No se tildó solo 'Compartir'");
      // Con una reserva hecha desde la página se tilda la prueba (y queda tildado lo compartido)
      await addAppointments([{ business_id: 3, customer: "Prueba QA", date: isoDay(1), time: "10:00", status: "pending" }]);
      await page.reload();
      await card.getByText("2 de 4 listos").waitFor();
      await until(state, "false,false,true,true", "No se tildó la reserva de prueba");
    }, { viewport, session: "calma-masajes" });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en ${viewport.width}px: 'Completá tu página' muestra pendientes con enlace y, completa, '¡Listo!' que se oculta`, async (page) => {
      await go(page, "/dashboard/calma-masajes");
      await page.getByText("Datos reales de Supabase").waitFor();
      const card = page.getByTestId("page-checklist");
      const done = (id) => card.getByTestId(`page-step-${id}`).getAttribute("data-done");
      await card.getByText("Completá tu página").click();
      const guide = await card.getByRole("link", { name: "Ver la guía paso a paso" }).getAttribute("href");
      if (guide !== "/ayuda/primeros-pasos") throw new Error(`La guía lleva a ${guide}`);
      for (const id of ["services", "staff", "photo", "qr"]) {
        if ((await done(id)) !== "false") throw new Error(`'${id}' debería estar pendiente`);
      }
      const href = await card.getByRole("link", { name: "Completar: Al menos un servicio" }).getAttribute("href");
      if (href !== "/dashboard/calma-masajes/settings/services") throw new Error(`Servicios lleva a ${href}`);
      await assertFits(page);
      await card.getByRole("button", { name: "Completar: Primera foto o historia" }).click();
      await page.waitForFunction(() => document.activeElement?.getAttribute("data-testid") === "stories-card");

      // Con todo cargado
      const post = (table, rows) => fetch(`http://localhost:${MOCK_PORT}/rest/v1/${table}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(rows) });
      await post("services", [{ id: 3999, name: "Masaje QA", duration: 60, price: 1000, business_id: 3 }]);
      await post("staff", [{ id: 399, name: "Ana", start_hour: "10:00", end_hour: "19:00", business_id: 3 }]);
      await post("stories", [{ business_id: 3, media_url: `${BASE}/demo/nails1.jpg`, media_type: "image" }]);
      await fetch(`http://localhost:${MOCK_PORT}/rest/v1/businesses?id=eq.3`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ description: "Masajes", whatsapp: "11 5750-1801", address: "Calle 123" }) });
      await page.evaluate(() => localStorage.setItem("tf-cartel-qr-calma-masajes", "1"));
      await page.reload();
      await openTab(page, "Hoy");
      await card.getByText("¡Listo! Tu página está completa.").waitFor();
      await card.getByRole("button", { name: "Ocultar" }).click();
      await card.waitFor({ state: "detached" });
      await page.reload();
      await page.getByText("Datos reales de Supabase").waitFor();
      await openTab(page, "Hoy");
      if (await card.count()) throw new Error("El aviso ocultado volvió");
    }, { viewport, session: "calma-masajes" });
  }

  await check(browser, "Panel: 'Primeros pasos' no aparece con todo cargado", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    await page.getByTestId("appointment-card").first().waitFor();
    if ((await page.getByTestId("first-steps").count()) > 0) throw new Error("Muestra 'Primeros pasos' a un negocio en marcha");
  });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en ${viewport.width}px: cada profesional con su color en la lista, la semana y la agenda, con leyenda`, async (page) => {
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      const colorOf = (locator, property = "backgroundColor") => locator.evaluate((el, key) => getComputedStyle(el)[key], property);
      const legend = async (where) => {
        const items = page.getByTestId("staff-legend").first().locator("li");
        await items.first().waitFor();
        const found = new Map();
        for (const item of await items.all()) found.set((await item.innerText()).trim(), await colorOf(item.locator(".staff-dot")));
        if ([...found.keys()].join() !== "Sofía,Camila" || new Set(found.values()).size !== 2) throw new Error(`Leyenda de ${where}: ${JSON.stringify([...found])}`);
        return found;
      };
      const colors = await legend("Hoy");
      for (const card of await page.getByTestId("appointment-card").all()) {
        const name = (await card.innerText()).match(/Atiende: (\S+)/)[1];
        if ((await colorOf(card, "borderLeftColor")) !== colors.get(name)) throw new Error(`La franja del turno de ${name} no tiene su color`);
        if ((await colorOf(card.locator(".staff-dot"))) !== colors.get(name)) throw new Error(`El punto de ${name} no tiene su color`);
      }
      await assertFits(page);
      await openTab(page, "Turnos");
      if (JSON.stringify([...(await legend("Turnos"))]) !== JSON.stringify([...colors])) throw new Error("La semana usa otros colores");
      // Hoy hay dos turnos activos, uno de cada una
      const today = page.getByTestId("week-view").locator('button[aria-current="date"] .staff-dot');
      await until(() => today.evaluateAll((dots) => dots.map((dot) => getComputedStyle(dot).backgroundColor).join(" ")), `${colors.get("Sofía")} ${colors.get("Camila")}`, "Los puntos de hoy no coinciden");
      await assertFits(page);
      await openTab(page, "Turnos");
      if (JSON.stringify([...(await legend("la agenda"))]) !== JSON.stringify([...colors])) throw new Error("La agenda usa otros colores");
      const item = page.getByText("12:30 - Camila Pérez").locator("..");
      if ((await colorOf(item, "borderLeftColor")) !== colors.get("Camila")) throw new Error("El turno de la agenda no tiene el color de Camila");
      await assertFits(page);
    }, { viewport });
  }

  const SECONDS_ROWS = [
    { customer: "Hora Con Segundos QA", date: isoDay(0), time: "16:00:00" },
    { customer: "Manana Segundos QA", customer_phone: "11 3333 0000", date: isoDay(1), time: "17:30:00" },
  ];
  await check(browser, "Sitios y reserva: ninguna fecha AAAA-MM-DD ni precio sin separador de miles", async (page) => {
    const found = [];
    const visit = async (route) => { await go(page, route); found.push(...(await rawFormats(page, route))); };
    await visit("/");
    await visit("/negocios");
    for (const { slug, categories } of businesses) {
      const service = categories[0].services[0];
      const staffId = service.staffIds[0];
      const booking = `/site/${slug}/booking`;
      await visit(`/site/${slug}`);
      await visit(`/site/${slug}/services`);
      await visit(`${booking}?serviceId=${service.id}&staffId=${staffId}&date=${isoDay(6)}&time=10:00`);
      await visit(`${booking}/confirmation?serviceId=${service.id}&staffId=${staffId}&date=${isoDay(6)}&time=10:00`);
      if (!(await page.getByTestId("booking-summary").innerText()).includes(formatDateLong(isoDay(6)))) throw new Error(`${slug}: la confirmación no muestra ${formatDateLong(isoDay(6))}`);
    }
    if (found.length) throw new Error(found.join(" | "));
  }, { data: SECONDS_ROWS });
  await check(browser, "Panel: ninguna fecha AAAA-MM-DD ni precio sin separador, y las horas como 10:00", async (page) => {
    const found = [];
    const look = async (where) => found.push(...(await rawFormats(page, where)));
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    await page.getByTestId("appointment-card").filter({ hasText: "16:00 - Hora Con Segundos QA" }).waitFor();
    const reminder = (await openReminders(page)).locator("li", { hasText: "Manana Segundos QA" });
    const { text } = readWhatsApp(await reminder.getByRole("link").getAttribute("href"));
    if (!text.includes("a las 17:30.")) throw new Error(`El recordatorio no escribe la hora como 17:30: ${text}`);
    await look("Hoy");
    await menuAction(page.getByTestId("appointment-card").first(), "Eliminar");
    await look("¿Eliminar?");
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    for (const tab of PANEL_TABS.slice(1)) {
      await openTab(page, tab);
      await look(tab);
    }
    await go(page, "/dashboard/glowesthetic/new-appointment");
    await page.locator('select option[value="103"]').waitFor({ state: "attached" });
    await page.locator("select").nth(0).selectOption("103");
    await page.locator("select").nth(1).selectOption("1");
    await page.getByText(formatDateLong(isoDay(0))).waitFor();
    await look("Nuevo turno");
    await go(page, "/dashboard/glowesthetic/edit-appointment/1");
    await page.getByText(formatDateLong(isoDay(0))).waitFor();
    await look("Editar turno");
    for (const [route, ready] of [["services", "Nail Art"], ["staff", "Sofía"]]) {
      await go(page, `/dashboard/glowesthetic/settings/${route}`);
      await page.getByText(ready).first().waitFor();
      await look(`Configuración/${route}`);
    }
    if (found.length) throw new Error(found.join(" | "));
  }, { data: SECONDS_ROWS });
  section("Panel: resumen de hoy");
  await check(browser, "Resumen de hoy: los números coinciden con la agenda y cada dato lleva a su lugar", async (page) => {
    // Cuenta pura: un turno de 10:00 a 11:30 parte la jornada de 9 a 13 en dos huecos; el cancelado no ocupa.
    const day = "2030-01-07";
    const services = [{ id: 1, duration: 90, price: 12000 }];
    const rows = [
      { date: day, time: "10:00", status: "confirmed", staffId: 1, serviceId: 1 },
      { date: day, time: "12:00", status: "cancelled", staffId: 1, serviceId: 1 },
    ];
    const staff = [{ id: 1, name: "Sofía", workingHours: { start: "09:00", end: "13:00" } }];
    const gaps = freeGaps(rows, services, staff, day, 0).map((gap) => `${gap.from}-${gap.to}`).join();
    if (gaps !== "09:00-10:00,11:30-13:00") throw new Error(`Huecos mal calculados: ${gaps}`);
    if (freeGaps(rows, services, staff, day, 12 * 60 + 10)[0]?.from !== "12:30") throw new Error("Los huecos no empiezan desde ahora");
    if (estimatedIncome(rows, services, day) !== 12000) throw new Error("El ingreso estimado cuenta cancelados");

    await go(page, "/dashboard/glowesthetic");
    const summary = page.getByTestId("today-summary");
    await page.getByRole("button", { name: /^Resumen/ }).click();
    await summary.getByRole("button", { name: "Por confirmar: 1" }).waitFor();
    await summary.getByRole("button", { name: "Ingreso estimado: $30.000" }).waitFor();
    await summary.getByRole("button", { name: "Por confirmar: 1" }).click();
    await until(() => page.getByTestId("appointment-card").count(), 1, "'Por confirmar' no filtra la lista");
    await summary.getByRole("button", { name: /Ingreso estimado/ }).click();
    await until(() => page.getByTestId("appointment-card").count(), 3, "El ingreso no muestra la agenda de hoy");
    await summary.getByRole("button", { name: /Huecos libres/ }).click();
    await page.getByTestId("today-gaps").waitFor();
    await summary.getByRole("button", { name: /Próximos/ }).click();
    const next = page.getByTestId("today-next").getByRole("button").first();
    await next.click();
    await page.locator('[data-testid="appointment-card"][data-highlighted]').waitFor();
    await assertFits(page);
  }, { data: [{ date: isoDay(1), time: "09:00", customer: "Prueba Resumen", status: "confirmed" }] });

  for (const width of [390, 1280]) {
    await check(browser, `Estadísticas nuevas en ${width}px: comparación con los 7 días anteriores, cancelación y gráfico con texto`, async (page) => {
      await go(page, "/dashboard/glowesthetic");
      await openTab(page, "Turnos");
      // 2 activos hoy + 1 mañana; antes, 1 turno. 1 cancelado de 4.
      const rows = page.getByTestId("stat-compare-count").getByTestId("stat-row");
      await until(async () => (await rows.allInnerTexts()).map((text) => text.replace(/\s+/g, " ").trim()).join(" | "), "Próximos 7 días 3 | 7 días anteriores 1", "La comparación no coincide");
      await until(async () => (await page.getByTestId("stat-cancel-rate").innerText()).includes("25%"), true, "Tasa de cancelación");
      await page.getByRole("img", { name: /^Turnos por día: / }).waitFor();
      await assertFits(page);
    }, { viewport: { width, height: 844 }, data: [{ date: isoDay(-2), time: "09:00", customer: "Turno Anterior" }] });
  }

  await check(browser, "Atajos de teclado: ayuda, buscar, cambiar de día y turno nuevo, sin interferir al escribir; los filtros se recuerdan", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    const cards = page.getByTestId("appointment-card");
    await cards.first().waitFor();
    await page.keyboard.press("?");
    await page.getByTestId("shortcuts-help").waitFor();
    await page.keyboard.press("Escape");
    await page.getByTestId("shortcuts-help").waitFor({ state: "detached" });
    await page.keyboard.press("ArrowRight");
    await until(() => cards.count(), 1, "La flecha no pasa al día siguiente");
    await page.keyboard.press("ArrowLeft");
    await until(() => cards.count(), 3, "La flecha no vuelve a hoy");
    await page.keyboard.press("/");
    await page.keyboard.type("n/?");
    const search = page.getByLabel("Buscar turnos por nombre de la clienta");
    if ((await search.inputValue()) !== "n/?") throw new Error("Los atajos interfieren al escribir");
    if (!page.url().endsWith("/dashboard/glowesthetic")) throw new Error("La N navegó mientras se escribía");
    await search.fill("");
    await page.getByRole("button", { name: "Pendientes", exact: true }).click();
    await page.getByLabel("Filtrar por profesional").selectOption({ label: "Camila" });
    await until(() => cards.count(), 1, "Los filtros no se aplican");
    await page.reload();
    await until(() => cards.count(), 1, "Los filtros no se recuerdan");
    if ((await page.getByLabel("Filtrar por profesional").inputValue()) !== "2") throw new Error("No recuerda el profesional");
    await page.getByRole("heading", { name: "Turnos registrados" }).click();
    await page.keyboard.press("n");
    await page.waitForURL(/new-appointment/);
  }, { viewport: { width: 1280, height: 900 } });

  await check(browser, "Aviso de turno nuevo: aparece con contador en el título y no se consulta con la pestaña oculta", async (page) => {
    await page.clock.install();
    let asked = 0;
    page.on("request", (request) => {
      if (request.method() === "GET" && request.url().includes("/rest/v1/appointments")) asked++;
    });
    const setHidden = (hidden) => page.evaluate((value) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => value });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
    await go(page, "/dashboard/glowesthetic");
    await page.getByTestId("appointment-card").first().waitFor();
    await setHidden(true);
    const before = asked;
    await addAppointments([{ date: isoDay(0), time: "17:00", customer: "Nueva Reserva", status: "pending" }]);
    await page.clock.fastForward(200000);
    await page.waitForTimeout(500);
    if (asked !== before) throw new Error("Consulta con la pestaña oculta");
    await setHidden(false);
    await page.getByTestId("new-appointments").getByText("Entró 1 turno nuevo").waitFor();
    await until(async () => (await page.title()).startsWith("(1) "), true, "El título no lleva el contador");
    await page.getByTestId("new-appointments").getByRole("button", { name: "Ver" }).click();
    await page.locator('[data-testid="appointment-card"][data-highlighted]').getByText("Nueva Reserva").waitFor();
    await until(async () => (await page.title()).startsWith("("), false, "El contador queda en el título");
    if (await page.getByLabel("Sonido al entrar un turno").isChecked()) throw new Error("El sonido arranca encendido");
  });

  await check(browser, "Plantillas de WhatsApp: la confirmación y el cambio de horario usan el texto propio, con vista previa y restaurar", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await openTab(page, "Más");
    const box = page.getByTestId("message-templates");
    await box.getByLabel("Mensaje de confirmación").fill("Confirmado {nombre}: {servicio} a las {hora} en {negocio}");
    await box.getByLabel("Mensaje de cambio de horario").fill("Cambio {nombre} {hora}");
    await box.getByText(/^Confirmado Ana: .+ a las 10:00 en Glow/).waitFor();
    await page.reload();
    await openTab(page, "Hoy");
    const card = page.getByTestId("appointment-card").filter({ hasText: "María López" });
    await patchMock("appointments", 1, { customer_phone: "11 5555-0000", date: isoDay(3) });
    await page.reload();
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Día siguiente →" }).click();
    const text = async (name) => new URL(await card.getByRole("link", { name }).getAttribute("href")).searchParams.get("text");
    await card.getByRole("button", { name: "Más" }).click();
    const confirmation = await text("WhatsApp");
    if (!/^Confirmado María López: Uñas semipermanentes a las 10:00 en Glow/.test(confirmation)) throw new Error(`Confirmación: ${confirmation}`);
    const change = await text("Avisar cambio de horario");
    if (change !== "Cambio María López 10:00") throw new Error(`Cambio: ${change}`);
    await openTab(page, "Más");
    await box.getByRole("button", { name: "Restaurar original" }).first().click();
    await box.getByText(/^Hola Ana, te escribimos de/).first().waitFor();
    await assertFits(page);
  });

  section("Panel: turnos, semana, avisos y recordatorios");
  await check(browser, "Panel en 390px: 'Hoy' con 3 turnos entra en unas dos pantallas y cada pestaña muestra lo suyo", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    const heading = (name) => page.getByRole("heading", typeof name === "string" ? { name, exact: true } : { name });
    const content = {
      "Hoy": ["Turnos registrados", /^Recordatorios de mañana/],
      "Turnos": ["Esta semana", "Estadísticas de los próximos 7 días", "Servicios más pedidos", "Agenda por personal"],
      "Servicios": ["Servicios configurados", "Personal"],
      "Más": ["Clientes"],
    };
    const expectOnly = async (tab) => {
      for (const [name, headings] of Object.entries(content)) {
        for (const title of headings) {
          const shown = await heading(title).count();
          if (shown !== (name === tab ? 1 : 0)) throw new Error(`En la pestaña "${tab}" ${shown ? "se ve" : "falta"} "${title}"`);
        }
      }
      // La pestaña "Hoy" suma la cantidad de pendientes: se compara solo el nombre.
      if ((await page.getByRole("tab", { selected: true }).innerText()).replace(/\s*\d+\s*$/, "").trim() !== tab) throw new Error(`"${tab}" no queda marcada`);
    };
    await expectOnly("Hoy");
    if ((await page.getByTestId("appointment-card").count()) !== 3) throw new Error("Se esperaban 3 turnos hoy");
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    console.log(`      (alto de "Hoy" con 3 turnos en 390px: ${height}px)`);
    // El máximo subió de 1850 a 1920 por los dos atajos de arriba de la lista (confirmar pendientes y próximo turno).
    // (Subió a 2020: abajo hay 96px de margen para que la barra fija de pestañas no tape nada.)
    if (height > 2020) throw new Error(`La pestaña "Hoy" mide ${height}px (máximo ~2000)`);
    await openTab(page, "Servicios");
    await expectOnly("Servicios");
    await openTab(page, "Más");
    await expectOnly("Más");
    await openTab(page, "Turnos");
    await expectOnly("Turnos");
    // La agenda por personal deja cambiar de día desde la misma pestaña
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Día siguiente →" }).click();
    await page.getByText("Sin turnos ese día").first().waitFor();
    // Se recuerda la pestaña al ir a otra pantalla del panel y volver
    await page.getByRole("link", { name: "Configuración" }).click();
    await page.waitForURL("**/settings");
    await page.goBack();
    await page.getByRole("heading", { name: "Agenda por personal" }).waitFor();
    await expectOnly("Turnos");
    // Con el teclado, las flechas cambian de pestaña
    await openTab(page, "Más");
    await page.keyboard.press("ArrowRight");
    await expectOnly("Hoy");
    await page.keyboard.press("ArrowLeft");
    await expectOnly("Más");
  });


  await check(browser, "Panel: cada turno muestra Confirmar (si está pendiente) y Editar, y el resto en 'Más' (pendiente, cancelar, WhatsApp y eliminar)", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    const card = (name) => page.getByTestId("appointment-card").filter({ hasText: name });
    // Sin los botones de reseña de un turno ya pasado (dependen de la hora a la que corre la prueba).
    const actions = async (name) => (await card(name).locator("a, button").evaluateAll((els) => els.filter((el) => !el.closest('[data-testid="visit-actions"]')).map((el) => el.innerText))).map((t) => t.replace(/[▾▴]/g, "").trim()).join(" | ");
    const expect = async (name, expected, what) => {
      const found = await actions(name);
      if (found !== expected) throw new Error(`${what}: se esperaba "${expected}" y hay "${found}"`);
    };
    const status = (name, text) => card(name).getByText(text, { exact: true }).waitFor();
    const more = (name) => card(name).getByRole("button", { name: "Más" });
    await expect("Camila Pérez", "Confirmar | Editar | Más", "Pendiente");
    await expect("María López", "Editar | Más", "Confirmado");
    await expect("Lucía Gómez", "Editar | Más", "Cancelado");
    await more("María López").click();
    await expect("María López", "Editar | Más | Marcar como pendiente | Cancelar turno | Eliminar", "Menú de un confirmado");
    await more("Camila Pérez").click(); // abre otro: el primero se cierra
    await expect("María López", "Editar | Más", "Al abrir otro menú");
    await expect("Camila Pérez", "Confirmar | Editar | Más | Cancelar turno | Eliminar", "Menú de un pendiente");
    await page.keyboard.press("Escape");
    await expect("Camila Pérez", "Confirmar | Editar | Más", "Con Escape");
    if (!(await more("Camila Pérez").evaluate((el) => el === document.activeElement))) throw new Error("Con Escape el foco no vuelve a 'Más'");
    await more("Lucía Gómez").click();
    await expect("Lucía Gómez", "Editar | Más | Eliminar", "Menú de un cancelado");
    await page.getByRole("heading", { name: "Turnos registrados" }).click();
    await expect("Lucía Gómez", "Editar | Más", "Al tocar afuera");
    await card("Camila Pérez").getByRole("button", { name: "Confirmar" }).click();
    await status("Camila Pérez", "Confirmado");
    await menuAction(card("Camila Pérez"), "Marcar como pendiente");
    await status("Camila Pérez", "Pendiente");
    await page.getByText("Turno marcado como pendiente.").waitFor();
    await menuAction(card("Camila Pérez"), "Cancelar turno");
    await status("Camila Pérez", "Cancelado");
    // Eliminar siempre pregunta, y "No, volver" no borra nada
    await menuAction(card("María López"), "Eliminar");
    const question = await page.getByText(/Vas a eliminar/).innerText();
    for (const expected of ["María López", formatDateShort(isoDay(0)), "10:00", "No se puede deshacer"]) {
      if (!question.includes(expected)) throw new Error(`La pregunta no dice "${expected}": ${question}`);
    }
    await page.getByRole("button", { name: "No, volver" }).click();
    await card("María López").waitFor();
    await menuAction(card("María López"), "Eliminar");
    await page.getByRole("button", { name: "Sí, eliminar" }).click();
    await page.getByText("Turno eliminado correctamente.").waitFor();
    if ((await card("María López").count()) > 0) throw new Error("El turno eliminado sigue en la lista");
    const saved = await (await fetch(`http://localhost:${MOCK_PORT}/rest/v1/appointments?business_id=eq.1`)).json();
    if (saved.some((a) => a.customer === "María López") || saved.find((a) => a.customer === "Camila Pérez")?.status !== "cancelled") {
      throw new Error("La base no quedó como la pantalla");
    }
  });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en ${viewport.width}px: identidad de la portada, nombre grande, fecha legible, contraste y sin cortes en las tres pestañas`, async (page) => {
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      const title = page.getByRole("heading", { level: 1 });
      if (!/Panel del negocio\s+Glow Esthetic/i.test(await title.innerText())) throw new Error(`Título: ${await title.innerText()}`);
      const size = await title.locator("span").last().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      if (size < 32) throw new Error(`El nombre del negocio no se ve grande (${size}px)`);
      const today = await page.getByTestId("panel-today").innerText();
      if (today !== `Hoy es ${formatDateLong(isoDay(0)).toLowerCase()}`) throw new Error(`Fecha de la cabecera: ${today}`);
      // Fondo profundo de TurnoFlow y el degradado solo en acentos
      const style = (locator, property) => locator.evaluate((el, name) => getComputedStyle(el)[name], property);
      if ((await style(page.locator("main"), "backgroundColor")) !== "rgb(10, 10, 22)") throw new Error("El panel no usa el fondo de la portada");
      for (const accent of [page.getByRole("link", { name: "+ Nuevo turno" }), page.getByRole("tab", { selected: true })]) {
        if (!(await style(accent, "backgroundImage")).includes("rgb(109, 40, 217)")) throw new Error("Falta el degradado violeta a coral en un acento");
      }
      if (viewport.width >= 1024) {
        const [name, actions] = await Promise.all([title.boundingBox(), page.getByRole("navigation", { name: "Acciones del panel" }).boundingBox()]);
        if (actions.x < name.x + name.width) throw new Error("En compu las acciones no están a la derecha del nombre");
      }
      const found = [];
      for (const tab of PANEL_TABS) {
        await openTab(page, tab);
        await page.mouse.move(0, 0);
        await settle(page); // que terminen las transiciones de color
        found.push(...(await contrastProblems(page)).map((problem) => `${tab}: ${problem}`));
        await assertFits(page);
      }
      if (found.length) throw new Error(`Poco contraste: ${found.join(" | ")}`);
    }, { viewport, reducedMotion: "reduce" });
  }

  await check(browser, "Panel sin turnos: mensajes amables con una acción, en vez de bloques vacíos", async (page) => {
    await go(page, "/dashboard/manos-de-seda");
    await page.getByText("Todavía no hay turnos hoy").waitFor();
    await page.getByTestId("reminders").getByText("Cuando haya, vas a poder recordárselos").waitFor();
    await page.getByRole("link", { name: "Anotar un turno para mañana" }).waitFor();
    await assertFits(page);
    await openTab(page, "Turnos");
    await page.getByText("Todavía no hay turnos para los próximos días").waitFor();
    await page.getByText("Tocá otro día de la semana").waitFor();
    await openTab(page, "Hoy");
    await page.getByRole("button", { name: "Día siguiente →" }).click();
    await page.getByText("No hay turnos para esta fecha").waitFor();
    await page.getByRole("link", { name: "Cargar un turno" }).click();
    await page.waitForURL("**/dashboard/manos-de-seda/new-appointment");
  }, { session: "manos-de-seda" });

  await check(browser, "Listas del panel: carga con esqueleto y, vacías, un mensaje con una acción", async (page) => {
    // Sin resultados al filtrar: un botón vuelve a mostrar todo
    await go(page, "/dashboard/glowesthetic");
    await page.getByTestId("appointment-card").first().waitFor();
    await page.getByPlaceholder("Buscar cliente...").fill("zzz nadie");
    await page.getByRole("button", { name: "Ver todos los turnos" }).click();
    await until(() => page.getByTestId("appointment-card").count(), 3, "'Ver todos los turnos' no vuelve a mostrar los 3");
    // La base contesta tarde y sin servicios ni personal
    for (const table of ["services", "staff"]) {
      await page.route(`**/rest/v1/${table}*`, (route) => route.request().method() === "GET"
        ? route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "[]" })
        : route.fallback());
    }
    for (const [route, table, label, empty] of [
      ["services", "services", "Cargando servicios...", "Todavía no hay servicios cargados"],
      ["staff", "staff", "Cargando personal...", "Todavía no hay personal cargado"],
    ]) {
      const release = await holdRequests(page, `**/rest/v1/${table}*`);
      await go(page, `/dashboard/glowesthetic/settings/${route}`).catch(() => {});
      await expectSkeleton(page, "loading-skeleton", label);
      if ((await page.getByRole("button", { name: "Editar" }).count()) > 0) throw new Error(`${route}: muestra datos antes de terminar de cargar`);
      release();
      await page.getByText(empty).waitFor();
      await page.getByRole("link", { name: "Volver al panel" }).waitFor();
      await assertFits(page);
    }
    await page.getByRole("link", { name: "Volver al panel" }).click();
    await openTab(page, "Servicios");
    for (const [empty, action] of [["Todavía no hay servicios cargados", "Ir a servicios"], ["Todavía no hay personal cargado", "Ir a personal"]]) {
      await page.getByText(empty).waitFor();
      await page.getByRole("link", { name: action }).waitFor();
    }
    await assertFits(page);
  });

  await check(browser, "Teclado: se reserva de punta a punta sin tocar la pantalla, y los errores quedan en su campo", async (page) => {
    await go(page, "/site/glowesthetic/services");
    await page.waitForLoadState("networkidle");
    await tabTo(page, page.locator("article a").first());
    await page.keyboard.press("Enter");
    await page.waitForURL("**/booking?serviceId=*");
    await tabTo(page, page.locator('a[href*="staffId="]').first());
    await page.keyboard.press("Enter");
    await page.waitForURL("**staffId=*");
    const date = isoDay(15);
    await tabTo(page, page.getByText("Escribir la fecha"));
    await page.keyboard.press("Enter"); // abre el campo plegado
    await tabTo(page, page.getByLabel("Fecha del turno"));
    await page.keyboard.type(`${date.slice(5, 7)}${date.slice(8)}${date.slice(0, 4)}`); // mes, día y año
    await page.keyboard.press("Enter");
    await page.waitForURL(`**date=${date}*`);
    await tabTo(page, page.locator('a[href*="time="]').first());
    await page.keyboard.press("Enter");
    await page.waitForURL("**time=*");
    await tabTo(page, page.getByRole("link", { name: "Continuar" }).filter({ visible: true }));
    await page.keyboard.press("Enter");
    await page.waitForURL("**/confirmation*");
    await page.waitForLoadState("networkidle");
    const name = page.locator('input[name="customer"]');
    const phone = page.locator('input[name="phone"]');
    await tabTo(page, name);
    await page.keyboard.press("Enter");
    await expectFieldError(page, name, /Escribí tu nombre/);
    await page.keyboard.type("Clienta Teclado");
    await page.keyboard.press("Enter");
    await expectFieldError(page, phone, /Escribí un teléfono válido/);
    if (await name.getAttribute("aria-invalid")) throw new Error("El nombre sigue marcado con error");
    await page.keyboard.type("11 2345 6789");
    await tabTo(page, page.getByRole("button", { name: "Confirmar reserva" }));
    await page.keyboard.press("Enter");
    await page.getByText("Reserva confirmada").waitFor();
  }, { session: null });

  await check(browser, "Teclado en el panel: la ventana de eliminar atrapa el foco, se cierra con Escape y los formularios asocian sus errores", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    const card = page.getByTestId("appointment-card").filter({ hasText: "María López" });
    const more = card.getByRole("button", { name: "Más" });
    const dialog = page.getByRole("dialog", { name: "¿Eliminar este turno?" });
    const open = async () => {
      await tabTo(page, more);
      await page.keyboard.press("Enter");
      await tabTo(page, card.getByRole("button", { name: "Eliminar" }));
      await page.keyboard.press("Enter");
      await dialog.waitFor();
    };
    await open();
    if (!(await hasFocus(dialog.getByRole("button", { name: "No, volver" })))) throw new Error("La ventana no empieza en 'No, volver'");
    for (const key of ["Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      if (!(await dialog.evaluate((el) => el.contains(document.activeElement)))) throw new Error(`Con ${key} el foco sale de la ventana`);
    }
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    await page.waitForFunction((el) => el === document.activeElement, await more.elementHandle(), { timeout: 5000 })
      .catch(() => { throw new Error("Con Escape el foco no vuelve a 'Más'"); });
    await open();
    await tabTo(page, dialog.getByRole("button", { name: "Sí, eliminar" }));
    await page.keyboard.press("Enter");
    await page.getByText("Turno eliminado correctamente.").waitFor();
    if (!(await hasFocus(page.getByRole("heading", { name: "Turnos registrados" })))) throw new Error("Después de eliminar se pierde el foco");

    await go(page, "/dashboard/glowesthetic/new-appointment");
    await page.locator('select option[value="103"]').waitFor({ state: "attached" });
    await page.waitForLoadState("networkidle");
    await tabTo(page, page.getByRole("button", { name: /Crear turno|Revisar|Guardar|Confirmar/ }).first());
    await page.keyboard.press("Enter");
    await expectFieldError(page, page.locator("#turno-cliente"), /Ingresá el nombre del cliente/);

    await go(page, "/dashboard/glowesthetic/settings/account");
    await page.waitForLoadState("networkidle");
    await tabTo(page, page.getByRole("button", { name: "Cambiar clave" }));
    await page.keyboard.press("Enter");
    await expectFieldError(page, page.locator('input[name="current-password"]'), /Escribí tu clave actual/);

    await go(page, "/dashboard/glowesthetic/settings/services");
    const edit = page.getByRole("button", { name: "Editar Nail Art" });
    await tabTo(page, edit);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement?.tagName === "INPUT", null, { timeout: 5000 });
    await tabTo(page, page.getByRole("button", { name: "Guardar cambios" }));
    await page.keyboard.press("Enter");
    // El botón cambia de nombre mientras guarda: se espera a que el foco vuelva, no a que cambie el texto.
    await page.waitForFunction((el) => el === document.activeElement, await edit.elementHandle(), { timeout: 8000 })
      .catch(() => { throw new Error("Al guardar, el foco no vuelve a 'Editar'"); });
  });
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    // Otro pendiente de hoy (Camila ya está pendiente) y uno de mañana, que no se tiene que tocar.
    const PENDING_ROWS = [
      { customer: "Pendiente Tarde", date: isoDay(0), time: "17:00", status: "pending" },
      { customer: "Pendiente Mañana", date: isoDay(1), time: "09:30", status: "pending" },
    ];
    await check(browser, `Panel en ${viewport.width}px: insignia de pendientes y 'Confirmar todos los pendientes de hoy' con confirmación`, async (page) => {
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      const card = (name) => page.getByTestId("appointment-card").filter({ hasText: name });
      const badge = page.getByTestId("pending-badge");
      const confirmAll = page.getByRole("button", { name: "Confirmar todos los pendientes de hoy" });
      const dialog = page.getByRole("dialog");
      if ((await badge.innerText()).trim() !== "2") throw new Error(`La insignia dice "${await badge.innerText()}" y hay 2 pendientes hoy`);
      // La misma cantidad se ve arriba de la lista, en el botón
      if ((await confirmAll.innerText()).replace(/\D/g, "") !== "2") throw new Error("Arriba de la lista no se ve la cantidad de pendientes");
      const description = await page.getByRole("tab", { name: "Hoy", exact: true }).getAttribute("aria-describedby");
      if ((await page.locator(`#${description}`).textContent()) !== "2 turnos de hoy sin confirmar") throw new Error("La pestaña no explica la insignia al lector de pantalla");
      await openTab(page, "Turnos");
      await badge.waitFor();
      await openTab(page, "Hoy");
      await assertFits(page);
      // Cancelar la ventana no cambia nada, con el botón y con Escape
      await confirmAll.click();
      await dialog.getByText("¿Confirmar 2 turnos de hoy?").waitFor();
      const listed = (await dialog.getByRole("listitem").allInnerTexts()).join(" | ");
      if (listed !== "12:30 Camila Pérez | 17:00 Pendiente Tarde") throw new Error(`La ventana lista: ${listed}`);
      await dialog.getByRole("button", { name: "No, volver" }).click();
      await confirmAll.click();
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
      await page.waitForFunction(() => document.activeElement?.textContent.includes("Confirmar todos los pendientes de hoy"));
      if ((await badge.innerText()).trim() !== "2") throw new Error("Cancelar la ventana confirmó turnos");
      // Si no se puede guardar, avisa y siguen pendientes
      await page.route("**/rest/v1/appointments*", (route) =>
        route.request().method() === "PATCH" ? route.abort() : route.fallback());
      await confirmAll.click();
      await dialog.getByRole("button", { name: "Sí, confirmar" }).click();
      await page.getByTestId("bulk-error").getByText("No se pudo confirmar 2 turnos").waitFor();
      await card("Camila Pérez").getByTestId("save-error").waitFor();
      if ((await page.getByText(/correctamente/).count()) > 0) throw new Error("Dice que se confirmó aunque falló");
      if ((await badge.innerText()).trim() !== "2") throw new Error("Cambió la insignia aunque no se guardó");
      await assertFits(page);
      await page.unroute("**/rest/v1/appointments*");
      // Con la base bien: se confirman los de hoy aunque se esté mirando otro día con un filtro
      await page.getByRole("button", { name: "Día siguiente →" }).click();
      await page.getByRole("button", { name: "Cancelados", exact: true }).click();
      await confirmAll.click();
      await dialog.getByRole("button", { name: "Sí, confirmar" }).click();
      await page.getByText("Se confirmaron 2 turnos correctamente.").waitFor();
      await card("Camila Pérez").getByText("Confirmado", { exact: true }).waitFor();
      await card("Pendiente Tarde").getByText("Confirmado", { exact: true }).waitFor();
      await badge.waitFor({ state: "detached" });
      if ((await confirmAll.count()) > 0) throw new Error("El botón sigue aunque no quedan pendientes");
      await page.reload();
      await card("Pendiente Tarde").getByText("Confirmado", { exact: true }).waitFor();
      await page.getByRole("button", { name: "Día siguiente →" }).click();
      await card("Pendiente Mañana").getByText("Pendiente", { exact: true }).waitFor();
    }, { data: PENDING_ROWS, viewport });
  }

  await check(browser, "Panel: 'Próximo turno' salta al siguiente que no empezó, sin cancelados, aunque haya filtros", async (page) => {
    // Hora fija para que "el próximo" no dependa de cuándo se corre la prueba.
    await page.clock.setFixedTime(new Date(`${isoDay(0)}T11:00:00`));
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    const card = (name) => page.getByTestId("appointment-card").filter({ hasText: name });
    const next = page.getByRole("button", { name: /^Próximo turno:/ });
    const expectJump = async (label, name) => {
      const found = (await next.innerText()).trim();
      if (found !== label) throw new Error(`El atajo dice "${found}" y se esperaba "${label}"`);
      await page.getByRole("button", { name: "← Día anterior" }).click();
      await page.getByRole("textbox", { name: /Buscar turnos/ }).fill("nadie");
      await next.click();
      await page.waitForFunction((who) => document.activeElement?.matches('[data-testid="appointment-card"][data-highlighted]') && document.activeElement.textContent.includes(who), name);
      const box = await card(name).boundingBox();
      if (box.y < 0 || box.y > 844 - 80) throw new Error(`El turno de ${name} quedó fuera de la pantalla (y=${Math.round(box.y)})`);
    };
    await expectJump("Próximo turno: hoy 12:30 →", "Camila Pérez");
    // Pasadas las 12:30 (el de las 15:00 está cancelado) el próximo es el de mañana
    await page.clock.setFixedTime(new Date(`${isoDay(0)}T14:00:00`));
    await page.reload();
    await card("María López").waitFor();
    await expectJump(`Próximo turno: ${formatDateShort(isoDay(1))} 11:00 →`, "Sofía Ruiz");
    // Sin turnos por delante no se ofrece el atajo
    await page.clock.setFixedTime(new Date(`${isoDay(5)}T09:00:00`));
    await page.reload();
    await page.getByRole("heading", { name: "Turnos registrados" }).waitFor();
    if ((await page.getByTestId("pending-summary").count()) > 0) throw new Error("Muestra atajos sin pendientes ni turnos por delante");
  });

  await check(browser, "Panel: un turno pendiente se edita desde 'Más'", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    const card = page.getByTestId("appointment-card").filter({ hasText: "Camila Pérez" });
    await card.getByRole("button", { name: "Más" }).click();
    await card.getByRole("link", { name: "Editar" }).click();
    await page.waitForURL("**/edit-appointment/2");
    await page.getByRole("button", { name: "Guardar cambios" }).waitFor();
  });

  // Hace fallar solo los cambios (la carga sigue bien), como si se cortara justo al guardar.
  const breakWrites = (page, failure) =>
    page.route("**/rest/v1/appointments*", (route) => {
      if (!["PATCH", "DELETE"].includes(route.request().method())) return route.fallback();
      if (failure === "sin conexión") return route.abort();
      const [status, body] = failure === "sin permisos"
        ? [401, { code: "42501", message: "permission denied for table appointments" }]
        : [200, []]; // la base responde bien pero no cambió ninguna fila
      return route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
    });

  await check(browser, "Panel: si falla guardar, confirmar/cancelar/eliminar avisan y el turno no cambia", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    const card = (name) => page.getByTestId("appointment-card").filter({ hasText: name });
    const expectFailure = async (name, reason, status) => {
      await card(name).getByTestId("save-error").getByText(reason).waitFor();
      if (!(await card(name).getByTestId("save-error").innerText()).startsWith("No se pudo guardar:")) throw new Error("El aviso no dice 'No se pudo guardar'");
      if ((await card(name).getByText(status, { exact: true }).count()) !== 1) throw new Error(`El turno de ${name} dejó de estar ${status}`);
      if ((await page.getByText(/correctamente/).count()) > 0) throw new Error("Dice que se hizo aunque falló");
      if ((await page.getByTestId("today-cancelled").innerText()).trim() !== "1") throw new Error("Cambiaron las estadísticas aunque no se guardó");
    };
    for (const [failure, reason] of [["sin permisos", /no aceptó el cambio/], ["sin conexión", /no hay conexión/], ["ninguna fila", /no aceptó el cambio/]]) {
      await breakWrites(page, failure);
      await menuAction(card("María López"), "Cancelar turno");
      await expectFailure("María López", reason, "Confirmado");
      await card("Camila Pérez").getByRole("button", { name: "Confirmar" }).click();
      await expectFailure("Camila Pérez", reason, "Pendiente");
      await menuAction(card("María López"), "Eliminar");
      await page.getByRole("button", { name: "Sí, eliminar" }).click();
      await expectFailure("María López", reason, "Confirmado");
      await assertFits(page);
      await page.unroute("**/rest/v1/appointments*");
      await page.reload();
      await card("María López").waitFor();
    }
    // Con la base bien, todo sigue igual y queda guardado
    await card("Camila Pérez").getByRole("button", { name: "Confirmar" }).click();
    await page.getByText("Turno confirmado correctamente.").waitFor();
    await menuAction(card("María López"), "Eliminar");
    await page.getByRole("button", { name: "Sí, eliminar" }).click();
    await page.getByText("Turno eliminado correctamente.").waitFor();
    await page.reload();
    await card("Camila Pérez").getByText("Confirmado", { exact: true }).waitFor();
    if ((await card("María López").count()) > 0) throw new Error("El turno eliminado volvió a aparecer");
  });

  await check(browser, "Panel, editar turno: si falla guardar, avisa, no sale de la pantalla y no cambia", async (page) => {
    await go(page, "/dashboard/glowesthetic/edit-appointment/1");
    const customer = page.locator('input[type="text"]');
    await page.waitForFunction(() => document.querySelector('input[type="text"]')?.value === "María López");
    await customer.fill("Nombre Cambiado QA");
    for (const [failure, reason] of [["sin permisos", /no aceptó el cambio/], ["sin conexión", /no hay conexión/]]) {
      await breakWrites(page, failure);
      await page.getByRole("button", { name: "Guardar cambios" }).click();
      await page.getByTestId("save-error").getByText(reason).waitFor();
      if (!page.url().includes("/edit-appointment/1")) throw new Error("Salió de la pantalla aunque no se guardó");
      if ((await customer.inputValue()) !== "Nombre Cambiado QA") throw new Error("Se perdió lo escrito");
      await page.unroute("**/rest/v1/appointments*");
    }
    const saved = await (await fetch(`http://localhost:${MOCK_PORT}/rest/v1/appointments?id=eq.1`)).json();
    if (saved[0].customer !== "María López") throw new Error("El turno cambió en la base");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await page.waitForURL("**/dashboard/glowesthetic");
    await page.getByTestId("appointment-card").filter({ hasText: "Nombre Cambiado QA" }).waitFor();
  });

  await check(browser, "Panel: buscar por nombre y filtrar por estado muestran solo lo correcto", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    const expectCards = async (names, what) => {
      const texts = await page.getByTestId("appointment-card").allInnerTexts();
      if (texts.length !== names.length || !names.every((name, i) => texts[i].includes(name))) {
        throw new Error(`${what}: se esperaba [${names}] y hay [${texts.map((t) => t.split("\n")[0])}]`);
      }
    };
    const filter = (name) => page.getByRole("button", { name, exact: true }).click();
    const search = page.getByPlaceholder("Buscar cliente...");
    const all = ["María López", "Camila Pérez", "Lucía Gómez"];
    await expectCards(all, "Sin filtros");
    await filter("Pendientes");
    await expectCards(["Camila Pérez"], "Pendientes");
    await filter("Confirmados");
    await expectCards(["María López"], "Confirmados");
    await filter("Cancelados");
    await expectCards(["Lucía Gómez"], "Cancelados");
    await filter("Todos");
    await expectCards(all, "Todos");
    await search.fill("perez"); // sin tilde ni mayúscula
    await expectCards(["Camila Pérez"], "Buscar 'perez'");
    await filter("Confirmados");
    await expectCards([], "Buscar 'perez' entre los confirmados");
    await page.getByText("No hay turnos con ese filtro").waitFor();
    await assertFits(page);
    await search.fill("");
    await expectCards(["María López"], "Confirmados sin búsqueda");
    await filter("Todos");
    await search.fill("zzzz");
    await page.getByText("No hay turnos con ese filtro").waitFor();
    await search.fill("");
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Día siguiente →" }).click();
    await page.getByText("No hay turnos para esta fecha").waitFor();
  });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en ${viewport.width}px: buscar por teléfono, filtrar por realizados, ausentes y fechas, chips y 'Limpiar'`, async (page) => {
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      const cards = page.getByTestId("appointment-card");
      const mine = cards.filter({ hasText: "Filtro" }); // la base simulada ya trae otros turnos
      const chips = page.getByTestId("active-filters");
      const button = (name) => page.getByRole("button", { name, exact: true });
      const only = async (name, what) => {
        await until(async () => (await cards.allInnerTexts()).map((text) => text.includes(name)).join(), "true", what);
      };
      await until(() => mine.count(), 2, "Al entrar van los 2 de hoy");
      const today = await cards.count();
      if (await chips.count()) throw new Error("Sin filtros no van chips");
      await page.getByPlaceholder("Buscar cliente...").fill("5000-0002");
      await only("Filtro Hoy Dos", "Buscar por teléfono");
      await chips.getByRole("button", { name: /Quitar filtro. Búsqueda/ }).click();
      await until(() => cards.count(), today, "El chip no quita la búsqueda");
      await button("Realizados").click();
      await only("Filtro Hoy Uno", "Realizados");
      await button("No asistieron").click();
      await only("Filtro Hoy Dos", "No asistieron");
      await button("Todos").click();
      await page.getByRole("button", { name: /^Fechas/ }).click();
      await page.locator('input[name="range-from"]').fill(isoDay(0));
      await page.locator('input[name="range-to"]').fill(isoDay(5));
      await until(() => mine.count(), 3, "El rango no muestra los 3 turnos");
      if (!(await mine.last().innerText()).includes(formatDateShort(isoDay(5)))) throw new Error("Con rango falta la fecha en el turno");
      await page.getByLabel("Filtrar por profesional").selectOption({ label: "Camila" });
      await until(() => mine.count(), 2, "Profesional más rango");
      await chips.getByRole("button", { name: /Quitar filtro. Profesional/ }).waitFor();
      await assertFits(page);
      // Con teclado
      await chips.getByRole("button", { name: "Limpiar" }).focus();
      await page.keyboard.press("Enter");
      await until(() => cards.count(), today, "'Limpiar' no restaura el día");
      if (await chips.count()) throw new Error("'Limpiar' dejó filtros");
    }, { viewport, data: [
      { customer: "Filtro Hoy Uno", customer_phone: "11 5000-0001", service_id: 1, staff_id: 1, date: isoDay(0), time: "00:00", status: "confirmed", completed_at: new Date().toISOString() },
      { customer: "Filtro Hoy Dos", customer_phone: "11 5000-0002", service_id: 2, staff_id: 2, date: isoDay(0), time: "00:30", status: "confirmed", no_show_at: new Date().toISOString(), completed_at: null },
      { customer: "Filtro Después", customer_phone: "11 5000-0003", service_id: 2, staff_id: 2, date: isoDay(5), time: "10:00", status: "pending", completed_at: null },
    ] });
  }

  // Los 7 días (lunes a domingo) de la semana de hoy
  const weekOffset = -((new Date().getDay() + 6) % 7);
  const week = Array.from({ length: 7 }, (_, i) => isoDay(weekOffset + i));
  const WEEK_ROWS = [
    { customer: "Lunes Uno QA", date: week[0], time: "07:00" },
    { customer: "Lunes Dos QA", date: week[0], time: "07:30", status: "pending" },
    { customer: "Lunes Cancelada QA", date: week[0], time: "08:00", status: "cancelled" },
    { customer: "Domingo QA", date: week[6], time: "08:30" },
    { customer: "Semana Que Viene QA", date: isoDay(weekOffset + 7), time: "07:00" },
  ];

  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en ${viewport.width}px: "Esta semana" cuenta los turnos activos y al tocar un día salta a ese día`, async (page) => {
      const weekRows = await (await fetch(`http://localhost:${MOCK_PORT}/rest/v1/appointments?business_id=eq.1`)).json();
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      await openTab(page, "Turnos");
      const section = page.getByTestId("week-view");
      await section.getByRole("heading", { name: "Esta semana" }).waitFor();
      const days = section.locator("button[data-date]");
      const shown = await days.evaluateAll((els) => els.map((e) => [e.dataset.date, Number(e.querySelectorAll("span")[1].textContent)]));
      const expected = week.map((date) => [date, weekRows.filter((a) => a.date === date && a.status !== "cancelled").length]);
      if (JSON.stringify(shown) !== JSON.stringify(expected)) throw new Error(`Conteos: se esperaba ${JSON.stringify(expected)} y hay ${JSON.stringify(shown)}`);
      await assertFits(page);
      for (const [date, name] of [[week[6], "Domingo QA"], [week[0], "Lunes Uno QA"]]) {
        const day = section.locator(`button[data-date="${date}"]`);
        await day.click();
        await page.getByTestId("date-nav").getByText(formatDateShort(date)).waitFor();
        await page.getByTestId("appointment-card").filter({ hasText: name }).waitFor();
        if ((await page.getByRole("tab", { name: "Hoy" }).getAttribute("aria-selected")) !== "true") throw new Error("Tocar un día no abre la pestaña con sus turnos");
        await openTab(page, "Turnos");
        await until(() => day.getAttribute("aria-pressed"), "true", "El día tocado no queda marcado");
      }
    }, { data: WEEK_ROWS, viewport });
  }

  await check(browser, 'Panel, "Esta semana" va de lunes a domingo, también un domingo a la noche', async (page) => {
    await page.clock.setFixedTime(new Date("2026-12-07T01:30:00Z")); // domingo 6/12/2026 22:30 en Buenos Aires
    await go(page, "/dashboard/glowesthetic");
    await openTab(page, "Turnos");
    const days = page.getByTestId("week-view").locator("button[data-date]");
    await days.first().waitFor();
    const dates = await days.evaluateAll((els) => els.map((e) => e.dataset.date));
    const expected = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"];
    if (dates.join() !== expected.join()) throw new Error(`Días incorrectos: ${dates}`);
    if ((await days.last().getAttribute("aria-current")) !== "date") throw new Error("No marca el día de hoy");
  }, { timezoneId: "America/Argentina/Buenos_Aires" });

  checkPhones();
  const PHONE_ROWS = [
    { customer: "Con Telefono QA", customer_phone: "011 15 5555 0000", date: isoDay(0), time: "09:00" },
    { customer: "Telefono Incompleto QA", customer_phone: "5555 0000", date: isoDay(0), time: "09:30" },
  ];

  await check(browser, "Panel: un solo botón 'WhatsApp' en 'Más', solo con teléfono válido y con el mensaje que corresponde", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    const card = (name) => page.getByTestId("appointment-card").filter({ hasText: name });
    // A la vista solo Editar (y Confirmar si está pendiente) y "Más"
    await card("Con Telefono QA").getByTestId("card-actions").waitFor();
    const visible = await card("Con Telefono QA").getByTestId("card-actions").locator("a, button").allInnerTexts();
    if (visible.map((t) => t.replace(/[▾▴]/g, "").trim()).join("|") !== "Editar|Más") throw new Error(`Botones a la vista: ${visible.join(" / ")}`);
    await card("Con Telefono QA").getByRole("button", { name: "Más" }).click();
    // "Pedir reseña por WhatsApp" es otra acción (aparece cuando el turno ya pasó, según la hora en que corre la prueba)
    if ((await card("Con Telefono QA").getByRole("link", { name: /^WhatsApp/ }).count()) !== 1) throw new Error("Hay más de un botón de WhatsApp");
    const link = card("Con Telefono QA").getByTestId("card-whatsapp");
    if ((await link.innerText()).trim() !== "WhatsApp") throw new Error(`Nombre del botón: ${await link.innerText()}`);
    // Llamar queda en el mismo menú
    const call = await card("Con Telefono QA").getByRole("link", { name: /^Llamar a / }).getAttribute("href");
    if (!/^tel:\+?\d{8,}$/.test(call)) throw new Error(`Link para llamar: ${call}`);
    // Es de hoy: manda el recordatorio
    const { number, text } = readWhatsApp(await link.getAttribute("href"));
    if (number !== "5491155550000") throw new Error(`Número incorrecto: ${number}`);
    for (const expected of ["Con Telefono QA", "Uñas semipermanentes", "Glow Esthetic", "09:00", "te recordamos", "hoy"]) {
      if (!text.includes(expected)) throw new Error(`El mensaje no dice "${expected}": ${text}`);
    }
    for (const name of ["María López", "Telefono Incompleto QA"]) {
      await card(name).getByRole("button", { name: "Más" }).click();
      await card(name).getByTestId("card-whatsapp-missing").waitFor();
      if ((await card(name).getByTestId("card-whatsapp").count()) > 0) throw new Error(`Muestra el botón para ${name}`);
    }
    // Si se cancela, el mensaje pasa a ser el de cancelación
    await menuAction(card("Con Telefono QA"), "Cancelar turno");
    await card("Con Telefono QA").getByText("Cancelado", { exact: true }).first().waitFor();
    await card("Con Telefono QA").getByRole("button", { name: "Más" }).click();
    await until(async () => readWhatsApp(await card("Con Telefono QA").getByTestId("card-whatsapp").getAttribute("href")).text.includes("quedó cancelado"), true, "El mensaje no pasó a ser el de cancelación");
    await assertFits(page);
  }, { data: PHONE_ROWS });

  const TOMORROW_ROWS = [
    { customer: "Manana Tarde QA", customer_phone: "11 4444 0000", date: isoDay(1), time: "17:00", status: "pending" },
    { customer: "Manana Temprano QA", customer_phone: "+54 9 11 3333 0000", date: isoDay(1), time: "09:00" },
    { customer: "Manana Cancelada QA", customer_phone: "11 2222 0000", date: isoDay(1), time: "13:00", status: "cancelled" },
    { customer: "Hoy QA", customer_phone: "11 1111 0000", date: isoDay(0), time: "09:00" },
    { customer: "Pasado Manana QA", customer_phone: "11 9999 0000", date: isoDay(2), time: "09:00" },
  ];

  await check(browser, "Panel: recordatorios solo de los turnos de mañana, sin cancelados y con su link", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    const section = page.getByTestId("reminders");
    await section.getByRole("heading", { name: "Recordatorios de mañana (3)" }).waitFor();
    if (await section.locator("li").first().isVisible()) throw new Error("Los recordatorios no arrancan plegados");
    await openReminders(page);
    const rows = await section.locator("li").allInnerTexts();
    // 09:00 y 17:00 recién cargados, y Sofía Ruiz (11:00, sin teléfono) que ya estaba en la base
    const names = ["Manana Temprano QA", "Sofía Ruiz", "Manana Tarde QA"];
    if (rows.length !== 3 || !names.every((name, i) => rows[i].includes(name))) throw new Error(`Turnos de mañana incorrectos: ${rows.join(" / ")}`);
    if ((await section.getByRole("link", { name: "Recordar por WhatsApp" }).count()) !== 2) throw new Error("El botón tiene que aparecer solo con teléfono");
    const link = section.locator("li", { hasText: "Manana Temprano QA" }).getByRole("link");
    const { number, text } = readWhatsApp(await link.getAttribute("href"));
    if (number !== "5491133330000") throw new Error(`Número incorrecto: ${number}`);
    for (const expected of ["te recordamos", "Manana Temprano QA", "Glow Esthetic", "Uñas semipermanentes", "mañana", "09:00"]) {
      if (!text.includes(expected)) throw new Error(`El recordatorio no dice "${expected}": ${text}`);
    }
    if (text.includes("pendiente")) throw new Error("Dice pendiente en un turno confirmado");
    const pending = readWhatsApp(await section.locator("li", { hasText: "Manana Tarde QA" }).getByRole("link").getAttribute("href"));
    if (!pending.text.includes("pendiente de confirmación")) throw new Error("No aclara que el turno está pendiente");
    // Mirar otro día no cambia los recordatorios
    await page.getByRole("button", { name: "Día siguiente →" }).click();
    await page.getByRole("button", { name: "Día siguiente →" }).click();
    if ((await section.locator("li").count()) !== 3) throw new Error("Los recordatorios cambiaron al mirar otro día");
    await assertFits(page);
  }, { data: TOMORROW_ROWS });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en ${viewport.width}px: el recordatorio se puede reescribir y elegir hoy o mañana`, async (page) => {
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      await openTab(page, "Más");
      const settings = page.getByTestId("reminder-settings");
      const preview = async () => (await settings.getByTestId("reminder-preview").innerText()).trim();
      const original = await preview();
      if (!original.includes("Hola Ana, te recordamos desde Glow Esthetic") || !original.includes("mañana")) throw new Error(`Vista previa original: ${original}`);
      const field = settings.getByLabel("Tu mensaje");
      await field.fill("{nombre}: te esperamos {dia} {hora} para {servicio}. $& {otra}");
      await until(preview, "Ana: te esperamos mañana 10:00 para Uñas semipermanentes. $& {otra}", "La vista previa no usa las variables");
      await assertFits(page);
      const section = page.getByTestId("reminders");
      const message = async (name) => readWhatsApp(await section.locator("li", { hasText: name }).getByRole("link", { name: "Recordar por WhatsApp" }).getAttribute("href")).text;
      await openTab(page, "Hoy");
      await openReminders(page);
      await until(() => message("Manana Temprano QA"), "Manana Temprano QA: te esperamos mañana 09:00 para Uñas semipermanentes. $& {otra}", "El link no usa el mensaje editado");
      if (!(await message("Manana Tarde QA")).endsWith("Todavía está pendiente de confirmación.")) throw new Error("El mensaje propio no aclara que está pendiente");
      // Avisar los de hoy, y que la elección siga al recargar
      await openTab(page, "Más");
      await settings.getByLabel("Los de hoy").check();
      await page.reload();
      await openTab(page, "Hoy");
      await section.getByRole("heading", { name: /^Recordatorios de hoy/ }).waitFor();
      await openReminders(page);
      await until(() => message("Hoy QA"), "Hoy QA: te esperamos hoy 09:00 para Uñas semipermanentes. $& {otra}", "El recordatorio de hoy no es correcto");
      if ((await section.locator("li", { hasText: "Manana" }).count()) > 0) throw new Error("Mezcla turnos de mañana con los de hoy");
      // Volver al mensaje original
      await openTab(page, "Más");
      await settings.getByRole("button", { name: "Volver al mensaje original" }).click();
      await openTab(page, "Hoy");
      await openReminders(page);
      await until(() => message("Hoy QA"), (text) => text.startsWith("Hola Hoy QA, te recordamos") && text.includes(" hoy, "), "No volvió al mensaje original");
    }, { viewport, data: TOMORROW_ROWS });
  }

  await check(browser, "Panel: 'Recordado' queda marcado en la lista, el turno tiene su 'Recordar' y la cancelación tiene su propio mensaje", async (page) => {
    // WhatsApp no se abre de verdad: se cierra lo que se abra y se corta la red
    await page.context().route("https://wa.me/**", (route) => route.abort());
    page.context().on("page", (popup) => popup.close().catch(() => {}));
    await go(page, "/dashboard/glowesthetic");
    const section = await openReminders(page);
    const row = (name) => section.locator("li", { hasText: name });
    if (await section.getByTestId("reminded").count()) throw new Error("Hay turnos marcados 'Recordado' sin haber tocado nada");
    await row("Manana Temprano QA").getByRole("link", { name: "Recordar por WhatsApp" }).click();
    await row("Manana Temprano QA").getByTestId("reminded").waitFor();
    await row("Manana Temprano QA").getByRole("link", { name: "Recordar de nuevo" }).waitFor();
    if (await row("Manana Tarde QA").getByTestId("reminded").count()) throw new Error("Marcó otro turno como recordado");
    await assertFits(page);
    await page.reload();
    await openReminders(page);
    await row("Manana Temprano QA").getByTestId("reminded").waitFor();
    // En el turno (menú "Más"): el botón "WhatsApp" manda el recordatorio; sin teléfono válido se explica por qué no hay
    await page.getByRole("button", { name: "Día siguiente →" }).click();
    const card = (name) => page.locator("article", { hasText: name });
    await card("Manana Temprano QA").getByRole("button", { name: /^Más/ }).click();
    const remind = card("Manana Temprano QA").getByTestId("card-whatsapp");
    const { number, text } = readWhatsApp(await remind.getAttribute("href"));
    if (number !== "5491133330000" || !text.includes("te recordamos") || !text.includes("mañana") || !text.includes("09:00")) throw new Error(`Recordatorio del turno: ${number} ${text}`);
    if (!(await remind.innerText()).includes("recordado")) throw new Error("El turno no figura como recordado");
    await card("Sofía Ruiz").getByRole("button", { name: /^Más/ }).click();
    await card("Sofía Ruiz").getByTestId("card-whatsapp-missing").getByText(/falta un teléfono válido/).waitFor();
    if (await card("Sofía Ruiz").getByTestId("card-whatsapp").count()) throw new Error("Ofrece WhatsApp a alguien sin teléfono");
    // Mensaje de cancelación editable, con las mismas variables
    await openTab(page, "Más");
    const templates = page.getByTestId("message-templates");
    const field = templates.getByLabel("Mensaje de cancelación");
    if (!(await field.inputValue()).includes("quedó cancelado")) throw new Error("El mensaje de cancelación original cambió");
    await field.fill("{nombre}, cancelamos {servicio} del {fecha} a las {hora} ({negocio}).");
    await templates.getByText(/^Ana, cancelamos .* a las 10:00 \(Glow Esthetic\)\.$/).waitFor();
    await assertFits(page);
  }, { data: TOMORROW_ROWS });

  await check(browser, "Panel sin turnos para mañana: lo dice", async (page) => {
    await go(page, "/dashboard/brisa-spa");
    await page.getByTestId("reminders").getByText("No hay turnos para mañana").waitFor();
  }, { session: "brisa-spa" });

  await check(browser, "Panel: la comparación con ayer es real y no aparece si ayer no hubo turnos", async (page) => {
    const change = page.getByTestId("revenue-change");
    const open = async () => {
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
    };
    const expectChange = async (text) => {
      await open();
      const found = (await change.innerText()).trim();
      if (found !== text) throw new Error(`Se esperaba "${text}" y dice "${found}"`);
    };
    await open(); // hoy $30.000 y ayer nada
    if ((await change.count()) > 0 || (await page.getByText(/que ayer/).count()) > 0) throw new Error("Compara con un ayer sin turnos");
    // ayer $12.000 (el cancelado no cuenta)
    await addAppointments([
      { customer: "Ayer QA", date: isoDay(-1), time: "09:00" },
      { customer: "Ayer Cancelada QA", date: isoDay(-1), time: "11:00", status: "cancelled" },
    ]);
    await expectChange("+150% que ayer");
    await page.getByRole("button", { name: "← Día anterior" }).click(); // anteayer no hubo turnos
    await change.waitFor({ state: "detached" }).catch(() => { throw new Error("Compara con un día sin turnos"); });
    await page.getByRole("button", { name: "Día siguiente →" }).click();
    await page.getByRole("button", { name: "Día siguiente →" }).click(); // mañana ($12.000) contra hoy ($30.000)
    await until(async () => (await change.innerText()).trim(), "-60% que el día anterior", "Mirando mañana dice otra cosa");
    await resetMock();
    await addAppointments([
      { customer: "Ayer Uno QA", date: isoDay(-1), time: "09:00", service_id: 1 },
      { customer: "Ayer Dos QA", date: isoDay(-1), time: "12:00", service_id: 2 },
    ]);
    await expectChange("Igual que ayer");
  });

  section("Reserva: recordar mis datos");
  await check(browser, "Recordar datos: sin tildar no se guarda nada; tildando, la segunda reserva trae los datos y 'Borrar' los elimina", async (page) => {
    const KEY = "tf-reserva-datos";
    const day = isoDay(6);
    const url = (time) => `/site/glowesthetic/booking/confirmation?serviceId=101&staffId=1&date=${day}&time=${time}`;
    const name = page.locator('input[name="customer"]');
    const phone = page.locator('input[name="phone"]');
    const remember = page.getByLabel("Recordar mis datos en este dispositivo");
    const stored = () => page.evaluate((key) => localStorage.getItem(key), KEY);
    // 1) Sin tildar: no se guarda
    await go(page, url("09:00"));
    if (await remember.isChecked()) throw new Error("La casilla no debe venir tildada");
    if (await page.getByTestId("forget-data").count()) throw new Error("No hay datos: no debería haber 'Borrar mis datos'");
    await name.fill("Valentina Recuerdo");
    await phone.fill("11 5555-0101");
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await page.getByText("Reserva confirmada").waitFor();
    if (await stored() !== null) throw new Error("Guardó los datos sin que se pidiera");
    // 2) Tildando: se guarda y la segunda reserva los trae
    await go(page, url("10:30"));
    await name.fill("Valentina Recuerdo");
    await phone.fill("11 5555-0101");
    await remember.check();
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await page.getByText("Reserva confirmada").waitFor();
    const saved = JSON.parse(await stored());
    if (saved.customer !== "Valentina Recuerdo" || saved.phone !== "11 5555-0101") throw new Error(`Guardó ${JSON.stringify(saved)}`);
    await go(page, url("12:00"));
    await until(() => name.inputValue(), "Valentina Recuerdo", "No trajo el nombre");
    if ((await phone.inputValue()) !== "11 5555-0101" || !(await remember.isChecked())) throw new Error("No trajo el teléfono o la casilla");
    await assertFits(page);
    // 3) Borrar
    await page.getByTestId("forget-data").click();
    if ((await name.inputValue()) !== "" || (await phone.inputValue()) !== "" || await remember.isChecked()) throw new Error("Borrar no vació los campos");
    if (await stored() !== null) throw new Error("Borrar no eliminó los datos guardados");
    if (await page.getByTestId("forget-data").count()) throw new Error("'Borrar mis datos' sigue visible");
    await go(page, url("13:30"));
    await page.waitForTimeout(300);
    if ((await name.inputValue()) !== "") throw new Error("Volvió a traer datos borrados");
    // 4) Destildar al reservar también borra lo guardado
    await name.fill("Otra Persona");
    await phone.fill("11 5555-0202");
    await remember.check();
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await page.getByText("Reserva confirmada").waitFor();
    await go(page, url("15:00"));
    await until(() => name.inputValue(), "Otra Persona", "No trajo los datos nuevos");
    await remember.uncheck();
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await page.getByText("Reserva confirmada").waitFor();
    if (await stored() !== null) throw new Error("Destildar la casilla no borró lo guardado");
  }, { session: null });

  await check(browser, "Recordar datos: con el almacenamiento bloqueado o datos rotos, la reserva anda igual", async (page) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", { get() { throw new DOMException("bloqueado", "SecurityError"); }, configurable: true });
    });
    await reservar(page, { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(7), time: "09:00", name: "Sin Storage", phone: "11 5555-0303" });
    await page.getByText("Reserva confirmada").waitFor();
  }, { session: null });

  await check(browser, "Recordar datos: datos guardados ilegibles se ignoran", async (page) => {
    await page.addInitScript(() => localStorage.setItem("tf-reserva-datos", "{no es json"));
    await go(page, `/site/glowesthetic/booking/confirmation?serviceId=101&staffId=1&date=${isoDay(7)}&time=10:30`);
    await page.locator('input[name="customer"]').waitFor();
    await page.waitForTimeout(300);
    if ((await page.locator('input[name="customer"]').inputValue()) !== "") throw new Error("Usó datos rotos");
  }, { session: null });

  section("Favoritos");
  for (const viewport of VIEWPORTS) {
    await check(browser, `Favoritos en ${viewport.width}px: marcar y desmarcar persiste al recargar, aparece 'Tus favoritos' y se ve en el sitio`, async (page) => {
      await goHome(page);
      if (await page.getByTestId("favorites-section").count()) throw new Error("Sin favoritos no tiene que haber sección");
      await page.getByTestId("business-card").first().waitFor();
      const heart = page.getByRole("button", { name: "Favorito: Glow Esthetic" }).first();
      await heart.click();
      await page.getByRole("heading", { name: "Tus favoritos" }).waitFor();
      if ((await page.getByTestId("favorites-section").getByTestId("business-card").count()) !== 1) throw new Error("Tiene que haber 1 favorito");
      await assertFits(page);
      await page.reload({ waitUntil: "load" });
      await page.getByRole("heading", { name: "Tus favoritos" }).waitFor();
      // El corazón del sitio del negocio refleja lo mismo
      await go(page, "/site/glowesthetic");
      const siteHeart = page.getByRole("button", { name: "Favorito: Glow Esthetic" });
      await until(() => siteHeart.getAttribute("aria-pressed"), "true", "El sitio no muestra el favorito marcado");
      await siteHeart.click();
      await until(() => siteHeart.getAttribute("aria-pressed"), "false", "No se pudo desmarcar en el sitio");
      await goHome(page);
      await page.waitForTimeout(300);
      if (await page.getByTestId("favorites-section").count()) throw new Error("Desmarcado, la sección tiene que desaparecer");
    }, { viewport, session: null });
  }

  await check(browser, "Favoritos: con el almacenamiento bloqueado o datos rotos, la portada anda igual", async (page) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", { get() { throw new DOMException("bloqueado", "SecurityError"); }, configurable: true });
    });
    await goHome(page);
    await page.getByRole("button", { name: "Favorito: Glow Esthetic" }).first().click();
    await page.getByRole("heading", { name: "Tus favoritos" }).waitFor();
  }, { session: null });

  await check(browser, "Favoritos: datos guardados ilegibles se ignoran", async (page) => {
    await page.addInitScript(() => localStorage.setItem("tf-favoritos", "{no es json"));
    await goHome(page);
    await page.waitForTimeout(300);
    if (await page.getByTestId("favorites-section").count()) throw new Error("Usó datos rotos");
  }, { session: null });

  section("Reseñas: dejar una reseña");
  for (const viewport of VIEWPORTS) {
    await check(browser, `Reseña en ${viewport.width}px: email, código de 8 números, estrellas y gracias; al volver dice que ya la enviaste`, async (page) => {
      await go(page, `/resena/${QA_REVIEW_TOKENS.ok}`);
      await page.locator('input[name="email"]').fill("clienta@qa.test");
      await page.getByRole("button", { name: "Enviarme el código" }).click();
      const code = page.locator('input[name="code"]');
      await code.waitFor();
      if ((await code.getAttribute("inputmode")) !== "numeric" || (await code.getAttribute("autocomplete")) !== "one-time-code") throw new Error("El campo del código no está preparado para el celular");
      await code.fill("1234");
      await page.getByRole("button", { name: "Entrar" }).click();
      await page.getByText("El código tiene 8 números.").waitFor();
      await code.fill("1234 5678");
      if ((await code.inputValue()) !== QA_CODE) throw new Error("Pegar el código con espacios no anda");
      await page.getByRole("button", { name: "Entrar" }).click();
      await page.getByTestId("review-form").waitFor();
      await page.getByRole("button", { name: "Publicar reseña" }).click();
      await page.getByText("Elegí de 1 a 5 estrellas.").waitFor();
      await page.getByRole("radio", { name: "3 estrellas" }).focus();
      await page.keyboard.press("Space");
      await page.keyboard.press("ArrowRight");
      if (!(await page.getByRole("radio", { name: "4 estrellas" }).isChecked())) throw new Error("Las estrellas no se manejan con el teclado");
      await page.locator('textarea[name="comment"]').fill("Muy buena atención");
      await assertFits(page);
      await page.getByRole("button", { name: "Publicar reseña" }).click();
      await page.getByRole("heading", { name: "¡Gracias por tu reseña!" }).waitFor();
      const rows = await dbRows("reviews");
      if (rows.length !== 1 || rows[0].rating !== 4 || rows[0].comment !== "Muy buena atención") throw new Error(`Se guardó mal: ${JSON.stringify(rows)}`);
      await page.reload({ waitUntil: "load" });
      await page.getByRole("heading", { name: "Ya enviaste tu reseña" }).waitFor();
    }, { viewport, session: null });
  }

  await check(browser, "Reseña: código equivocado, link vencido, turno que no se puede y link mal copiado se explican", async (page) => {
    await go(page, `/resena/${QA_REVIEW_TOKENS.expired}`);
    await page.locator('input[name="email"]').fill("clienta@qa.test");
    await page.getByRole("button", { name: "Enviarme el código" }).click();
    await page.locator('input[name="code"]').fill("00000000");
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.getByText("El código no es correcto o venció").waitFor();
    await page.locator('input[name="code"]').fill(QA_CODE);
    await page.getByRole("button", { name: "Entrar" }).click();
    for (const [token, title] of [[QA_REVIEW_TOKENS.expired, "El link venció"], [QA_REVIEW_TOKENS.notAllowed, "Este turno no se puede reseñar"], ["cualquier-cosa", "Este turno no se puede reseñar"]]) {
      if (!page.url().endsWith(token)) await go(page, `/resena/${token}`);
      await page.getByRole("radio", { name: "5 estrellas" }).check();
      await page.getByRole("button", { name: "Publicar reseña" }).click();
      await page.getByRole("heading", { name: title }).waitFor();
    }
  }, { session: null, expectedErrors: /status of 40[03]/ });

  section("Reseñas: portada");
  for (const viewport of VIEWPORTS) {
    await check(browser, `Calificaciones en ${viewport.width}px: sin reseñas no hay línea y 'Mejor calificados' está deshabilitado`, async (page) => {
      await goHome(page);
      if (await page.getByTestId("rating-line").count()) throw new Error("No tiene que haber estrellas");
      const option = page.locator('option[value="calificados"]');
      if (!(await option.isDisabled()) || !(await option.textContent()).includes("Disponible cuando haya reseñas")) throw new Error("La opción tiene que estar deshabilitada");
      await go(page, "/?orden=calificados");
      await page.locator('[data-testid="carousel-track"][data-ready]').waitFor({ state: "attached" });
    }, { viewport, session: null });

    await check(browser, `Calificaciones en ${viewport.width}px: la línea sale desde 3 reseñas y ordena por promedio y cantidad`, async (page) => {
      await addReviews(7, [5, 5, 4]);
      await addReviews(8, [5, 5, 4, 5, 5, 4]);
      await addReviews(9, [5, 5, 5]);
      await addReviews(2, [5, 5]);
      await goHome(page);
      await page.getByRole("combobox").selectOption("calificados");
      await page.waitForURL("**orden=calificados");
      const names = () => page.getByTestId("business-list").getByRole("heading").allInnerTexts();
      await until(async () => (await names()).length, 9, "No se ve la lista completa");
      const expected = ["centro-raiz", "estudio-lima", "tijera-viva"].map((slug) => business0(businesses, slug).name);
      const rest = businesses.map((b) => b.name).filter((n) => !expected.includes(n)).sort((a, b) => a.localeCompare(b, "es"));
      const got = await names();
      if (got.join("|") !== [...expected, ...rest].join("|")) throw new Error(`Orden: ${got.join(", ")}`);
      const lines = page.getByTestId("business-list").getByTestId("rating-line");
      if ((await lines.count()) !== 3) throw new Error("Solo 3 negocios llegan a 3 reseñas");
      if (!(await lines.first().textContent()).includes("5,0 de 5")) throw new Error("Falta el texto accesible");
      await assertFits(page);
      await page.reload({ waitUntil: "load" });
      await until(() => page.getByRole("combobox").inputValue(), "calificados", "El orden no quedó en la dirección");
    }, { viewport, session: null });
  }

  await check(browser, "Destacados: calificación mínima, gracia de 60 días y sin reseñas todo igual", async (page) => {
    await goHome(page);
    const today = new Date(2026, 11, 3);
    const [a, b] = businesses.filter((x) => x.featured);
    const bar = (business, ratings) => meetsFeaturedBar(business, ratings, today);
    const good = { average: 4, total: 5 };
    const bad = { average: 3.9, total: 8 };
    if (!bar(a, {})) throw new Error("Sin reseñas no se filtra");
    if (!bar(a, { [a.slug]: good })) throw new Error("4,0 con 5 reseñas pasa");
    if (bar(a, { [a.slug]: bad })) throw new Error("3,9 no pasa");
    if (!bar({ ...a, createdAt: "2026-11-01" }, { [a.slug]: bad })) throw new Error("Nuevo: hay gracia");
    if (bar({ ...a, createdAt: "2026-09-01" }, { [b.slug]: good })) throw new Error("Viejo y sin reseñas no pasa");
    if (!bar(a, { [b.slug]: good })) throw new Error("Sin fecha de alta ni datos se mantiene");
    if (getFeaturedBusinesses(today, businesses, { [a.slug]: bad }).some((x) => x.slug === a.slug)) throw new Error("El carrusel no lo sacó");
  }, { session: null });

  section("Reseñas: sitio del negocio");
  for (const viewport of VIEWPORTS) {
    await check(browser, `Reseñas del sitio en ${viewport.width}px: sin reseñas, primeras opiniones, promedio, respuesta y 'Ver más'`, async (page) => {
      await go(page, "/site/glowesthetic?tab=resenas");
      await page.getByTestId("reviews").getByText("Todavía sin reseñas").waitFor();
      await addReviews(1, [5, 4]);
      await page.reload({ waitUntil: "load" });
      await page.getByTestId("reviews").getByText("Primeras opiniones").waitFor();
      if (await page.getByTestId("reviews-average").count()) throw new Error("Con 2 reseñas no va el promedio");
      await resetMock();
      await addReviews(1, [5, 5, 4, 5, 4, 4], { reply: "¡Gracias por venir!", service_name: "Limpieza facial" });
      await page.reload({ waitUntil: "load" });
      await page.getByTestId("reviews-average").waitFor();
      const average = await page.getByTestId("reviews-average").textContent();
      if (!average.includes("4,5 de 5") || !average.includes("6 reseñas")) throw new Error(`Promedio: ${average}`);
      await until(() => page.getByTestId("review").count(), 2, "Se muestran 2 al principio");
      await page.getByTestId("review-reply").first().getByText("¡Gracias por venir!").waitFor();
      // Reseñas reales sin foto: círculo con iniciales, a la izquierda del nombre
      const circles = page.getByTestId("review-avatar");
      if ((await circles.count()) !== 2) throw new Error("Cada reseña tendría que tener su círculo");
      for (const kind of await circles.evaluateAll((els) => els.map((el) => el.dataset.kind))) if (kind !== "iniciales") throw new Error(`Círculo de tipo ${kind}`);
      const [circleBox, nameBox] = await Promise.all([circles.first().boundingBox(), page.getByTestId("review").first().locator("p.font-bold").first().boundingBox()]);
      if (circleBox.width < 40 || Math.abs(circleBox.width - circleBox.height) > 1 || circleBox.x + circleBox.width > nameBox.x) throw new Error("El círculo no está a la izquierda del nombre");
      if (!/^C\d?$/i.test((await circles.first().innerText()).trim())) throw new Error(`Iniciales: ${await circles.first().innerText()}`);
      await assertFits(page);
      await page.getByRole("button", { name: "Ver más" }).click();
      await until(() => page.getByTestId("review").count(), 4, "'Ver más' no sumó 2");
      await page.getByRole("button", { name: "Ver más" }).click();
      await until(() => page.getByTestId("review").count(), 6, "'Ver más' no mostró el resto");
    }, { viewport, session: null });

    await check(browser, `Reseñas del sitio en ${viewport.width}px: barras por estrellas, orden y 'Ver más' de a 2`, async (page) => {
      await addReviews(1, [3, 1]);
      await go(page, "/site/glowesthetic?tab=resenas");
      await page.getByTestId("reviews").getByText("Primeras opiniones").waitFor();
      if (await page.getByTestId("reviews-bars").count()) throw new Error("Con 2 reseñas no van las barras");
      if (await page.getByRole("button", { name: "Mejor puntuadas" }).count()) throw new Error("Con 2 reseñas no va el orden");
      await resetMock();
      await addReviews(1, [3, 5, 1, 4, 5, 5, 4, 2, 5, 3, 4, 5]);
      await page.reload({ waitUntil: "load" });
      await page.getByTestId("reviews-average").getByText("3,8 de 5").waitFor();
      const bars = (await page.getByTestId("reviews-bars").getByRole("listitem").allTextContents()).map((text) => Number(text.match(/:(\d+)$/)?.[1]));
      if (bars.join() !== "5,3,2,1,1") throw new Error(`Barras: ${bars.join()}`);
      const names = () => page.getByTestId("review").locator("p.font-bold:not([data-testid])").filter({ hasText: /^Clienta/ }).allTextContents();
      await until(async () => (await names()).join(" "), "Clienta 1. Clienta 2.", "Orden por fecha");
      await page.getByRole("button", { name: "Ver más" }).click();
      await until(() => page.getByTestId("review").count(), 4, "'Ver más' no sumó 2");
      await page.getByRole("button", { name: "Mejor puntuadas" }).click();
      await until(async () => (await names()).join(" "), "Clienta 2. Clienta 5.", "Orden por puntaje");
      for (let i = 0; i < 5; i++) await page.getByRole("button", { name: "Ver más" }).click();
      await until(() => page.getByTestId("review").count(), 12, "No quedaron las 12");
      if (await page.getByRole("button", { name: "Ver más" }).count()) throw new Error("Sobra 'Ver más'");
      await assertFits(page);
    }, { viewport, session: null });

    await check(browser, `Reportar una reseña en ${viewport.width}px: sin sesión pide ingresar, pide motivo y confirma`, async (page) => {
      await addReviews(1, [5]);
      await go(page, "/site/glowesthetic?tab=resenas");
      await page.getByRole("button", { name: /Reportar la reseña/ }).click();
      await page.getByText("Para reportar hay que ingresar.").waitFor();
      await page.locator('input[name="email"]').fill("clienta@qa.test");
      await page.getByRole("button", { name: "Enviarme el código" }).click();
      await page.locator('input[name="code"]').fill(QA_CODE);
      await page.getByRole("button", { name: "Entrar" }).click();
      await page.getByRole("button", { name: "Enviar reporte" }).click();
      await page.getByText("Contanos el motivo").waitFor();
      await page.getByTestId("review-report").locator("textarea").fill("Tiene datos personales");
      await assertFits(page);
      await page.getByRole("button", { name: "Enviar reporte" }).click();
      await page.getByText("Gracias, recibimos tu reporte").waitFor();
      const rows = await dbRows("review_reports");
      if (rows.length !== 1 || rows[0].reason !== "Tiene datos personales") throw new Error(JSON.stringify(rows));
    }, { viewport, session: null });

    await check(browser, `Equipo en ${viewport.width}px: 'Reservar con' abre la reserva con esa persona`, async (page) => {
      const business = business0(businesses, "glowesthetic");
      const member = business.staff[1];
      await go(page, "/site/glowesthetic?tab=equipo");
      const card = page.getByTestId("staff-card").filter({ hasText: member.name });
      await card.waitFor();
      await assertFits(page);
      await card.getByRole("link", { name: `Reservar con ${member.name}` }).click();
      await page.waitForURL(`**/booking?staffId=${member.id}`);
      await page.getByRole("heading", { name: `¿Qué te hacés con ${member.name}?` }).waitFor();
      await page.getByTestId("staff-link").getByRole("link").first().click();
      await page.waitForURL((url) => url.searchParams.get("staffId") === String(member.id) && url.searchParams.has("serviceId"));
      await page.getByText(`Profesional seleccionada: ${member.name}`).waitFor();
    }, { viewport, session: null });

    await check(browser, `Corazones de la galería en ${viewport.width}px: se marcan, se recuerdan y se quitan`, async (page) => {
      await go(page, "/site/glowesthetic");
      await page.waitForLoadState("networkidle");
      const like = page.getByTestId("gallery-like").first();
      await like.click();
      await until(() => like.getAttribute("aria-pressed"), "true", "No quedó marcado");
      await page.reload({ waitUntil: "load" });
      await until(() => like.getAttribute("aria-pressed"), "true", "No se recordó");
      await like.click();
      await until(() => like.getAttribute("aria-pressed"), "false", "No se quitó");
      if (await page.getByTestId("gallery-viewer").isVisible()) throw new Error("El corazón no tiene que abrir el visor");
    }, { viewport, session: null });
  }

  await check(browser, "Equipo: con un solo profesional la sección no aparece", async (page) => {
    await patchMock("businesses", 1, { description: "qa:un-profesional" });
    // El sitio se rearma cada 30 s: se recarga hasta ver el cambio.
    const end = Date.now() + 60000;
    do {
      await go(page, "/site/glowesthetic");
      if (!(await page.getByTestId("team").count())) break;
      await page.waitForTimeout(2000);
    } while (Date.now() < end);
    if (await page.getByTestId("team").count()) throw new Error("La sección Equipo sigue visible");
    await page.getByRole("heading", { level: 1 }).waitFor();
  }, { session: null });

  await check(browser, "Reseñas del sitio: si la base falla la sección se oculta y la página sigue", async (page) => {
    await setServerFault({ match: "/rest/v1/reviews", status: 500, body: "{}" });
    await go(page, "/site/glowesthetic");
    await page.waitForLoadState("networkidle");
    await page.getByRole("heading", { level: 1 }).waitFor();
    if (await page.getByTestId("reviews").count()) throw new Error("La sección tenía que ocultarse");
  }, { session: null, expectedErrors: /status of 500/ });

  await check(browser, "Corazones de la galería con el almacenamiento bloqueado", async (page) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", { get() { throw new DOMException("bloqueado", "SecurityError"); }, configurable: true });
    });
    await go(page, "/site/glowesthetic");
    await page.waitForLoadState("networkidle");
    const like = page.getByTestId("gallery-like").first();
    await like.click();
    await until(() => like.getAttribute("aria-pressed"), "true", "No quedó marcado");
  }, { session: null });

  section("Mis turnos");
  for (const viewport of VIEWPORTS) {
    await check(browser, `Mis turnos en ${viewport.width}px: sin reservas hay estado vacío; al reservar aparece con código y atajos`, async (page) => {
      await go(page, "/mis-turnos");
      await page.getByTestId("my-bookings-empty").waitFor();
      await page.getByRole("link", { name: "Explorar negocios" }).and(page.locator('[href="/explorar"]')).waitFor();
      await assertFits(page);
      await reservar(page, { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(9), time: "09:00", name: "Mis Turnos", phone: "11 5555-0404" });
      await page.getByText("Reserva confirmada").waitFor();
      const code = (await page.getByTestId("booking-code").innerText()).match(/T-[A-Z0-9]{6}/)?.[0];
      if (!code) throw new Error("La reserva confirmada no muestra el código");
      await page.getByRole("link", { name: "Ver mis turnos" }).click();
      await page.waitForURL("**/mis-turnos");
      await page.getByRole("heading", { name: "Próximos" }).waitFor();
      const item = page.getByTestId("my-booking");
      await until(() => item.count(), 1, "Mis turnos no muestra la reserva");
      const shown = (await item.innerText()).toLowerCase();
      for (const wanted of ["Glow Esthetic", code, "09:00"]) if (!shown.includes(wanted.toLowerCase())) throw new Error(`Mis turnos no muestra "${wanted}"`);
      if (shown.includes("mis turnos") || shown.includes("5555")) throw new Error("Mis turnos guarda el nombre o el teléfono");
      if (!(await item.getByRole("link", { name: "Cómo llegar" }).getAttribute("href"))?.startsWith("https://www.google.com/maps")) throw new Error("Falta 'Cómo llegar'");
      if (!(await item.getByRole("link", { name: "Hablar por WhatsApp" }).getAttribute("href"))?.startsWith("https://wa.me/")) throw new Error("Falta 'Hablar por WhatsApp'");
      const [download] = await Promise.all([page.waitForEvent("download"), item.getByRole("button", { name: "Agregar al calendario" }).click()]);
      if (!download.suggestedFilename().endsWith(".ics")) throw new Error("El calendario no descarga un .ics");
      await assertFits(page);
      await page.reload({ waitUntil: "load" });
      await until(() => page.getByTestId("my-booking").count(), 1, "Al recargar se perdió el turno");
      await item.getByRole("button", { name: /^Cancelar:/ }).click();
      await item.getByTestId("cancel-confirm").getByRole("button", { name: "No, conservar" }).click();
      await item.getByTestId("cancel-confirm").waitFor({ state: "detached" });
      await item.getByRole("button", { name: /^Cancelar:/ }).click();
      await assertFits(page);
      const confirm = item.getByTestId("cancel-confirm");
      const link = confirm.getByRole("link", { name: "Sí, cancelar y avisar" });
      if (!decodeURIComponent((await link.getAttribute("href")) ?? "").includes("quiero cancelar mi turno")) throw new Error("El aviso por WhatsApp no pide cancelar");
      // No se sale a WhatsApp en la prueba.
      await page.context().route("https://wa.me/**", (route) => route.fulfill({ body: "ok" }));
      await link.click();
      await page.getByTestId("my-bookings-empty").waitFor();
    }, { viewport, session: null });
  }

  await check(browser, "Mis turnos: un turno pasado va a 'Pasados'; con datos rotos o almacenamiento bloqueado no se rompe", async (page) => {
    const past = { code: "T-PASADO", slug: "glowesthetic", business: "Glow Esthetic", city: "Palermo", mapsQuery: "Glow Esthetic, Palermo", service: "Limpieza facial", staff: "Ana", date: "2020-01-02", time: "10:00", duration: "1 h" };
    await page.addInitScript((value) => { if (!sessionStorage.getItem("sembrado")) { sessionStorage.setItem("sembrado", "1"); localStorage.setItem("tf-mis-turnos", value); } }, JSON.stringify([past, { code: 5 }, "roto"]));
    await go(page, "/mis-turnos");
    await page.getByRole("heading", { name: "Pasados (1)" }).waitFor();
    await page.getByText("No tenés turnos próximos.").waitFor();
    if (await page.getByTestId("my-booking").isVisible()) throw new Error("Los turnos pasados no arrancan plegados");
    await page.getByTestId("past-bookings").locator("summary").click();
    await page.getByTestId("my-booking").getByRole("button", { name: /Quitar de la lista/ }).waitFor();
    await until(() => page.getByTestId("my-booking").count(), 1, "Datos inválidos no se ignoraron");
    await page.evaluate(() => localStorage.setItem("tf-mis-turnos", "{no es json"));
    await page.reload({ waitUntil: "load" });
    await page.getByTestId("my-bookings-empty").waitFor();
  }, { session: null });

  await check(browser, "Mis turnos: 'Reservar de nuevo' abre la reserva con el mismo servicio, o el catálogo si ya no existe", async (page) => {
    const base = { slug: "glowesthetic", business: "Glow Esthetic", city: "Palermo", mapsQuery: "Glow Esthetic, Palermo", staff: "Ana", date: "2020-01-02", time: "10:00", duration: "1 h" };
    const list = [{ ...base, code: "T-EXISTE", service: "Semipermanente" }, { ...base, code: "T-NOESTA", service: "Servicio que ya no está", date: "2020-01-01" }];
    await page.addInitScript((value) => localStorage.setItem("tf-mis-turnos", value), JSON.stringify(list));
    const again = async (index) => {
      await go(page, "/mis-turnos");
      await page.getByTestId("past-bookings").locator("summary").click();
      await page.getByRole("link", { name: "Reservar de nuevo" }).nth(index).click();
    };
    await again(0);
    await page.waitForURL(/\/booking\?serviceId=101$/);
    await page.getByRole("heading", { name: "Semipermanente" }).waitFor();
    await again(1);
    await page.waitForURL(/\/site\/glowesthetic\/services$/);
  }, { session: null });

  await check(browser, "Mis turnos: con el almacenamiento bloqueado la página abre vacía", async (page) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", { get() { throw new DOMException("bloqueado", "SecurityError"); }, configurable: true });
    });
    await go(page, "/mis-turnos");
    await page.getByTestId("my-bookings-empty").waitFor();
  }, { session: null });

  section("Sitio de negocio: galería");
  await check(browser, "Galerías: 6 imágenes distintas o más por negocio, que existen y pesan poco", async (page) => {
    for (const { slug, gallery } of businesses) {
      const images = gallery.map((item) => item.image);
      if (images.length < 6 || new Set(images).size !== images.length) throw new Error(`${slug}: ${images.join(", ")}`);
      if (new Set(gallery.map((item) => item.title)).size !== gallery.length) throw new Error(`${slug}: títulos repetidos`);
      for (const image of images) {
        const size = fs.statSync(`public${image}`).size;
        if (image.endsWith(".svg") && size > 30000) throw new Error(`${image} pesa ${size}`);
      }
    }
    await go(page, "/site/glowesthetic");
    for (const photo of await page.getByTestId("gallery-photo").locator("img").all()) {
      await photo.scrollIntoViewIfNeeded();
      await until(() => photo.evaluate((img) => img.naturalWidth > 0), (ok) => ok, "Una imagen de la galería no cargó");
    }
  }, { session: null });
  for (const viewport of VIEWPORTS) {
    await check(browser, `Galería en ${viewport.width}px: el visor abre, pasa de foto con teclado y deslizando, cierra con Escape y devuelve el foco`, async (page) => {
      await go(page, "/site/glowesthetic");
      const photos = page.getByTestId("gallery-photo");
      const total = await photos.count();
      if (total < 2) throw new Error("La galería de prueba tiene menos de 2 fotos");
      const viewer = page.getByTestId("gallery-viewer");
      const caption = page.getByTestId("gallery-caption");
      await photos.nth(0).scrollIntoViewIfNeeded();
      await photos.nth(0).click();
      await viewer.waitFor({ state: "visible" });
      await until(() => caption.innerText(), (text) => text.includes(`1 de ${total}`), "El visor no muestra 'foto 1'");
      if (!(await viewer.locator("img").first().getAttribute("alt"))) throw new Error("La foto ampliada no tiene texto alternativo");
      // El foco queda adentro del visor
      const focusInside = () => page.evaluate(() => !!document.activeElement?.closest("dialog"));
      if (!(await focusInside())) throw new Error("El foco no entró al visor");
      for (let i = 0; i < 6; i++) await page.keyboard.press("Tab");
      if (!(await focusInside())) throw new Error("El foco se escapó del visor con Tab");
      await page.keyboard.press("ArrowRight");
      await until(() => caption.innerText(), (text) => text.includes(`2 de ${total}`), "La flecha derecha no pasó a la foto 2");
      await page.keyboard.press("ArrowLeft");
      await until(() => caption.innerText(), (text) => text.includes(`1 de ${total}`), "La flecha izquierda no volvió");
      await viewer.getByRole("button", { name: "Siguiente" }).click();
      await until(() => caption.innerText(), (text) => text.includes(`2 de ${total}`), "El botón Siguiente no anda");
      // Deslizar hacia la izquierda: foto siguiente
      await page.evaluate(() => {
        const target = document.querySelector('[data-testid="gallery-viewer"] img');
        const touch = (x) => new Touch({ identifier: 1, target, clientX: x, clientY: 100 });
        target.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [touch(300)], changedTouches: [touch(300)] }));
        target.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [touch(100)] }));
      });
      await until(() => caption.innerText(), (text) => text.includes(`3 de ${total}`) || total === 2, "Deslizar no pasó de foto");
      await assertFits(page);
      await page.keyboard.press("Escape");
      await viewer.waitFor({ state: "hidden" });
      const focusedLabel = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
      if (!focusedLabel?.startsWith("Ampliar foto")) throw new Error(`Al cerrar el foco quedó en "${focusedLabel}"`);
    }, { viewport, session: null });
  }

  section("Sitio de negocio: servicios por categoría");
  for (const viewport of VIEWPORTS) {
    await check(browser, `Servicios en ${viewport.width}px: por categoría, precios alineados, buscador, chips, secciones plegables, seña y cada servicio abre la reserva con él elegido`, async (page) => {
      for (const business of businesses) {
        const total = business.categories.reduce((n, c) => n + c.services.length, 0);
        await go(page, `/site/${business.slug}/services`);
        await page.getByRole("heading", { level: 2 }).first().waitFor();
        const headings = await page.getByRole("heading", { level: 2 }).allInnerTexts();
        if (headings.join("|") !== business.categories.map((c) => c.name).join("|")) throw new Error(`${business.slug}: categorías "${headings.join(", ")}"`);
        const search = await page.getByRole("searchbox", { name: "Buscar servicio" }).count();
        if (search !== 1) throw new Error(`${business.slug}: ${total} servicios y buscador=${search}`);
        const chips = await page.getByTestId("category-chips").getByRole("button").allInnerTexts();
        const wantedChips = business.categories.length > 1 ? business.categories.map((c) => c.name) : [];
        if (chips.join("|") !== wantedChips.join("|")) throw new Error(`${business.slug}: chips "${chips.join(", ")}"`);
        await assertFits(page);
      }
      // Glow tiene muchos servicios: se abre una categoría y los precios quedan alineados a la derecha
      await go(page, "/site/glowesthetic/services");
      const prices = page.getByTestId("service-price");
      await prices.first().waitFor();
      const rights = await prices.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().right)));
      if (new Set(rights).size !== 1) throw new Error(`Los precios no quedan alineados: ${rights.join(", ")}`);
      const glowBusiness = business0(businesses, "glowesthetic");
      const first = glowBusiness.categories[0].services[0];
      await page.waitForLoadState("networkidle");
      const header = page.getByRole("button", { name: new RegExp(`^${glowBusiness.categories[0].name}`) }).filter({ has: page.locator("h2") });
      if (first.deposit > 0) await page.locator("article").first().getByText(`Seña: ${formatPrice(first.deposit)}`).waitFor();
      await header.click();
      await until(() => page.locator("article").count(), 0, "La categoría no se pliega");
      await header.click();
      // El chip de otra categoría la abre
      const last = glowBusiness.categories.at(-1);
      await page.getByTestId("category-chips").getByRole("button", { name: last.name }).click();
      await page.getByRole("heading", { level: 3, name: last.services[0].name, exact: true }).waitFor();
      await page.getByRole("searchbox", { name: "Buscar servicio" }).fill(first.name);
      await until(() => page.locator("article h3").first().innerText(), first.name, "Buscar no filtra");
      await page.getByRole("searchbox", { name: "Buscar servicio" }).fill("");
      const link = page.locator("article a").first();
      const href = await link.getAttribute("href");
      if (href !== `/site/glowesthetic/booking?serviceId=${first.id}`) throw new Error(`El primer servicio lleva a "${href}"`);
      await link.click();
      await page.waitForURL(`**/booking?serviceId=${first.id}`);
      await page.getByText(first.name).first().waitFor();
    }, { viewport, session: null });
  }

  section("Reserva: volver sin perder lo elegido");
  for (const viewport of VIEWPORTS) {
    await check(browser, `Reserva en ${viewport.width}px: los pasos hechos son links que conservan lo elegido`, async (page) => {
      const date = isoDay(5);
      await go(page, `/site/glowesthetic/booking/confirmation?serviceId=101&staffId=1&date=${date}&time=10:30`);
      const steps = page.getByTestId("booking-steps").getByTestId("step-link");
      await until(() => steps.count(), 2, "Faltan los links de los pasos hechos");
      if (await page.locator('[aria-current="step"] a').count()) throw new Error("El paso actual no debería ser un link");
      await assertFits(page);
      // Volver al paso 2 conserva profesional, día y horario
      await steps.nth(1).click();
      await page.waitForURL(`**/booking?serviceId=101&staffId=1&date=${date}&time=10:30`);
      await page.locator('[aria-current="step"]', { hasText: "2. Día y hora" }).waitFor();
      await page.locator('a[aria-current="true"][href*="time=10:30"]').waitFor();
      // Y de ahí, al paso 1
      await page.getByTestId("booking-steps").getByTestId("step-link").nth(0).click();
      await page.waitForURL("**/services");
    }, { viewport, session: null });
  }

  section("Sitio de negocio: compartir");
  await check(browser, "Compartir: con navigator.share abre la ventana del sistema con título y link (y cancelar no molesta)", async (page) => {
    await page.addInitScript(() => {
      window.__shared = [];
      navigator.share = async (data) => {
        window.__shared.push(data);
        if (window.__cancel) throw new DOMException("cancelado", "AbortError");
      };
    });
    await go(page, "/site/manos-de-seda");
    await page.getByRole("button", { name: "Compartir" }).click();
    const [data] = await until(() => page.evaluate(() => window.__shared), (list) => list.length === 1, "No llamó a navigator.share");
    if (data.title !== "Manos de Seda" || new URL(data.url).pathname !== "/site/manos-de-seda") throw new Error(`Datos compartidos: ${JSON.stringify(data)}`);
    if (await page.getByTestId("share-notice").count()) throw new Error("Mostró aviso aunque compartió con el sistema");
    await page.evaluate(() => { window.__cancel = true; });
    await page.getByRole("button", { name: "Compartir" }).click();
    await until(() => page.evaluate(() => window.__shared.length), 2, "No volvió a compartir");
    await page.waitForTimeout(200);
    if (await page.getByTestId("share-notice").count()) throw new Error("Cancelar la ventana no debería mostrar nada");
  }, { session: null });

  await check(browser, "Compartir: sin navigator.share copia el link, avisa 'Link copiado' y ofrece WhatsApp", async (page) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
      window.__copied = [];
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text) => { window.__copied.push(text); } }, configurable: true });
    });
    await go(page, "/site/manos-de-seda");
    await page.getByRole("button", { name: "Compartir" }).click();
    const notice = page.getByTestId("share-notice");
    await notice.getByText("Link copiado").waitFor();
    const copied = await page.evaluate(() => window.__copied);
    if (copied.length !== 1 || new URL(copied[0]).pathname !== "/site/manos-de-seda") throw new Error(`Copió ${JSON.stringify(copied)}`);
    const { text } = readWhatsApp(await notice.getByRole("link", { name: "Mandar por WhatsApp" }).getAttribute("href"));
    if (!text.includes("Manos de Seda") || !text.includes(copied[0])) throw new Error(`Mensaje de WhatsApp: ${text}`);
    await assertFits(page);
  }, { session: null });

  await check(browser, "Compartir: si tampoco se puede copiar, muestra el link para copiarlo a mano", async (page) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => { throw new Error("sin permiso"); } }, configurable: true });
    });
    await go(page, "/site/manos-de-seda");
    await page.getByRole("button", { name: "Compartir" }).click();
    await page.getByTestId("share-notice").getByText(/No se pudo copiar.*\/site\/manos-de-seda/).waitFor();
  }, { session: null });

  await check(browser, "Compartir al reservar: compartir, copiar link y WhatsApp llevan solo el negocio con ?ref=compartido", async (page) => {
    await page.addInitScript(() => {
      window.__shared = [];
      window.__copied = [];
      navigator.share = async (data) => { window.__shared.push(data); };
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text) => { window.__copied.push(text); } }, configurable: true });
    });
    await go(page, `/site/glowesthetic/booking/confirmation?serviceId=101&staffId=1&date=${isoDay(9)}&time=11:00`);
    await page.locator('input[name="customer"]').fill("Clienta Comparte");
    await page.locator('input[name="phone"]').fill("11 2345 6789");
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    const box = page.getByTestId("share-business");
    await box.getByRole("button", { name: "Compartir" }).click();
    const [data] = await until(() => page.evaluate(() => window.__shared), (list) => list.length === 1, "No llamó a navigator.share");
    await box.getByRole("button", { name: "Copiar link" }).click();
    await box.getByText("Link copiado").waitFor();
    const [copied] = await page.evaluate(() => window.__copied);
    const url = new URL(copied);
    if (url.pathname !== "/site/glowesthetic" || url.search !== "?ref=compartido" || data.url !== copied) throw new Error(`Links: ${copied} / ${data.url}`);
    const { text } = readWhatsApp(await box.getByRole("link", { name: "Mandar el link por WhatsApp" }).getAttribute("href"));
    if (!text.includes(copied) || /Clienta|2345/.test(text + JSON.stringify(data))) throw new Error(`Texto compartido: ${text}`);
    await assertFits(page);
  }, { session: null });

  await check(browser, "Para tus redes: el panel descarga imágenes PNG de 1080x1350 y 1080x1920", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByRole("tab", { name: /Mi página/ }).click();
    const box = page.getByTestId("social-images");
    await box.getByLabel("Estilo").selectOption("servicio");
    for (const [name, height] of [["Publicación (1080×1350)", 1350], ["Historia (1080×1920)", 1920]]) {
      const href = await box.getByRole("link", { name }).getAttribute("href");
      const res = await page.request.get(BASE + href, { timeout: 60000 });
      if (res.status() !== 200 || res.headers()["content-type"] !== "image/png") throw new Error(`${href}: ${res.status()}`);
      const png = await res.body();
      if (png.readUInt32BE(16) !== 1080 || png.readUInt32BE(20) !== height) throw new Error(`Medidas: ${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`);
      if (!/^attachment; filename=.+\.png"$/.test(res.headers()["content-disposition"] ?? "")) throw new Error("No se descarga como archivo");
    }
    const [download] = await Promise.all([page.waitForEvent("download"), box.getByRole("link", { name: "Historia (1080×1920)" }).click()]);
    if (!download.suggestedFilename().endsWith(".png")) throw new Error(download.suggestedFilename());
    for (const bad of ["/api/redes/no-existe", "/api/redes/glowesthetic?formato=otro"]) {
      if ((await page.request.get(BASE + bad)).status() !== 404) throw new Error(`${bad} debería dar 404`);
    }
    await assertFits(page);
  });

  section("App instalable (manifest)");
  await check(browser, "Manifest: /manifest.webmanifest es JSON válido con nombre, colores e ícono que existe; el layout declara theme-color", async (page) => {
    const res = await page.request.get(`${BASE}/manifest.webmanifest`);
    if (res.status() !== 200) throw new Error(`/manifest.webmanifest devolvió ${res.status()}`);
    const manifest = JSON.parse(await res.text());
    if (!manifest.name || !manifest.short_name || manifest.display !== "standalone" || manifest.start_url !== "/") throw new Error(`Manifest incompleto: ${JSON.stringify(manifest)}`);
    if (!/^#[0-9a-f]{6}$/i.test(manifest.theme_color) || !/^#[0-9a-f]{6}$/i.test(manifest.background_color)) throw new Error("Colores inválidos");
    if (!manifest.icons?.length) throw new Error("Sin íconos");
    for (const icon of manifest.icons) {
      const img = await page.request.get(BASE + icon.src);
      if (img.status() !== 200 || !(img.headers()["content-type"] ?? "").startsWith("image/")) throw new Error(`El ícono ${icon.src} no responde como imagen`);
    }
    for (const route of ["/", "/site/glowesthetic", "/dashboard/glowesthetic"]) {
      await go(page, route);
      if ((await page.locator('meta[name="theme-color"]').getAttribute("content")) !== manifest.theme_color) throw new Error(`${route}: falta theme-color`);
      if (!(await page.locator('link[rel="manifest"]').count())) throw new Error(`${route}: falta el link al manifest`);
    }
  }, { session: "glowesthetic" });

  await check(browser, "Instalar la app: el aviso aparece solo si el navegador lo permite, instala y se puede cerrar", async (page) => {
    const offer = () => page.evaluate(() => {
      const event = new Event("beforeinstallprompt", { cancelable: true });
      event.prompt = async () => { window.qaPrompted = true; };
      window.dispatchEvent(event);
    });
    const hint = page.getByTestId("install-hint");
    // PNG de 192 y 512 de verdad, y el de iPhone declarado
    for (const [file, size] of [["icon-192", 192], ["icon-512", 512], ["maskable-512", 512]]) {
      const png = await (await page.request.get(`${BASE}/icons/${file}.png`)).body();
      if (png.readUInt32BE(16) !== size || png.readUInt32BE(20) !== size) throw new Error(`${file}.png no mide ${size}px`);
    }
    for (const route of ["/mis-turnos", "/dashboard/glowesthetic"]) {
      await go(page, route);
      await page.waitForLoadState("networkidle");
      if (route.startsWith("/dashboard")) await page.getByText("Datos reales de Supabase").waitFor();
      if (!(await page.locator('link[rel="apple-touch-icon"]').count())) throw new Error(`${route}: falta el ícono para iPhone`);
      if (await hint.count()) throw new Error(`${route}: el aviso aparece sin que el navegador lo ofrezca`);
      await offer();
      await hint.waitFor();
      await assertFits(page);
      await hint.getByRole("button", { name: "Instalar" }).click();
      await until(() => page.evaluate(() => window.qaPrompted === true), true, `${route}: no abrió el aviso del navegador`);
      await hint.waitFor({ state: "detached" });
    }
    await offer();
    await hint.getByRole("button", { name: "Ahora no" }).click();
    await page.reload({ waitUntil: "load" });
    await page.getByText("Datos reales de Supabase").waitFor();
    await offer();
    await twoFrames(page);
    if (await hint.count()) throw new Error("El aviso volvió después de 'Ahora no'");
  }, { session: "glowesthetic" });

  section("Panel: barra de navegación");
  await check(browser, "Panel en 390px: barra inferior fija con 5 pestañas con ícono y texto, zonas de 44px y sin tapar el contenido", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    const bar = page.getByTestId("panel-tabbar");
    const info = await bar.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return { position: getComputedStyle(el).position, bottom: Math.round(box.bottom), top: box.top, width: Math.round(box.width),
        tabs: [...el.querySelectorAll('[role="tab"]')].map((tab) => ({ text: tab.textContent.trim().replace(/\d+$/, ""), h: tab.getBoundingClientRect().height, w: tab.getBoundingClientRect().width, icon: !!tab.querySelector("svg") })) };
    });
    if (info.position !== "fixed" || info.bottom !== 844 || info.width !== 390) throw new Error(`La barra no está fija abajo: ${JSON.stringify(info)}`);
    if (info.tabs.map((tab) => tab.text).join("|") !== PANEL_TABS.join("|")) throw new Error(`Pestañas: ${info.tabs.map((tab) => tab.text).join(", ")}`);
    if (info.tabs.some((tab) => tab.h < 44 || tab.w < 44 || !tab.icon)) throw new Error(`Zona táctil o ícono faltante: ${JSON.stringify(info.tabs)}`);
    // Al llegar al final de cada pestaña, el contenido queda por encima de la barra
    for (const name of PANEL_TABS) {
      await openTab(page, name);
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      await twoFrames(page);
      const covered = await page.evaluate(() => {
        const top = document.querySelector('[data-testid="panel-tabbar"]').getBoundingClientRect().top;
        const panel = document.querySelector('[role="tabpanel"]');
        return panel.getBoundingClientRect().bottom > top ? Math.round(panel.getBoundingClientRect().bottom - top) : 0;
      });
      if (covered) throw new Error(`"${name}": la barra tapa ${covered}px del final del contenido`);
    }
    if ((await page.getByRole("tab", { selected: true }).innerText()).trim() !== "Más") throw new Error("No marca la pestaña elegida");
    await assertFits(page);
  });

  await check(browser, "Panel en 1280px: las pestañas siguen arriba, en la página y sin íconos", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    const info = await page.getByTestId("panel-tabbar").evaluate((el) => ({ position: getComputedStyle(el).position, top: el.getBoundingClientRect().top,
      icons: [...el.querySelectorAll("svg")].filter((svg) => getComputedStyle(svg).display !== "none").length }));
    if (info.position === "fixed" || info.top > 500 || info.icons) throw new Error(`Barra en compu: ${JSON.stringify(info)}`);
  }, { viewport: VIEWPORTS[1] });

  section("Panel: editar mi página y horarios del personal");
  const glowRow = async () => (await (await fetch(`http://localhost:${MOCK_PORT}/rest/v1/businesses?id=eq.1`)).json())[0];
  const openEditPage = async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    await openTab(page, "Mi página");
    const card = page.getByTestId("edit-page-card");
    await card.waitFor();
    await until(() => card.getByTestId("edit-page-save").isEnabled(), true, "El formulario no terminó de cargar");
    return card;
  };

  for (const viewport of VIEWPORTS) {
    await check(browser, `Editar mi página en ${viewport.width}px: arranca con los datos de ejemplo, con contador, vista previa y link a la página`, async (page) => {
      const card = await openEditPage(page);
      if ((await card.getByTestId("edit-page-description").inputValue()) !== glow.description) throw new Error("La descripción no es la del archivo");
      if ((await card.getByTestId("edit-page-whatsapp").inputValue()) !== glow.whatsapp) throw new Error("El WhatsApp no es el del archivo");
      if ((await card.getByTestId("edit-page-address").inputValue()) !== "") throw new Error("La dirección debería estar vacía");
      await card.getByTestId("accent-frambuesa").waitFor();
      if (!(await card.getByTestId("accent-frambuesa").isChecked())) throw new Error("No marca el color actual");
      const left = MAX_DESC - glow.description.length;
      await card.getByText(`Te quedan ${left} de ${MAX_DESC} letras.`).waitFor();
      await card.getByTestId("accent-oceano").check();
      if ((await card.getByTestId("edit-page-preview").getAttribute("data-accent")) !== "#1d4ed8") throw new Error("La vista previa no cambió de color");
      const link = card.getByTestId("edit-page-link");
      if ((await link.getAttribute("href")) !== "/site/glowesthetic" || (await link.getAttribute("target")) !== "_blank") throw new Error("El link 'Ver mi página' está mal");
      await assertFits(page);
    }, { viewport });
  }

  await check(browser, "Editar mi página: lo guardado en la base aparece en el formulario", async (page) => {
    await patchMock("businesses", 1, { description: "Descripción guardada antes", whatsapp: "11 5555-0202", address: "Calle Falsa 123", accent: "terracota" });
    const card = await openEditPage(page);
    await until(() => card.getByTestId("edit-page-description").inputValue(), "Descripción guardada antes", "No muestra la descripción guardada");
    if ((await card.getByTestId("edit-page-whatsapp").inputValue()) !== "11 5555-0202") throw new Error("No muestra el WhatsApp guardado");
    if ((await card.getByTestId("edit-page-address").inputValue()) !== "Calle Falsa 123") throw new Error("No muestra la dirección guardada");
    if (!(await card.getByTestId("accent-terracota").isChecked())) throw new Error("No marca el color guardado");
  });

  await check(browser, "Editar mi página: guardar avisa que se guardó y la página pública muestra los cambios", async (page) => {
    const card = await openEditPage(page);
    await card.getByTestId("edit-page-description").fill("  Nueva descripción del negocio  ");
    await card.getByTestId("edit-page-preview").getByText("Nueva descripción del negocio").waitFor();
    await card.getByTestId("edit-page-whatsapp").fill("11 5555-0303");
    await card.getByTestId("edit-page-address").fill("Av. Santa Fe 4321");
    await card.getByTestId("preview-address").getByText("Av. Santa Fe 4321").waitFor();
    await card.getByTestId("preview-whatsapp").getByText("11 5555-0303").waitFor();
    await page.getByTestId("my-explore").getByRole("radio", { name: "Bossa" }).check();
    await card.getByTestId("preview-music").getByText("Bossa").waitFor();
    await card.getByTestId("accent-bosque").check();
    await card.getByTestId("edit-page-save").click();
    await card.getByTestId("edit-page-success").getByText(/Se guardó/).waitFor();
    const row = await glowRow();
    if (row.description !== "Nueva descripción del negocio" || row.whatsapp !== "11 5555-0303" || row.address !== "Av. Santa Fe 4321" || row.accent !== "bosque") {
      throw new Error(`La base quedó así: ${JSON.stringify(row)}`);
    }
    const site = await readGlowSite(page);
    if (site.description !== "Nueva descripción del negocio" || site.accent !== "#115e59") throw new Error(`La página pública: ${JSON.stringify(site)}`);
    if (site.whatsapp.join() !== "5491155550303,5491155550303") throw new Error(`WhatsApp público: ${site.whatsapp}`);
    if (!site.visit.includes("Av. Santa Fe 4321")) throw new Error("La página no muestra la dirección");
  });

  await check(browser, "Editar mi página: dejar WhatsApp y dirección vacíos los oculta; descripción vacía usa la de ejemplo", async (page) => {
    const card = await openEditPage(page);
    await card.getByTestId("edit-page-description").fill("");
    await card.getByTestId("edit-page-whatsapp").fill("");
    await card.getByTestId("edit-page-save").click();
    await card.getByTestId("edit-page-success").waitFor();
    const site = await readGlowSite(page);
    if (site.description !== glow.description) throw new Error("La descripción vacía no usó la de ejemplo");
    if (site.whatsapp.length !== 0) throw new Error("Muestra WhatsApp aunque se borró");
  });

  await check(browser, "Editar mi página: datos inválidos se marcan, no se guardan y llevan al campo", async (page) => {
    const card = await openEditPage(page);
    await card.getByTestId("edit-page-description").fill("x".repeat(MAX_DESC + 1));
    await card.getByText(`Te pasaste por 1 (máximo ${MAX_DESC} letras).`).waitFor();
    await card.getByTestId("edit-page-whatsapp").fill("123");
    await card.getByTestId("edit-page-save").click();
    await card.getByTestId("edit-page-description-error").waitFor();
    await card.getByTestId("edit-page-whatsapp-error").waitFor();
    await card.getByTestId("edit-page-error").getByText(/Revisá los datos/).waitFor();
    if ((await card.getByTestId("edit-page-success").count()) > 0) throw new Error("Dice que se guardó con datos inválidos");
    if (!(await card.getByTestId("edit-page-description").evaluate((el) => el === document.activeElement))) throw new Error("El foco no va al primer campo con error");
    const row = await glowRow();
    if (row.description !== undefined || row.whatsapp !== undefined) throw new Error("Guardó datos inválidos en la base");
    // Sin scroll horizontal aunque la descripción sea una sola palabra larguísima (assertFits no sirve acá:
    // la descripción larga hace que el cuadro de texto tenga su propio scroll vertical).
    if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)) throw new Error("Hay scroll horizontal");
  });

  await check(browser, "Editar mi página: si la base rechaza el cambio, avisa que no se guardó", async (page) => {
    const card = await openEditPage(page);
    await page.route("**/rest/v1/businesses*", (route) =>
      route.request().method() === "PATCH"
        ? route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "[]" })
        : route.continue());
    await card.getByTestId("edit-page-description").fill("Esto no se guarda");
    await card.getByTestId("edit-page-save").click();
    await card.getByTestId("edit-page-error").getByText(/No se pudo guardar/).waitFor();
    if ((await card.getByTestId("edit-page-success").count()) > 0) throw new Error("Dice que se guardó sin guardarse");
  });

  await check(browser, "Personal: rechaza un fin anterior al inicio y guarda un horario válido", async (page) => {
    await go(page, "/dashboard/glowesthetic/settings/staff");
    await page.getByRole("button", { name: "Editar Sofía" }).click();
    await page.locator("#personal-1-inicio").fill("17:00");
    await page.locator("#personal-1-fin").fill("09:00");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await page.getByTestId("staff-save-error").getByText(/posterior/).waitFor();
    const staffRow = async () => (await (await fetch(`http://localhost:${MOCK_PORT}/rest/v1/staff?id=eq.1`)).json())[0];
    if ((await staffRow()).start_hour !== "09:00") throw new Error("Guardó un horario al revés");
    await page.locator("#personal-1-inicio").fill("10:00");
    await page.locator("#personal-1-fin").fill("16:00");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await page.getByRole("button", { name: "Editar Sofía" }).waitFor();
    const saved = await staffRow();
    if (saved.start_hour !== "10:00" || saved.end_hour !== "16:00") throw new Error(`Horario guardado: ${saved.start_hour}-${saved.end_hour}`);
  });

  await check(browser, "Personal: si no se puede guardar el horario, avisa y no cierra la edición", async (page) => {
    await go(page, "/dashboard/glowesthetic/settings/staff");
    await page.getByRole("button", { name: "Editar Sofía" }).click();
    await page.route("**/rest/v1/staff*", (route) =>
      route.request().method() === "PATCH"
        ? route.fulfill({ status: 401, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ code: "42501", message: "permission denied" }) })
        : route.continue());
    await page.locator("#personal-1-fin").fill("17:00");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await page.getByTestId("staff-save-error").getByText(/No se pudo guardar/).waitFor();
    if ((await page.locator("#personal-1-fin").count()) !== 1) throw new Error("Cerró la edición aunque no se guardó");
  });

  section("Zonas táctiles y tamaño de texto");
  await check(browser, "Celular (390px): lo que se toca mide 44×44 px y el texto no baja de 14 px en portada, sitio, reserva y panel", async (page) => {
    const found = [];
    const scan = async (where) => {
      await page.waitForLoadState("networkidle");
      await settle(page);
      found.push(...(await touchProblems(page)).map((problem) => `${where}: ${problem}`));
    };
    await goHome(page); await scan("/");
    await go(page, "/negocios"); await scan("/negocios");
    await go(page, "/ingresar"); await scan("/ingresar");
    await go(page, "/site/glowesthetic"); await scan("/site/glowesthetic");
    await go(page, "/site/glowesthetic/services"); await scan("/services");
    await go(page, `/site/glowesthetic/booking?serviceId=101&staffId=1&date=${isoDay(5)}&time=09:00`); await scan("/booking");
    await go(page, `/site/glowesthetic/booking/confirmation?serviceId=101&staffId=1&date=${isoDay(5)}&time=09:00`); await scan("/confirmation");
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    for (const tab of PANEL_TABS) { await openTab(page, tab); await scan(`panel ${tab}`); }
    if (found.length) { console.log(found.map((f) => `      · ${f}`).join("\n")); throw new Error(`${found.length} problemas: ${found.slice(0, 3).join(" | ")}`); }
  });

  section("Links de las pantallas principales");
  await check(browser, "Links: ninguno interno da 404 y los de WhatsApp y Google Maps están bien armados", async (page) => {
    const seen = new Set();
    const external = new Set();
    for (const route of ["/", "/negocios", "/site/glowesthetic", "/site/glowesthetic/services", "/dashboard/glowesthetic"]) {
      await go(page, route);
      await page.waitForLoadState("networkidle");
      if (route.startsWith("/dashboard")) await page.getByText("Datos reales de Supabase").waitFor();
      const hrefs = await page.locator("a[href]").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
      for (const href of hrefs) {
        if (href.startsWith("/")) seen.add(href.split("#")[0] || "/");
        else if (/^https?:/.test(href)) external.add(href);
      }
    }
    if (seen.size < 8) throw new Error(`Se encontraron solo ${seen.size} links internos`);
    for (const href of seen) {
      const res = await fetch(BASE + href, { redirect: "follow" });
      if (res.status >= 400) throw new Error(`El link ${href} devuelve ${res.status}`);
    }
    if (![...external].some((href) => href.startsWith("https://wa.me/"))) throw new Error("No se encontró ningún link de WhatsApp para revisar");
    for (const href of external) {
      const url = new URL(href);
      if (url.hostname === "wa.me" && !/^\/549\d{10}$/.test(url.pathname)) throw new Error(`Link de WhatsApp mal armado: ${href}`);
      if (url.hostname === "www.google.com" && url.pathname === "/maps/search/" && !(url.searchParams.get("api") === "1" && url.searchParams.get("query")?.trim())) {
        throw new Error(`Link de Google Maps mal armado: ${href}`);
      }
    }
  });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en ${viewport.width}px: grilla semanal con cada turno en su franja y cambio de semana`, async (page) => {
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      await openTab(page, "Turnos");
      const grid = page.getByTestId("week-grid");
      await grid.locator(`[data-slot="${isoDay(0)} 07"]`).getByText("Franja Temprana").waitFor();
      const range = await grid.getByTestId("week-range").innerText();
      await assertFits(page);
      await grid.getByRole("button", { name: "Siguiente ›" }).click();
      await until(() => grid.getByTestId("week-range").innerText(), (value) => value !== range, "No cambió de semana");
      await grid.locator(`[data-slot="${isoDay(7)} 07"]`).getByText("Semana Que Viene").waitFor();
      await grid.getByRole("button", { name: "‹ Anterior" }).click();
      await until(() => grid.getByTestId("week-range").innerText(), range, "No volvió a la semana actual");
      await assertFits(page);
    }, { viewport, data: [
      { customer: "Franja Temprana", date: isoDay(0), time: "07:30" },
      { customer: "Semana Que Viene", date: isoDay(7), time: "07:00" },
    ] });
  }

  section("Panel: pestaña Clientes");
  for (const viewport of VIEWPORTS) {
    await check(browser, `Clientes en ${viewport.width}px: lista única por nombre y teléfono, visitas, último turno, servicio favorito, buscador y WhatsApp`, async (page) => {
      await go(page, "/dashboard/glowesthetic");
      await page.getByText("Datos reales de Supabase").waitFor();
      await openTab(page, "Más");
      const rows = page.getByTestId("customer-row");
      await until(() => rows.count(), 6, "Se esperaban 6 clientes (4 de siempre + Ana y Bruno)");
      const names = (await rows.locator("h3").allInnerTexts()).map((text) => text.trim());
      // El último turno más lejano primero: Ana (en 2 días), Sofía (mañana), los de hoy, y Bruno (hace 5 días)
      if (names[0] !== "Ana Díaz" || names[1] !== "Sofía Ruiz" || names[5] !== "Bruno Sosa") throw new Error(`Orden de clientes: ${names.join(", ")}`);
      const ana = rows.filter({ hasText: "Ana Díaz" });
      // Tres turnos con el mismo teléfono escrito de dos formas = una sola clienta; el cancelado no cuenta
      const visits = (await ana.getByTestId("customer-visits").innerText()).replace(/\s+/g, " ").trim();
      if (visits !== "3 (1 cancelado)") throw new Error(`Visitas de Ana: "${visits}"`);
      const anaText = await ana.innerText();
      if (!anaText.includes(formatDateShort(isoDay(2)))) throw new Error(`Último turno de Ana: ${anaText}`);
      if (!anaText.includes("Kapping gel")) throw new Error(`Servicio de Ana: ${anaText}`);
      const { number, text } = readWhatsApp(await ana.getByRole("link", { name: "WhatsApp a Ana Díaz" }).getAttribute("href"));
      if (number !== "5491155550001" || !text.includes("Glow Esthetic")) throw new Error(`WhatsApp de Ana: ${number} "${text}"`);
      // Sin teléfono no hay botón
      const bruno = rows.filter({ hasText: "Bruno Sosa" });
      if (!(await bruno.innerText()).includes("Sin teléfono") || (await bruno.getByRole("link").count())) throw new Error("Bruno no tiene teléfono: no debería tener botón");
      if (!(await bruno.getByTestId("customer-visits").innerText()).startsWith("0")) throw new Error("Bruno solo tiene un turno cancelado: 0 visitas");
      // Ficha: historial completo, del más nuevo al más viejo
      await ana.getByText("Ver historial (4 turnos)").click();
      const history = await ana.getByTestId("customer-history").locator("li").allInnerTexts();
      if (history.length !== 4 || !history[0].includes(formatDateShort(isoDay(2))) || !history[1].includes("Cancelado")) throw new Error(`Historial de Ana: ${history.join(" / ")}`);
      await assertFits(page);
      // Buscador: sin tildes ni mayúsculas, y por teléfono
      const search = page.getByRole("searchbox", { name: "Buscar clientes" });
      await search.fill("DIAZ");
      await until(() => rows.count(), 1, "Buscar 'diaz' no encontró solo a Ana");
      await search.fill("5555 0001");
      await until(() => rows.count(), 1, "Buscar por teléfono no encontró a Ana");
      await search.fill("zzzz");
      await page.getByText("No encontramos a nadie con ese nombre").waitFor();
      await assertFits(page);
    }, { viewport, data: [
      { customer: "Ana Díaz", customer_phone: "11 5555-0001", service_id: 2, date: isoDay(-10), time: "10:00" },
      { customer: "Ana Díaz", customer_phone: "+54 9 11 5555 0001", service_id: 2, date: isoDay(-3), time: "11:00" },
      { customer: "ana  diaz", customer_phone: "011 15 5555 0001", service_id: 1, status: "pending", date: isoDay(2), time: "09:00" },
      { customer: "Ana Díaz", customer_phone: "11 5555-0001", service_id: 3, status: "cancelled", date: isoDay(-1), time: "16:00" },
      { customer: "Bruno Sosa", status: "cancelled", date: isoDay(-5), time: "17:00" },
    ] });
  }

  await check(browser, "Clientes: sin turnos muestra un mensaje amable", async (page) => {
    await go(page, "/dashboard/manos-de-seda");
    await page.getByText("Datos reales de Supabase").waitFor();
    await openTab(page, "Más");
    await page.getByText("Todavía no hay clientes").waitFor();
    if (await page.getByTestId("customer-row").count()) throw new Error("No debería haber clientes");
  }, { session: "manos-de-seda" });

  section("Movimiento, contraste y carga");
  const MOTION_ROUTES = ["/", "/negocios", "/site/glowesthetic", "/site/glowesthetic/services",
    `/site/glowesthetic/booking?serviceId=101&staffId=1&date=${isoDay(3)}`, "/dashboard/glowesthetic"];

  await check(browser, 'Movimiento: con "reducir movimiento" no hay animaciones ni transiciones', async (page) => {
    for (const route of MOTION_ROUTES) {
      await go(page, route);
      await page.waitForLoadState("networkidle");
      if (route.startsWith("/dashboard")) await page.getByText("Datos reales de Supabase").waitFor();
      await assertStill(page, route);
    }
    await go(page, "/negocios");
    await page.locator("#preguntas summary").first().click();
    await assertStill(page, "Pregunta abierta");
  }, { reducedMotion: "reduce" });

  await check(browser, "Movimiento: las secciones aparecen al bajar y terminan nítidas; nada tarda más de 0,25s", async (page) => {
    for (const route of ["/site/glowesthetic", "/negocios"]) {
      await go(page, route);
      await page.waitForLoadState("networkidle");
      const section = page.locator("main section").last();
      const start = await section.evaluate((el) => {
        const style = getComputedStyle(el);
        return { name: style.animationName, timeline: style.animationTimeline, opacity: Number(style.opacity) };
      });
      if (start.name !== "ui-reveal" || !start.timeline.startsWith("view(")) throw new Error(`${route}: la sección no aparece con el scroll (${JSON.stringify(start)})`);
      if (start.opacity > 0.9) throw new Error(`${route}: antes de bajar ya se ve completa (${start.opacity})`);
      await section.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.waitForFunction(() => [...document.querySelectorAll("main section")].filter((el) => {
        const box = el.getBoundingClientRect();
        return box.top >= 0 && box.bottom <= innerHeight;
      }).every((el) => getComputedStyle(el).opacity === "1"));
      const slow = await page.evaluate(() => [...document.querySelectorAll("a, button, summary")]
        .filter((el) => !el.closest("nextjs-portal"))
        .filter((el) => getComputedStyle(el).transitionDuration.split(",").some((d) => parseFloat(d) > 0.25)).length);
      if (slow) throw new Error(`${route}: hay ${slow} controles con transiciones lentas`);
    }
  });

  for (const viewport of VIEWPORTS) {
    await check(browser, `Portada en ${viewport.width}px: el título, el buscador y los filtros entran de a uno y el fondo se mueve solo en compu`, async (page) => {
      await goHome(page);
      const read = () => page.evaluate(() => {
        const name = (el) => getComputedStyle(el).animationName;
        return {
          title: name(document.querySelector("h1")),
          search: name(document.querySelector('input[type="search"]').parentElement),
          chips: name(document.querySelector('[data-testid="zone-chips"]')),
          glow: name(document.querySelector(".ui-glow")),
          delays: ["h1", 'input[type="search"]', '[data-testid="zone-chips"]'].map((sel) => {
            const el = document.querySelector(sel);
            return parseFloat(getComputedStyle(sel.startsWith("input") ? el.parentElement : el).animationDelay);
          }),
        };
      });
      const moving = await read();
      if (moving.title !== "ui-enter" || moving.search !== "ui-enter" || moving.chips !== "ui-enter") throw new Error(`Sin entrada escalonada: ${JSON.stringify(moving)}`);
      if (!(moving.delays[0] < moving.delays[1] && moving.delays[1] < moving.delays[2])) throw new Error(`Los retrasos no van en orden: ${moving.delays}`);
      const wantGlow = viewport.width >= 768 ? "ui-glow-drift" : "none";
      if (moving.glow !== wantGlow) throw new Error(`Fondo: animación ${moving.glow}, se esperaba ${wantGlow}`);
      // Terminada la entrada, todo queda a plena opacidad
      await settle(page);
      const opacity = await page.evaluate(() => ["h1", 'input[type="search"]', '[data-testid="zone-chips"]'].map((s) => getComputedStyle(document.querySelector(s)).opacity));
      if (opacity.some((o) => o !== "1")) throw new Error(`Opacidad después de entrar: ${opacity}`);
      await assertFits(page);
    }, { viewport });

    await check(browser, `Portada en ${viewport.width}px con "reducir movimiento": todo queda quieto`, async (page) => {
      await goHome(page);
      const names = await page.evaluate(() => [document.querySelector("h1"), document.querySelector('[data-testid="zone-chips"]'), document.querySelector(".ui-glow")].map((el) => getComputedStyle(el).animationName));
      if (names.some((n) => n !== "none")) throw new Error(`Animaciones con reducir movimiento: ${names}`);
    }, { viewport, reducedMotion: "reduce" });
  }

  for (const viewport of VIEWPORTS) {
    await check(browser, `Aparición en ${viewport.width}px: al bajar hasta el final todo queda con opacidad 1, y sin la técnica se ve igual`, async (page) => {
      for (const route of REVEAL_ROUTES) {
        await go(page, route);
        await page.waitForLoadState("networkidle");
        const start = await revealed(page);
        if (!start.length) throw new Error(`${route}: no hay secciones con aparición para revisar`);
        // Sin bajar nada (como una captura de página completa) todo se lee: ninguna sección por debajo de 0,8
        const faint = start.filter((item) => item.opacity < 0.8);
        if (faint.length) throw new Error(`${route}: sin bajar quedan muy tenues ${dim(faint).join(", ")}`);
        await scrollToEnd(page);
        const end = await revealed(page);
        if (dim(end).length) throw new Error(`${route}: al final quedan a medias ${dim(end).join(", ")}`);
        // Al imprimir no hay scroll: se ve todo sin bajar
        await go(page, route);
        await page.waitForLoadState("networkidle");
        await revealed(page);
        await page.emulateMedia({ media: "print" });
        const printed = await revealed(page);
        if (!printed.length || dim(printed).length) throw new Error(`${route}: al imprimir quedan a medias ${dim(printed).join(", ")}`);
        await page.emulateMedia({ media: "screen" });
        // Como en un navegador que no soporta la técnica: se quitan las reglas que dependen de ella
        await go(page, route);
        await page.waitForLoadState("networkidle");
        await revealed(page);
        const removed = await page.evaluate(() => {
          let count = 0;
          const clean = (parent) => {
            for (let i = parent.cssRules.length - 1; i >= 0; i--) {
              const rule = parent.cssRules[i];
              if (rule instanceof CSSSupportsRule && rule.conditionText.includes("animation-timeline")) {
                parent.deleteRule(i);
                count++;
              } else if (rule.cssRules?.length) clean(rule);
            }
          };
          [...document.styleSheets].forEach(clean);
          return count;
        });
        if (!removed) throw new Error(`${route}: la aparición no está protegida con @supports`);
        const unsupported = await revealed(page);
        if (dim(unsupported).length || unsupported.some((item) => item.animated)) throw new Error(`${route}: sin soporte quedan a medias ${dim(unsupported).join(", ")}`);
      }
    }, { viewport });

    await check(browser, `Aparición en ${viewport.width}px sin JavaScript: el contenido está y al bajar se ve entero`, async (page) => {
      for (const route of REVEAL_ROUTES) {
        await go(page, route);
        if ((await page.locator("main h2").count()) < 1) throw new Error(`${route}: sin JavaScript no hay contenido`);
        await revealed(page);
        await scrollToEnd(page);
        const end = await revealed(page);
        if (!end.length || dim(end).length) throw new Error(`${route}: sin JavaScript quedan a medias ${dim(end).join(", ")}`);
      }
    }, { viewport, javaScriptEnabled: false });

    await check(browser, `Contraste en ${viewport.width}px: portada y /negocios con textos de 4,5:1 o más`, async (page) => {
      const found = [];
      for (const route of ["/", "/negocios"]) {
        await go(page, route);
        await page.waitForLoadState("networkidle");
        await scrollToEnd(page);
        await page.evaluate(() => document.querySelectorAll("details").forEach((el) => { el.open = true; }));
        await settle(page); // las respuestas aparecen con un fundido corto
        found.push(...(await contrastProblems(page)).map((problem) => `${route}: ${problem}`));
      }
      if (found.length) throw new Error(found.join(" | "));
    }, { viewport });

    await check(browser, `Contraste en ${viewport.width}px: sitios, reserva y ajustes del panel (textos secundarios de 4,5:1 o más)`, async (page) => {
      const found = [];
      for (const route of ["/site/glowesthetic", "/site/manos-de-seda", "/site/glowesthetic/services",
        `/site/glowesthetic/booking?serviceId=101&staffId=1&date=${isoDay(3)}`,
        "/dashboard/glowesthetic/settings", "/dashboard/glowesthetic/settings/services",
        "/dashboard/glowesthetic/settings/staff", "/dashboard/glowesthetic/settings/account"]) {
        await go(page, route);
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => document.querySelectorAll("details").forEach((el) => { el.open = true; }));
        await scrollToEnd(page); // después de abrir las respuestas, para que todo haya terminado de aparecer
        found.push(...(await contrastProblems(page)).filter((p) => !/solo se pudieron medir/.test(p)).map((problem) => `${route}: ${problem}`));
      }
      if (found.length) throw new Error(found.join(" | "));
    }, { viewport });
  }

  for (const reducedMotion of ["no-preference", "reduce"]) {
    await check(browser, `Carga (${reducedMotion}): panel y "Editar turno" muestran un esqueleto, no una pantalla en blanco`, async (page) => {
      for (const [route, label, done] of [
        ["/dashboard/glowesthetic", "Cargando panel...", () => page.getByText("Datos reales de Supabase")],
        ["/dashboard/glowesthetic/edit-appointment/1", "Cargando turno...", () => page.getByRole("button", { name: "Guardar cambios" })],
      ]) {
        const release = await holdRequests(page, "**/rest/v1/appointments*");
        await go(page, route);
        await page.getByText(label).waitFor({ state: "attached" });
        await expectSkeleton(page, "loading-skeleton", label);
        const animation = await page.locator(".ui-skeleton").first().evaluate((el) => getComputedStyle(el).animationName);
        if (animation !== (reducedMotion === "reduce" ? "none" : "ui-shimmer")) throw new Error(`El esqueleto tiene animación "${animation}"`);
        // (assertFits espera la red quieta, y acá está frenada a propósito)
        if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)) throw new Error("El esqueleto genera scroll horizontal");
        release();
        await done().waitFor();
        if ((await page.getByTestId("loading-skeleton").count()) > 0) throw new Error("El esqueleto no se va");
        await page.unroute("**/rest/v1/appointments*");
      }
    }, { reducedMotion });
  }

  await check(browser, "Carga: los botones muestran que están trabajando y no se pueden tocar dos veces", async (page) => {
    const expectBusy = async (name) => {
      const button = page.getByRole("button", { name });
      await button.waitFor();
      if (!(await button.isDisabled())) throw new Error(`"${name}" se puede volver a tocar`);
      if ((await button.locator(".ui-spinner").count()) !== 1) throw new Error(`"${name}" no muestra la rueda de carga`);
    };
    let release = await holdRequests(page, "**/rest/v1/appointments*", ["POST"]);
    await reservar(page, { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(9), time: "09:00", name: "Clienta Carga QA", phone: "11 1212 0000" });
    await expectBusy("Guardando...");
    release();
    await page.getByText("Reserva confirmada").waitFor();
    await page.unroute("**/rest/v1/appointments*");

    await go(page, "/dashboard/glowesthetic/new-appointment");
    await page.locator('input[placeholder^="Ej:"]').fill("Alta Carga QA");
    await page.locator('select option[value="103"]').waitFor({ state: "attached" });
    await page.locator("select").nth(0).selectOption("103");
    await page.locator("select").nth(1).selectOption("1");
    await page.locator("button", { hasText: /^\d\d:\d\d$/ }).first().click();
    release = await holdRequests(page, "**/rest/v1/appointments*", ["POST"]);
    await page.getByRole("button", { name: "Crear turno" }).click();
    await expectBusy("Creando...");
    release();
    await page.waitForURL("**/dashboard/glowesthetic");
  });

  section("Panel: descarga y carga de cada pantalla");
  const CSV_ROWS = [
    { customer: 'Ñandú, María "Mari"', customer_phone: "+54 9 11 5555 0000", date: isoDay(40), time: "09:00", status: "pending" },
    { customer: '=HYPERLINK("http://malo.test";"Tocá acá")', customer_phone: "11 5555 0000", date: isoDay(41), time: "09:00", status: "cancelled" },
  ];

  await check(browser, "Panel: descargar turnos en CSV, con encabezados, comillas, comas y acentos correctos", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    const rows = await (await fetch(`http://localhost:${MOCK_PORT}/rest/v1/appointments?business_id=eq.1`)).json();
    await assertFits(page);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Descargar CSV" }).click(),
    ]);
    if (download.suggestedFilename() !== `turnos-glowesthetic-${isoDay(0)}.csv`) throw new Error(`Nombre de archivo: ${download.suggestedFilename()}`);
    const text = fs.readFileSync(await download.path(), "utf8");
    if (!text.startsWith("\uFEFF")) throw new Error("Falta la marca UTF-8: Excel mostraría mal los acentos");
    const lines = text.slice(1).trimEnd().split("\r\n");
    if (lines[0] !== '"Fecha";"Hora";"Clienta";"Teléfono";"Servicio";"Profesional";"Estado"') throw new Error(`Encabezados: ${lines[0]}`);
    if (lines.length !== rows.length + 1) throw new Error(`Se esperaban ${rows.length} turnos y hay ${lines.length - 1}`);
    for (const expected of [
      `"${isoDay(40)}";"09:00";"Ñandú, María ""Mari""";"+54 9 11 5555 0000";"Uñas semipermanentes";"Sofía";"Pendiente"`,
      `"${isoDay(41)}";"09:00";"'=HYPERLINK(""http://malo.test"";""Tocá acá"")";"11 5555 0000";"Uñas semipermanentes";"Sofía";"Cancelado"`,
    ]) {
      if (!lines.includes(expected)) throw new Error(`Falta la fila ${expected}. Hay: ${lines.slice(-2).join(" / ")}`);
    }
    const dates = lines.slice(1).map((line) => line.split('"')[1] + line.split('"')[3]);
    if (dates.join() !== [...dates].sort().join()) throw new Error("Las filas no están ordenadas por fecha y hora");
  }, { data: CSV_ROWS });

  await check(browser, "Panel: filtrar por fechas (Desde / Hasta y atajos) cambia el total, la facturación y el CSV exportado", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    await page.getByRole("button", { name: /^Fechas/ }).click();
    const filter = page.getByTestId("range-filter");
    const summary = page.getByTestId("range-summary");
    if (!/Todos los turnos/.test(await summary.innerText())) throw new Error("Sin rango debería decir 'Todos los turnos'");
    const exportRange = async () => {
      const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Descargar CSV" }).click()]);
      const text = fs.readFileSync(await download.path(), "utf8");
      return { name: download.suggestedFilename(), lines: text.slice(1).trimEnd().split("\r\n").slice(1) };
    };
    // Un solo día: el pendiente de isoDay(40) (servicio de $12.000, que sí cuenta)
    await filter.locator('input[name="range-from"]').fill(isoDay(40));
    await filter.locator('input[name="range-to"]').fill(isoDay(40));
    await until(() => summary.innerText(), (t) => /1 turno/.test(t), "Resumen de un día");
    if (!(await summary.innerText()).includes(formatPrice(12000))) throw new Error(`Facturación: ${await summary.innerText()}`);
    let csv = await exportRange();
    if (csv.name !== `turnos-glowesthetic-${isoDay(0)}_${isoDay(40)}_a_${isoDay(40)}.csv`) throw new Error(`Nombre: ${csv.name}`);
    if (csv.lines.length !== 1 || !csv.lines[0].includes(isoDay(40))) throw new Error(`CSV de un día: ${csv.lines.join(" / ")}`);
    // Dos días: el cancelado entra al CSV pero no a la facturación
    await filter.locator('input[name="range-to"]').fill(isoDay(41));
    await until(() => summary.innerText(), (t) => /2 turnos/.test(t), "Resumen de dos días");
    if (!(await summary.innerText()).includes(formatPrice(12000))) throw new Error(`El cancelado no debería sumar: ${await summary.innerText()}`);
    csv = await exportRange();
    if (csv.lines.length !== 2) throw new Error(`CSV de dos días: ${csv.lines.length} filas`);
    // Atajos: lo que dice el resumen coincide con los turnos de la base en ese rango
    const rows = await (await fetch(`http://localhost:${MOCK_PORT}/rest/v1/appointments?business_id=eq.1`)).json();
    for (const [label, preset] of [["Esta semana", "week"], ["Este mes", "month"], ["Mes pasado", "lastMonth"]]) {
      await filter.getByRole("button", { name: label }).click();
      const range = presetRange(preset, isoDay(0));
      if ((await filter.locator('input[name="range-from"]').inputValue()) !== range.from || (await filter.locator('input[name="range-to"]').inputValue()) !== range.to) throw new Error(`${label}: fechas mal`);
      const expected = rows.filter((row) => inDateRange(row.date, range.from, range.to)).length;
      await until(() => summary.innerText(), (t) => t.includes(expected === 1 ? "1 turno" : `${expected} turnos`), `Resumen de '${label}' (${expected})`);
      if (expected > 0) {
        csv = await exportRange();
        if (csv.lines.length !== expected) throw new Error(`${label}: el CSV trae ${csv.lines.length} y debería traer ${expected}`);
      }
    }
    // Desde posterior a Hasta: avisa y no inventa un resumen
    await filter.locator('input[name="range-from"]').fill(isoDay(41));
    await filter.locator('input[name="range-to"]').fill(isoDay(40));
    await page.getByTestId("range-error").waitFor();
    // "Todos los turnos" vuelve al CSV completo con el nombre de siempre
    await filter.getByRole("button", { name: "Todos los turnos" }).click();
    csv = await exportRange();
    if (csv.name !== `turnos-glowesthetic-${isoDay(0)}.csv` || csv.lines.length !== rows.length) throw new Error(`CSV completo: ${csv.name}, ${csv.lines.length}`);
  }, { data: CSV_ROWS });

  await check(browser, "Panel: 'Imprimir agenda' abre la impresión y la vista de impresión muestra solo la tabla del día, en blanco y negro, una hoja por profesional", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    await page.evaluate(() => { window.__prints = 0; window.print = () => { window.__prints += 1; }; });
    await page.getByRole("button", { name: "Imprimir agenda" }).click();
    if ((await page.evaluate(() => window.__prints)) !== 1) throw new Error("No abrió la impresión");
    // En pantalla la agenda no se ve
    if (await page.getByTestId("print-agenda").isVisible()) throw new Error("La agenda para imprimir se ve en pantalla");
    await page.emulateMedia({ media: "print" });
    const agenda = page.getByTestId("print-agenda");
    await agenda.waitFor({ state: "visible" });
    if (await page.locator("main").isVisible()) throw new Error("En la impresión se ve el panel");
    const sheets = page.getByTestId("print-sheet");
    const titles = await sheets.locator("h2").allInnerTexts();
    if (titles.length !== 2 || !titles[0].includes("Sofía") || !titles[1].includes("Camila")) throw new Error(`Hojas: ${titles.join(" | ")}`);
    const headers = (await sheets.first().locator("th").allInnerTexts()).join();
    if (headers !== "Hora,Cliente,Servicio,Teléfono,Estado") throw new Error(`Columnas: ${headers}`);
    const text = await agenda.innerText();
    for (const shown of ["Imprime Uno", "Imprime Dos", "11 5000 0001"]) if (!text.includes(shown)) throw new Error(`Falta ${shown}`);
    if (text.includes("Imprime Cancelada")) throw new Error("Imprime un turno cancelado");
    // Cada profesional en su hoja: la segunda sección empieza en página nueva
    if ((await sheets.first().evaluate((el) => getComputedStyle(el).breakAfter)) !== "page") throw new Error("Falta el salto de hoja entre profesionales");
    const colors = await agenda.locator("td, th, h1").evaluateAll((els) => [...new Set(els.map((el) => getComputedStyle(el).color + "/" + getComputedStyle(el).backgroundColor))]);
    if (colors.some((c) => !/^rgb\(0, 0, 0\)\/(rgba\(0, 0, 0, 0\)|rgb\(255, 255, 255\))$/.test(c))) throw new Error(`No es blanco y negro: ${colors.join(" ; ")}`);
    await page.emulateMedia({ media: "screen" });
  }, { viewport: { width: 1280, height: 800 }, data: [
    { customer: "Imprime Uno", customer_phone: "11 5000 0001", service_id: 1, staff_id: 1, date: isoDay(0), time: "09:00", status: "confirmed" },
    { customer: "Imprime Dos", customer_phone: "11 5000 0002", service_id: 2, staff_id: 2, date: isoDay(0), time: "11:00", status: "pending" },
    { customer: "Imprime Cancelada", customer_phone: "11 5000 0003", service_id: 1, staff_id: 1, date: isoDay(0), time: "15:00", status: "cancelled" },
  ] });

  await check(browser, "Panel en 390px: 'Más' imprime la agenda de hoy y la de la semana, sin el menú", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText("Datos reales de Supabase").waitFor();
    await page.evaluate(() => { window.__prints = 0; window.print = () => { window.__prints += 1; }; });
    await openTab(page, "Más");
    await page.getByRole("button", { name: "Imprimir agenda de hoy" }).click();
    const agenda = page.getByTestId("print-agenda");
    const today = await agenda.textContent();
    if (!today.includes("Imprime Hoy") || today.includes("Día")) throw new Error(`Agenda de hoy: ${today}`);
    await page.getByRole("button", { name: "Imprimir agenda de la semana" }).click();
    if ((await page.evaluate(() => window.__prints)) !== 2) throw new Error("No abrió la impresión las dos veces");
    await page.emulateMedia({ media: "print" });
    await agenda.waitFor({ state: "visible" });
    if (await page.locator("main").isVisible()) throw new Error("En la impresión se ve el panel y su menú");
    const headers = (await agenda.locator("th").allInnerTexts()).join();
    if (!headers.startsWith("Día,Hora,Cliente")) throw new Error(`Columnas de la semana: ${headers}`);
    if (!(await agenda.innerText()).includes("Imprime Hoy")) throw new Error("La semana no incluye el turno de hoy");
    await page.emulateMedia({ media: "screen" });
    await assertFits(page);
  }, { viewport: { width: 390, height: 844 }, data: [
    { customer: "Imprime Hoy", customer_phone: "11 5000 0001", service_id: 1, staff_id: 1, date: isoDay(0), time: "09:00", status: "confirmed" },
  ] });

  await check(browser, "Panel en modo ejemplo en 390px: el aviso es de una línea y 'Detalles' despliega el motivo", async (page) => {
    await page.route("**/rest/v1/appointments*", (route) => route.abort());
    await go(page, "/dashboard/glowesthetic");
    const strip = page.getByTestId("demo-strip");
    await strip.getByText(/Modo ejemplo · datos de muestra/).waitFor();
    const closed = await strip.boundingBox();
    if (closed.height > 64) throw new Error(`El aviso mide ${Math.round(closed.height)}px de alto: tiene que ser una línea`);
    if ((await strip.getByText(/Motivo/).count()) !== 0) throw new Error("El motivo se ve sin desplegar");
    const toggle = strip.getByRole("button", { name: "Detalles" });
    if ((await toggle.getAttribute("aria-expanded")) !== "false") throw new Error("aria-expanded debería ser false");
    await toggle.click();
    await strip.getByText(/Motivo/).waitFor();
    await strip.getByText(/los cambios no se guardan/).waitFor();
    await strip.getByRole("button", { name: "Reintentar" }).waitFor();
    await assertFits(page);
    await strip.getByRole("button", { name: "Ocultar" }).click();
    if ((await strip.getByText(/Motivo/).count()) !== 0) throw new Error("No se cerró el detalle");
  }, { viewport: VIEWPORTS[0] });

  await check(browser, "Panel en 390px, 'Más': 'Mi negocio en números' con los cinco datos, el gráfico por semana y las cuentas bien hechas", async (page) => {
    // Las cuentas (funciones puras), con fechas fijas

    const t = (date, status, serviceId, staffId, customer, customerPhone) => ({ date, status, serviceId, staffId, customer, customerPhone });
    const turnos = [
      t("2026-12-09", "confirmed", 1, 1, "Ana Paz", "11 5555-0001"),
      t("2026-12-02", "confirmed", 1, 1, "ana paz", "+54 9 11 5555 0001"),
      t("2026-12-03", "pending", 2, 2, "Bea Sol"),
      t("2026-12-04", "cancelled", 2, 2, "Cris Luz"),
      t("2026-11-20", "confirmed", 1, 1, "Dani Rey"),
      t("2026-11-03", "confirmed", 2, 2, "Eva Mar"),
    ];
    const n = negocioEnNumeros(turnos, [{ id: 1, name: "Uñas" }, { id: 2, name: "Gel" }], [{ id: 1, name: "Sofía" }, { id: 2, name: "Camila" }], "2026-12-09");
    const expected = { mes: 3, mesAnterior: 2, cancelados: 1, repiten: 1 };
    for (const [key, value] of Object.entries(expected)) if (n[key] !== value) throw new Error(`${key}: ${n[key]} y se esperaba ${value}`);
    if (n.servicioTop?.name !== "Uñas" || n.servicioTop.total !== 2) throw new Error(`Servicio más pedido: ${JSON.stringify(n.servicioTop)}`);
    if (n.personaTop?.name !== "Sofía") throw new Error(`Profesional con más turnos: ${JSON.stringify(n.personaTop)}`);
    if (n.semanas.length !== 4 || n.semanas[3].desde !== "2026-12-07" || n.semanas[3].total !== 1 || n.semanas[2].desde !== "2026-11-30" || n.semanas[2].total !== 2) throw new Error(`Semanas: ${JSON.stringify(n.semanas)}`);
    if (negocioEnNumeros([], [], [], "2026-01-15").vacio !== true) throw new Error("Sin turnos tiene que ser vacío");
    // Enero mira diciembre del año anterior
    if (negocioEnNumeros([t("2025-12-30", "confirmed", 1, 1, "Z")], [], [], "2026-01-15").mesAnterior !== 1) throw new Error("Enero no compara con diciembre");
    await go(page, "/dashboard/glowesthetic");
    await openTab(page, "Más");
    const box = page.getByTestId("business-numbers");
    await box.waitFor();
    for (const id of ["number-month", "number-top-service", "number-top-staff", "number-repeat", "number-cancelled"]) await box.getByTestId(id).waitFor();
    if ((await box.getByTestId("number-cancelled").innerText()).replace(/\s+/g, " ").trim() !== "Cancelados del mes 1") throw new Error(`Cancelados: ${await box.getByTestId("number-cancelled").innerText()}`);
    if ((await box.getByTestId("numbers-week-bar").count()) !== 4) throw new Error("El gráfico tiene que tener 4 semanas");
    await assertFits(page);
  }, { viewport: VIEWPORTS[0] });

  await check(browser, "Panel de un negocio sin turnos, 'Más': 'Mi negocio en números' muestra un mensaje amable", async (page) => {
    await go(page, "/dashboard/calma-masajes");
    await openTab(page, "Más");
    await page.getByTestId("numbers-empty").waitFor();
    if ((await page.getByTestId("number-month").count()) !== 0) throw new Error("Muestra números sin turnos");
    await assertFits(page);
  }, { viewport: VIEWPORTS[0], session: "calma-masajes" });

  // Asistente de armado (tarea 271). En la base simulada, Calma no tiene servicios ni personal: es un negocio nuevo.
  await check(browser, "Negocio nuevo: entra solo al asistente y en 5 pasos queda con servicios, horario, WhatsApp y su link", async (page) => {
    await go(page, "/dashboard/calma-masajes");
    await page.waitForURL(/\/dashboard\/calma-masajes\/armar$/);
    const wizard = page.getByTestId("armar");
    await wizard.waitFor();
    // Nombre y rubro ya están (no los vuelve a pedir): arranca en Servicios, con los sugeridos para masajes.
    if ((await wizard.getAttribute("data-paso")) !== "2") throw new Error(`Arrancó en el paso ${await wizard.getAttribute("data-paso")}`);
    await page.getByRole("progressbar", { name: "Avance del armado" }).waitFor();
    const rows = page.getByTestId("armar-servicio");
    await until(() => rows.count(), 3, "servicios sugeridos");
    if ((await page.locator("#armar-servicio-0").inputValue()) !== "Masaje relajante") throw new Error("No sugiere servicios de masajes");
    const problems = await accessibilityProblems(page);
    if (problems.length) throw new Error(`Accesibilidad: ${problems.join(" | ")}`);
    await assertFits(page);
    // Vuelve al paso 1: nombre y rubro precargados; se guardan en la base.
    await page.getByRole("button", { name: "Atrás" }).click();
    if ((await page.locator("#armar-nombre").inputValue()) !== "Calma Masajes") throw new Error("El nombre no viene precargado");
    await page.getByTestId("armar-siguiente").click();
    await until(() => wizard.getAttribute("data-paso"), "2", "paso 2");
    if ((await dbRows("businesses", "?id=eq.3"))[0]?.rubro !== "Masajes") throw new Error("No guardó el rubro");
    // Servicios: borra uno, cambia un precio y guarda.
    await page.getByRole("button", { name: "Borrar Reflexología" }).click();
    await page.getByLabel("Precio ($)").first().fill("25000");
    await page.getByTestId("armar-siguiente").click();
    await until(() => wizard.getAttribute("data-paso"), "3", "paso 3");
    const services = await dbRows("services", "?business_id=eq.3");
    if (services.length !== 2 || services[0].price !== 25000) throw new Error(`Servicios guardados: ${JSON.stringify(services)}`);
    // Horario: hace falta decir quién atiende.
    await page.getByTestId("armar-siguiente").click();
    await page.getByRole("alert").filter({ hasText: "quién atiende" }).waitFor();
    await page.getByLabel("¿Quién atiende?").fill("Ana");
    await page.getByTestId("armar-siguiente").click();
    await until(() => wizard.getAttribute("data-paso"), "4", "paso 4");
    const staff = await dbRows("staff", "?business_id=eq.3");
    if (staff.length !== 1 || staff[0].start_hour !== "09:00" || staff[0].end_hour !== "18:00") throw new Error(`Horario guardado: ${JSON.stringify(staff)}`);
    // WhatsApp mal escrito: avisa y no avanza.
    await page.getByLabel("WhatsApp del negocio").fill("123");
    await page.getByTestId("armar-siguiente").click();
    await page.getByRole("alert").filter({ hasText: "código de área" }).waitFor();
    await page.getByLabel("WhatsApp del negocio").fill("11 5555-1234");
    await page.getByTestId("armar-siguiente").click();
    await until(() => wizard.getAttribute("data-paso"), "5", "paso 5");
    if ((await dbRows("businesses", "?id=eq.3"))[0]?.whatsapp !== "11 5555-1234") throw new Error("No guardó el WhatsApp");
    // Paso 5: su link, listo para compartir.
    await page.getByText("¡Listo! Este es tu link").waitFor();
    if (!(await page.getByTestId("qr-link").innerText()).endsWith("/site/calma-masajes")) throw new Error("El link no es el del negocio");
    await assertFits(page);
    await page.getByTestId("armar-terminar").click();
    await page.waitForURL(/\/dashboard\/calma-masajes$/);
    await page.getByRole("tab", { name: "Hoy", exact: true }).waitFor();
    if ((await page.getByTestId("armar-retomar").count()) !== 0) throw new Error("Sigue ofreciendo retomar el asistente terminado");
    if (page.url().includes("/armar")) throw new Error("Volvió a mandar al asistente");
  }, { viewport: VIEWPORTS[0], session: "calma-masajes", armado: true });

  await check(browser, "Asistente de armado: se puede salir a mitad y retomar donde quedó", async (page) => {
    await go(page, "/dashboard/calma-masajes/armar");
    const wizard = page.getByTestId("armar");
    await until(() => wizard.getAttribute("data-paso"), "2", "paso 2");
    await until(() => page.getByTestId("armar-servicio").count(), 3, "servicios sugeridos");
    await page.getByRole("button", { name: "Borrar Reflexología" }).click();
    await page.getByTestId("settings-back").click();
    await page.waitForURL(/\/dashboard\/calma-masajes$/);
    const resume = page.getByTestId("armar-retomar");
    await resume.waitFor();
    if (!(await resume.innerText()).includes("paso 2 de 5")) throw new Error(`Aviso: ${await resume.innerText()}`);
    await resume.click();
    await until(() => wizard.getAttribute("data-paso"), "2", "paso 2 al retomar");
    await until(() => page.getByTestId("armar-servicio").count(), 2, "lo que había armado");
    if ((await dbRows("services", "?business_id=eq.3")).length !== 0) throw new Error("Guardó servicios sin tocar Guardar");
  }, { viewport: VIEWPORTS[1], session: "calma-masajes", armado: true });

  await check(browser, "Asistente de armado: un negocio que ya tiene todo no vuelve a pedirlo", async (page) => {
    await go(page, "/dashboard/glowesthetic/armar");
    const wizard = page.getByTestId("armar");
    await wizard.waitFor();
    // Glow tiene servicios y horarios; sin WhatsApp real en la base, arranca en Foto y WhatsApp.
    const step = await wizard.getAttribute("data-paso");
    if (step !== "4" && step !== "5") throw new Error(`Pide de nuevo lo que ya tiene (paso ${step})`);
    await page.getByRole("button", { name: "Atrás" }).click();
    await page.getByRole("button", { name: "Atrás" }).click();
    await page.getByTestId("armar-ya-cargado").waitFor();
    if ((await page.getByTestId("armar-servicio").count()) !== 0) throw new Error("Ofrece servicios sugeridos a un negocio que ya tiene");
  }, { viewport: VIEWPORTS[0], armado: true });

  await check(browser, "Configuración: ninguna tarjeta 'próximamente' y cada enlace lleva a su lugar del panel", async (page) => {
    const open = async () => {
      await go(page, "/dashboard/glowesthetic/settings");
      await page.getByRole("heading", { level: 1 }).waitFor();
    };
    await open();
    if (await page.getByText(/próximamente/i).count()) throw new Error("Sigue diciendo 'próximamente'");
    const goes = [
      [page.getByTestId("settings-whatsapp").getByRole("link", { name: "Editar mensajes" }), "message-templates", "Más"],
      [page.getByTestId("settings-whatsapp").getByRole("link", { name: "Número de WhatsApp" }), "edit-page-card", "Mi página"],
      [page.getByRole("link", { name: /Mi link y QR/ }), "share-card", "Mi página"],
      [page.getByTestId("settings-datos").getByRole("link", { name: "Editar datos" }), "edit-page-card", "Mi página"],
    ];
    for (const [index, [, card, tab]] of goes.entries()) {
      if (index > 0) await open();
      await goes[index][0].click();
      await page.waitForURL(/\/dashboard\/glowesthetic$/);
      await page.getByTestId(card).waitFor();
      if ((await page.getByRole("tab", { name: tab, exact: true }).getAttribute("aria-selected")) !== "true") throw new Error(`No abrió la pestaña ${tab}`);
      await until(async () => {
        const box = await page.getByTestId(card).boundingBox();
        return Boolean(box && box.y < page.viewportSize().height && box.y + box.height > 0);
      }, true, `La tarjeta ${card} no quedó a la vista`);
    }
    await open();
    await page.getByTestId("settings-datos").getByRole("link", { name: "Nombre y rubro" }).click();
    await page.waitForURL(/\/dashboard\/glowesthetic\/armar$/);
  }, { viewport: VIEWPORTS[0] });

  await check(browser, "Asistente en Modo ejemplo: se recorren los 5 pasos de muestra sin guardar nada", async (page) => {
    await page.route("**/rest/v1/businesses*", (route) => route.abort());
    const writes = [];
    page.on("request", (request) => {
      if (request.url().includes("/rest/v1/") && request.method() !== "GET" && request.method() !== "HEAD") writes.push(`${request.method()} ${request.url()}`);
    });
    await go(page, "/dashboard/calma-masajes/armar");
    await page.getByTestId("armar-sin-datos").getByText(/Modo ejemplo/).waitFor();
    await page.getByTestId("armar-recorrer").click();
    await page.getByTestId("armar-ejemplo").waitFor();
    const wizard = page.getByTestId("armar");
    if ((await wizard.getAttribute("data-paso")) !== "1") throw new Error("No arranca en el paso 1");
    await page.getByTestId("armar-siguiente").click();
    await until(() => wizard.getAttribute("data-paso"), "2", "paso 2");
    await until(() => page.getByTestId("armar-servicio").count(), 3, "servicios sugeridos");
    await page.getByTestId("armar-siguiente").click();
    await until(() => wizard.getAttribute("data-paso"), "3", "paso 3");
    await page.getByLabel("¿Quién atiende?").fill("Ana");
    await page.getByTestId("armar-siguiente").click();
    await until(() => wizard.getAttribute("data-paso"), "4", "paso 4");
    await page.getByTestId("armar-siguiente").click();
    await until(() => wizard.getAttribute("data-paso"), "5", "paso 5");
    await page.getByText("¡Listo! Este es tu link").waitFor();
    await assertFits(page);
    if (writes.length) throw new Error(`Guardó en Modo ejemplo: ${writes.join(" | ")}`);
  }, { viewport: VIEWPORTS[0], session: "calma-masajes", armado: true, expectedErrors: /Failed to|fetch|leer el negocio/i });

  await check(browser, "Panel en modo ejemplo: el CSV avisa en el nombre que son datos de ejemplo", async (page) => {
    await page.route("**/rest/v1/appointments*", (route) => route.abort());
    await go(page, "/dashboard/glowesthetic");
    await page.getByText(/Modo ejemplo · datos de muestra/).waitFor();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Descargar CSV" }).click(),
    ]);
    if (!download.suggestedFilename().startsWith("turnos-de-ejemplo-glowesthetic-")) throw new Error(`Nombre de archivo: ${download.suggestedFilename()}`);
  });

  const panelPages = [
    ["/dashboard/glowesthetic/settings", "Configuración"],
    ["/dashboard/glowesthetic/settings/services", "Kapping gel"],
    ["/dashboard/glowesthetic/settings/staff", "Sofía"],
    ["/dashboard/glowesthetic/new-appointment", null],
    ["/dashboard/glowesthetic/edit-appointment/1", null],
  ];
  for (const [route, expectedText] of panelPages) {
    await check(browser, `Panel ${route} carga con datos`, async (page) => {
      await go(page, route);
      if (expectedText) await page.getByText(expectedText).first().waitFor();
      else await page.locator("input, select").first().waitFor();
    });
  }

  // ── Fallas: red caída, respuestas lentas y errores raros ──
  // En cada una: aviso claro, no se pierde lo escrito, no queda nada guardado a medias y se puede reintentar.
  section("Fallas de red y respuestas raras");
  const BOOKING = { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(5), time: "09:00", name: "Cliente Falla", phone: "11 2345 6789" };
  const byCustomer = (name) => `?customer=eq.${encodeURIComponent(name)}`;
  const bookingFaults = [
    ["sin conexión", { abort: true }],
    ["con error 500 del servidor", { status: 500, body: JSON.stringify({ code: "XX000", message: "boom" }) }],
    ["con sesión vencida (401)", { status: 401, body: JSON.stringify({ code: "PGRST303", message: "JWT expired" }) }],
    ["con un error sin cuerpo (502)", { status: 502, body: "" }],
  ];
  for (const [label, fault] of bookingFaults) {
    await check(browser, `Reserva ${label}: avisa, conserva lo escrito, no guarda nada y se puede reintentar`, async (page) => {
      const state = await injectFault(page, "appointments", ["POST"], fault);
      await reservar(page, BOOKING);
      const error = page.getByTestId("booking-error");
      await error.waitFor();
      if (!/No pudimos guardar tu reserva/.test(await error.innerText())) throw new Error(`Aviso inesperado: ${await error.innerText()}`);
      if ((await page.getByText("Reserva confirmada").count()) > 0) throw new Error("Confirmó una reserva que no se guardó");
      if ((await page.locator('input[name="customer"]').inputValue()) !== BOOKING.name || (await page.locator('input[name="phone"]').inputValue()) !== BOOKING.phone) {
        throw new Error("Se perdió lo escrito");
      }
      const confirm = page.getByRole("button", { name: "Confirmar reserva" });
      await until(() => confirm.isEnabled(), true, "El botón no volvió a estar disponible para reintentar");
      if ((await dbRows("appointments", byCustomer(BOOKING.name))).length !== 0) throw new Error("Quedó un turno guardado aunque falló");
      state.fault = null;
      await confirm.click();
      await page.getByText("Reserva confirmada").waitFor({ timeout: 15000 });
      if ((await dbRows("appointments", byCustomer(BOOKING.name))).length !== 1) throw new Error("El reintento no guardó exactamente un turno");
    });
  }
  await check(browser, "Reserva con respuesta lenta (5 s): muestra 'Guardando...', no deja tocar dos veces y confirma un solo turno", async (page) => {
    await injectFault(page, "appointments", ["POST"], { delay: 5000 });
    await reservar(page, BOOKING);
    const saving = page.getByRole("button", { name: "Guardando..." });
    await saving.waitFor();
    if (!(await saving.isDisabled())) throw new Error("Se puede volver a tocar mientras guarda");
    await page.getByText("Reserva confirmada").waitFor({ timeout: 20000 });
    if ((await dbRows("appointments", byCustomer(BOOKING.name))).length !== 1) throw new Error("No quedó exactamente un turno");
  });
  await check(browser, "Reserva que tarda más de lo tolerable (la base no contesta): avisa, conserva lo escrito y se puede reintentar", async (page) => {
    const state = await injectFault(page, "appointments", ["POST"], { delay: 30000, abort: true });
    await reservar(page, BOOKING);
    const error = page.getByTestId("booking-error");
    await error.waitFor({ timeout: 20000 });
    if ((await page.getByText("Reserva confirmada").count()) > 0) throw new Error("Confirmó una reserva sin respuesta");
    if ((await page.locator('input[name="customer"]').inputValue()) !== BOOKING.name) throw new Error("Se perdió lo escrito");
    state.fault = null;
    const confirm = page.getByRole("button", { name: "Confirmar reserva" });
    await until(() => confirm.isEnabled(), true, "El botón no volvió a estar disponible");
    await confirm.click();
    await page.getByText("Reserva confirmada").waitFor({ timeout: 15000 });
  });
  const serverFaults = [
    ["con respuesta vacía", { match: "taken_slots", status: "200", body: "" }],
    ["con respuesta rara (no es una lista)", { match: "taken_slots", status: "200", body: "{\"hola\":1}" }],
    ["con error 500", { match: "taken_slots", status: "500", body: "{\"message\":\"boom\"}" }],
    ["con la conexión cortada", { match: "taken_slots", abort: "1" }],
    ["muy lenta (más de 3 s)", { match: "taken_slots", status: "200", body: "[]", delay: "5000" }],
  ];
  for (const [label, params] of serverFaults) {
    await check(browser, `Horarios de la reserva ${label}: se ofrecen igual y la pantalla no queda en blanco`, async (page) => {
      await setServerFault(params);
      try {
        await go(page, `/site/glowesthetic/booking?serviceId=101&staffId=1&date=${isoDay(5)}`);
        await page.getByRole("heading", { name: "Elegí un horario" }).waitFor();
        await page.locator('a[href*="time="]').first().waitFor({ timeout: 20000 });
      } finally {
        await setServerFault();
      }
    });
  }

  const camilaCard = (page) => page.getByTestId("appointment-card").filter({ hasText: "Camila Pérez" });
  const panelFaults = [
    ["sin conexión", { abort: true }, /No se pudo guardar.*(conexión|respondió)/],
    ["con error 500 del servidor", { status: 500, body: JSON.stringify({ code: "XX000", message: "boom" }) }, /No se pudo guardar/],
    ["con sesión vencida (401)", { status: 401, body: JSON.stringify({ code: "PGRST303", message: "JWT expired" }) }, /No se pudo guardar.*sesión/],
    ["con respuesta vacía (la base no cambió nada)", { status: 200, body: "[]" }, /No se pudo guardar/],
  ];
  for (const [label, fault, expected] of panelFaults) {
    await check(browser, `Panel ${label} al confirmar un turno: avisa, el turno no cambia y se puede reintentar`, async (page) => {
      await go(page, "/dashboard/glowesthetic");
      const card = camilaCard(page);
      await card.waitFor();
      const state = await injectFault(page, "appointments", ["PATCH"], fault);
      await card.getByRole("button", { name: "Confirmar" }).click();
      const error = card.getByTestId("save-error");
      await error.waitFor();
      if (!expected.test(await error.innerText())) throw new Error(`Aviso inesperado: ${await error.innerText()}`);
      if ((await card.getByRole("button", { name: "Confirmar" }).count()) !== 1) throw new Error("El turno cambió en pantalla aunque no se guardó");
      if ((await dbRows("appointments", "?id=eq.2"))[0].status !== "pending") throw new Error("El turno cambió en la base aunque falló");
      state.fault = null;
      await card.getByRole("button", { name: "Confirmar" }).click();
      await card.getByRole("button", { name: "Confirmar" }).waitFor({ state: "detached" });
      if ((await dbRows("appointments", "?id=eq.2"))[0].status !== "confirmed") throw new Error("El reintento no guardó el cambio");
    });
  }
  await check(browser, "Panel con respuesta lenta (5 s) al confirmar: muestra 'Guardando...' y al final guarda", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    const card = camilaCard(page);
    await card.waitFor();
    await injectFault(page, "appointments", ["PATCH"], { delay: 5000 });
    await card.getByRole("button", { name: "Confirmar" }).click();
    await card.getByText("Guardando...").waitFor();
    await card.getByRole("button", { name: "Confirmar" }).waitFor({ state: "detached", timeout: 20000 });
    if ((await dbRows("appointments", "?id=eq.2"))[0].status !== "confirmed") throw new Error("No se guardó");
  });
  await check(browser, "Panel: si la base responde vacío al cargar los turnos, no queda en blanco ni se rompe", async (page) => {
    await injectFault(page, "appointments", ["GET"], { status: 200, body: "" });
    await go(page, "/dashboard/glowesthetic");
    await page.getByRole("heading", { level: 1 }).first().waitFor();
  });
  await check(browser, "Panel con la sesión vencida al cargar (401): avisa en vez de mostrar turnos o quedar en blanco", async (page) => {
    await injectFault(page, "appointments", ["GET"], { status: 401, body: JSON.stringify({ code: "PGRST303", message: "JWT expired" }) });
    await go(page, "/dashboard/glowesthetic");
    await page.getByText(/Modo ejemplo · datos de muestra/).waitFor();
    if ((await page.getByText("Datos reales de Supabase").count()) > 0) throw new Error("Dice 'Datos reales' con la sesión vencida");
    if ((await page.getByText(/sesión/i).count()) === 0) throw new Error("No explica que venció la sesión");
  });
  await check(browser, "Panel con la sesión borrada: manda a Ingresar sin mostrar turnos", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByTestId("appointment-card").first().waitFor();
    await page.evaluate((key) => localStorage.removeItem(key), SESSION_KEY);
    await page.reload();
    await page.waitForURL("**/ingresar**");
    if ((await page.getByTestId("appointment-card").count()) > 0) throw new Error("Mostró turnos sin sesión");
  });
  await check(browser, "Nuevo turno con error 500: avisa, conserva lo escrito y al reintentar se guarda", async (page) => {
    await go(page, "/dashboard/glowesthetic/new-appointment");
    const name = page.locator('input[placeholder^="Ej:"]');
    await name.fill("Alta Falla QA");
    await page.locator("select").nth(0).selectOption("1");
    await page.locator("select").nth(1).selectOption("1");
    await page.getByText("Horarios disponibles").waitFor();
    await page.locator("button", { hasText: /^\d\d:\d\d$/ }).first().click();
    const state = await injectFault(page, "appointments", ["POST"], { status: 500, body: JSON.stringify({ code: "XX000", message: "boom" }) });
    await page.getByRole("button", { name: "Crear turno" }).click();
    await page.getByText(/No se pudo guardar el turno/).first().waitFor();
    if ((await name.inputValue()) !== "Alta Falla QA") throw new Error("Se perdió lo escrito");
    if ((await dbRows("appointments", byCustomer("Alta Falla QA"))).length !== 0) throw new Error("Quedó guardado aunque falló");
    state.fault = null;
    await page.getByRole("button", { name: "Crear turno" }).click();
    await page.waitForURL("**/dashboard/glowesthetic");
    if ((await dbRows("appointments", byCustomer("Alta Falla QA"))).length !== 1) throw new Error("El reintento no guardó un turno");
  });
  await check(browser, "Ingreso con la base caída: avisa y se puede volver a probar", async (page) => {
    const state = await injectFault(page, "token", ["POST"], { abort: true });
    await go(page, "/ingresar");
    await page.getByLabel("Email").fill(QA_USERS.glowesthetic.email);
    await page.getByLabel("Clave").fill(QA_PASSWORD);
    await page.getByRole("button", { name: "Ingresar al panel" }).click();
    await page.getByTestId("signin-error").waitFor();
    if (/dashboard/.test(page.url())) throw new Error("Entró sin conexión");
    state.fault = null;
    await page.getByRole("button", { name: "Ingresar al panel" }).click();
    await page.waitForURL("**/dashboard/**");
  }, { session: null, expectedErrors: /Failed to fetch/ });
}

async function scenarioB(browser) {
  section("Sin base de datos (vista previa mal configurada)");
  // Desde acá no hay base simulada que reiniciar (sin variables, colgada o con error).
  freshData = false;
  console.log("\nEscenario B: sin variables de Supabase (vista previa mal configurada)");
  await check(browser, "Panel sin base de datos: no queda en blanco y avisa", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByRole("heading", { name: "Panel del negocio" }).waitFor();
    await page.getByText(/Modo ejemplo · datos de muestra/).waitFor();
  });
  await check(browser, "Ingresar sin base de datos avisa que no está disponible", async (page) => {
    await go(page, "/ingresar");
    await page.locator('input[type="email"]').fill("alguien@qa.test");
    await page.locator('input[type="password"]').fill("x");
    await page.getByRole("button", { name: "Ingresar al panel" }).click();
    await page.getByTestId("signin-error").getByText(/no está disponible/).waitFor();
  }, { session: null });
  await check(browser, "Otro negocio sin base de datos: modo ejemplo con sus propios datos y estadísticas", async (page) => {
    await go(page, "/dashboard/manos-de-seda");
    await page.getByText(/Modo ejemplo · datos de muestra/).waitFor();
    await page.getByText("Valentina Ríos").first().waitFor();
    if ((await page.getByText("María López").count()) > 0) throw new Error("Se mezclaron datos de Glow en otro negocio");
    await openTab(page, "Turnos");
    await page.getByTestId("stats-panel").waitFor();
    if ((await page.getByTestId("stat-week").innerText()).trim() !== "4") throw new Error("Turnos de la semana: se esperaba 4");
    if ((await page.getByTestId("stat-cancelled").innerText()).trim() !== "1") throw new Error("Cancelados: se esperaba 1");
  });
  await check(browser, "Calma Masajes sin base de datos muestra datos distintos a Manos de Seda", async (page) => {
    await go(page, "/dashboard/calma-masajes");
    await page.getByText("Martín Duarte").first().waitFor();
    if ((await page.getByText("Valentina Ríos").count()) > 0) throw new Error("Se mezclaron datos entre negocios");
  });
  await check(browser, "Reservar sin base de datos avisa y no confirma en falso", async (page) => {
    await reservar(page, { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(5), time: "09:00", name: "Cliente QA", phone: "11 2345 6789" });
    await page.getByTestId("booking-error").waitFor();
    if ((await page.getByText("Reserva confirmada").count()) > 0) throw new Error("Confirmó una reserva que no se guardó");
  });
  await checkKeepalive("Keepalive sin base de datos: avisa sin romper", { ok: false, reason: /no está configurado/ });
  await checkEstado("Estado sin base de datos: avisa que no está configurado", { supabase: /Con problemas: No configurado/ });
  await check(browser, "Cambiar clave sin base de datos avisa que no está disponible", async (page) => {
    await go(page, "/dashboard/glowesthetic/settings/account");
    await page.getByTestId("password-unavailable").waitFor();
  });
  for (const viewport of VIEWPORTS) {
    await check(browser, `Portada en ${viewport.width}px: un negocio no destacado aparece abajo, en "Todos los negocios"`, async (page) => {
      await go(page, "/");
      const others = page.getByRole("region", { name: "Más negocios" });
      await others.waitFor();
      const card = others.locator('a[href="/site/brisa-spa"]');
      if ((await card.count()) !== 1 || (await others.locator('a[href^="/site/"]').count()) !== 5) throw new Error("'Todos los negocios' no muestra a Brisa Spa y a los 4 negocios nuevos");
      if ((await card.getByText("Destacado", { exact: true }).count()) !== 0) throw new Error("El no destacado tiene la etiqueta 'Destacado'");
      if ((await page.locator('[data-testid="carousel-track"] > li').count()) !== 4) throw new Error("Los destacados no son 4");
      if ((await page.locator('a[href^="/site/"]').count()) !== 9) throw new Error("No están los 9 negocios");
      const top = (locator) => locator.evaluate((el) => el.getBoundingClientRect().top);
      if ((await top(card)) <= (await top(page.getByTestId("carousel-track")))) throw new Error("La lista no está debajo de los destacados");
      await assertFits(page);
      // Al buscar, aparece junto a los demás
      await page.waitForLoadState("networkidle");
      await page.getByPlaceholder(/Buscar/).fill("Brisa");
      await page.getByTestId("carousel-track").waitFor({ state: "detached" });
      if ((await page.locator('a[href="/site/brisa-spa"]').count()) !== 1) throw new Error("No aparece al buscarlo");
    }, { viewport });
  }

  await check(browser, "Editar mi página sin base de datos: avisa que no se pudo guardar", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await openTab(page, "Mi página");
    const card = page.getByTestId("edit-page-card");
    await card.getByTestId("edit-page-save").waitFor();
    await until(() => card.getByTestId("edit-page-save").isEnabled(), true, "El formulario no terminó de cargar");
    await card.getByTestId("edit-page-load-warning").waitFor();
    await card.getByTestId("edit-page-save").click();
    await card.getByTestId("edit-page-error").getByText(/No se pudo guardar/).waitFor();
    if ((await card.getByTestId("edit-page-success").count()) > 0) throw new Error("Dice que se guardó sin base de datos");
  });
  await check(browser, "Sitio público sin base de datos sigue funcionando", async (page) => {
    await go(page, "/site/glowesthetic");
    await page.getByRole("heading", { level: 1 }).first().waitFor();
  });
}

async function scenarioC(browser) {
  section("Supabase que no responde");
  console.log("\nEscenario C: Supabase que no responde (proyecto pausado)");
  await check(browser, "Panel con Supabase colgado: sale de 'Cargando' y avisa", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByRole("heading", { name: "Panel del negocio" }).waitFor({ timeout: 20000 });
    await page.getByText(/Modo ejemplo · datos de muestra/).waitFor();
  });
  await check(browser, "Reservar con Supabase colgado avisa y no confirma en falso", async (page) => {
    await reservar(page, { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(5), time: "09:00", name: "Cliente QA", phone: "11 2345 6789" });
    await page.getByTestId("booking-error").waitFor({ timeout: 20000 });
    if ((await page.getByText("Reserva confirmada").count()) > 0) throw new Error("Confirmó una reserva que no se guardó");
  });
  await check(browser, "Reserva con Supabase colgado: muestra un esqueleto en los horarios y después los ofrece", async (page) => {
    const url = `${BASE}/site/glowesthetic/booking?serviceId=101&staffId=1&date=${isoDay(5)}`;
    await page.goto(url, { waitUntil: "commit", timeout: 60000 });
    await expectSkeleton(page, "slots-skeleton", "Buscando horarios libres...");
    // El resto de la pantalla ya se puede usar
    await page.getByRole("heading", { name: "Elegí un horario" }).waitFor();
    await page.locator('a[href*="time="]').first().waitFor({ timeout: 20000 });
    await page.getByTestId("slots-skeleton").waitFor({ state: "hidden" });
  });
  await check(browser, "Panel, editar turno con Supabase colgado: no queda cargando", async (page) => {
    await go(page, "/dashboard/glowesthetic/edit-appointment/1");
    await page.getByText("Cargando turno...").waitFor({ state: "detached", timeout: 20000 });
  });
  await check(browser, "Cambiar clave con Supabase colgado: avisa y no dice que cambió", async (page) => {
    await go(page, "/dashboard/glowesthetic/settings/account");
    await page.locator('input[name="current-password"]').fill(QA_PASSWORD);
    await page.locator('input[name="new-password"]').fill("clave-nueva-qa");
    await page.locator('input[name="repeat-password"]').fill("clave-nueva-qa");
    await page.getByRole("button", { name: "Cambiar clave" }).click();
    await page.getByTestId("password-error").getByText(/no respondió/).waitFor({ timeout: 20000 });
    if ((await page.getByTestId("password-success").count()) > 0) throw new Error("Dice que cambió la clave");
  });
  await check(browser, "Sitio con Supabase colgado: a los pocos segundos se muestra completo con los datos del archivo", async (page) => {
    const started = Date.now();
    await go(page, "/site/glowesthetic?tab=info");
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    if (Date.now() - started > 20000) throw new Error("El sitio tardó más de 20 s en aparecer");
    await page.getByText(businesses.find((b) => b.slug === "glowesthetic").description).first().waitFor();
    await checkBusinessWhatsApp(page, "glowesthetic", [], 2);
  });
  await checkKeepalive("Keepalive con Supabase colgado: avisa sin romper", { ok: false, reason: /tardó demasiado/ });
  await checkEstado("Estado con Supabase colgado: avisa que no respondió a tiempo", { supabase: /Con problemas: No respondió a tiempo/ });
}

async function scenarioD(browser) {
  section("Supabase con error de permisos");
  console.log("\nEscenario D: Supabase responde con error de permisos");
  await check(browser, "Panel con error de Supabase: avisa Modo ejemplo y el motivo", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByText(/Modo ejemplo · datos de muestra/).waitFor();
    await page.getByRole("button", { name: "Detalles" }).click();
    await page.getByRole("button", { name: "Reintentar" }).click();
    await page.getByText(/Modo ejemplo · datos de muestra/).waitFor();
    await page.getByRole("button", { name: "Detalles" }).click();
    await page.getByText(/permission denied/).waitFor();
    if ((await page.getByText("Datos reales de Supabase").count()) > 0) throw new Error("Dice 'Datos reales' aunque Supabase falló");
  });
  await check(browser, "Panel con la base fallando: confirmar/cancelar/eliminar/editar avisan y el turno no cambia", async (page) => {
    // Manos de Seda porque sus turnos de ejemplo son de hoy (los de Glow tienen fechas viejas)
    await go(page, "/dashboard/manos-de-seda");
    await page.getByText(/Modo ejemplo · datos de muestra/).waitFor();
    const cards = page.getByTestId("appointment-card");
    await cards.first().waitFor();
    const snapshot = () => cards.evaluateAll((els) => els.map((e) => e.querySelector("span").textContent + "|" + e.querySelector("p").textContent));
    const before = await snapshot();
    // Turnos en los que cada acción existe: los pendientes se confirman; los no cancelados se cancelan.
    const pending = () => cards.filter({ has: page.getByRole("button", { name: "Confirmar" }) }).first();
    const confirmed = () => cards.filter({ has: page.getByText("Confirmado", { exact: true }) }).first();
    for (const action of ["Confirmar", "Cancelar turno", "Eliminar"]) {
      await page.reload();
      await cards.first().waitFor();
      if (action === "Confirmar") await pending().getByRole("button", { name: action }).click();
      else await menuAction(confirmed(), action);
      if (action === "Eliminar") await page.getByRole("button", { name: "Sí, eliminar" }).click();
      await page.getByTestId("save-error").getByText(/No se pudo guardar/).waitFor();
      const after = await snapshot();
      if (after.join() !== before.join()) throw new Error(`${action} cambió los turnos: ${after.join(", ")}`);
    }
    await confirmed().getByRole("link", { name: "Editar" }).click();
    // En modo desarrollo la primera visita compila la pantalla y puede tardar: se espera cada paso.
    await page.waitForURL("**/edit-appointment/**", { timeout: 60000 });
    const save = page.getByRole("button", { name: "Guardar cambios" });
    await save.waitFor({ timeout: 60000 });
    await save.click();
    await page.getByTestId("save-error").getByText(/No se pudo guardar/).waitFor();
    if (!page.url().includes("/edit-appointment/")) throw new Error("Salió de la pantalla aunque no se guardó");
  }, { session: "manos-de-seda" });
  await check(browser, "Sitio con error de permisos en la base: se muestra completo con los datos del archivo", async (page) => {
    await go(page, "/site/glowesthetic?tab=info");
    await page.getByText(businesses.find((b) => b.slug === "glowesthetic").description).first().waitFor();
    await expectAccentColor(page.getByTestId("business-theme"), businesses.find((b) => b.slug === "glowesthetic").accent.main);
    await checkBusinessWhatsApp(page, "glowesthetic", [], 2);
  });
  await check(browser, "Editar mi página con error de permisos: avisa el problema y no dice que se guardó", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await openTab(page, "Mi página");
    const card = page.getByTestId("edit-page-card");
    await until(() => card.getByTestId("edit-page-save").isEnabled(), true, "El formulario no terminó de cargar");
    await card.getByTestId("edit-page-save").click();
    await card.getByTestId("edit-page-error").getByText(/No se pudo guardar/).waitFor();
    if ((await card.getByTestId("edit-page-success").count()) > 0) throw new Error("Dice que se guardó con error de permisos");
  });
  await checkKeepalive("Keepalive con error de permisos: avisa sin romper", { ok: false, reason: /permission denied/ });
}

// Negocios de ejemplo tal como se publican (todos ficticios), salvo uno puesto como real.
async function scenarioExample(browser) {
  const real = "centro-raiz";
  const none = async (page, what) => {
    if (await page.locator('a[href^="https://wa.me/549"]').count()) throw new Error(`${what}: hay un WhatsApp a un número inventado`);
  };

  await check(browser, "Ejemplo: los 9 negocios están marcados como de ejemplo en los datos", async (page) => {
    if (businesses.length < 9 || businesses.some((b) => b.example !== true)) throw new Error("Hay negocios sin example: true");
    await go(page, "/");
  }, { session: null });

  await check(browser, "Ejemplo: portada, tarjetas y Explorar lo avisan; el negocio real no", async (page) => {
    await go(page, "/?orden=nombre");
    await page.getByTestId("example-banner").getByText("Estos negocios son ficticios").waitFor();
    // Se lee todo de una vez: la lista se reordena al activarse la pantalla y mirar tarjeta por tarjeta las mezclaba
    await page.getByTestId("business-card").first().waitFor();
    const wrong = await page.getByTestId("business-card").evaluateAll((cards, href) => cards
      .filter((card) => card.querySelectorAll('[data-testid="example-tag"]').length !== (card.querySelector(`a[href="${href}"]`) ? 0 : 1))
      .map((card) => card.textContent), `/site/${real}`);
    if (wrong.length) throw new Error(`Etiqueta mal puesta: ${wrong.join(" / ")}`);
    await page.getByTestId("explore-open").click();
    const slides = page.getByTestId("explore-slide");
    await slides.first().waitFor();
    if ((await slides.getByTestId("example-tag").count()) !== businesses.length - 1) throw new Error("Explorar sin etiqueta Ejemplo");
    if ((await slides.locator('a[href^="https://wa.me/"]').count()) !== 1) throw new Error("Explorar: solo el real debe tener WhatsApp");
    await assertFits(page);
  }, { session: null });

  await check(browser, "Ejemplo: cada sitio lo dice, sin WhatsApp y con noindex", async (page) => {
    for (const { slug } of businesses.filter((b) => b.slug !== real)) {
      await go(page, `/site/${slug}`);
      await page.locator("h1").waitFor();
      if (!(await page.getByTestId("example-tag").count())) throw new Error(`${slug}: sin etiqueta`);
      await page.getByTestId("example-no-whatsapp").getByText(/no disponible en negocios de ejemplo/i).waitFor();
      await none(page, slug);
      if (!(await page.locator('meta[name="robots"][content*="noindex"]').count())) throw new Error(`${slug}: sin noindex`);
    }
    await assertFits(page);
    await go(page, `/site/${real}`);
    await page.locator("h1").waitFor();
    if (await page.getByTestId("example-tag").count()) throw new Error("El real aparece como ejemplo");
    if (!(await page.locator('a[href^="https://wa.me/549"]').count())) throw new Error("El real perdió el WhatsApp");
    if (await page.locator('meta[name="robots"][content*="noindex"]').count()) throw new Error("El real tiene noindex");
    const sitemap = await (await page.request.get(`${BASE}/sitemap.xml`)).text();
    const sites = [...sitemap.matchAll(/\/site\/([a-z-]+)</g)].map((m) => m[1]);
    if (sites.join() !== real) throw new Error(`sitemap: ${sites.join()}`);
  }, { session: null });

  await check(browser, "Ejemplo: la reserva avisa que es de prueba, antes y después, sin WhatsApp al negocio", async (page) => {
    await go(page, `/site/glowesthetic/booking/confirmation?serviceId=101&staffId=1&date=${isoDay(3)}&time=10:00`);
    await page.getByTestId("example-booking").getByText("Reserva de prueba").waitFor();
    await page.locator('input[name="customer"]').fill("Cliente QA");
    await page.locator('input[name="phone"]').fill("11 2345 6789");
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await page.getByText("Reserva confirmada").waitFor();
    await page.getByTestId("example-booking").waitFor();
    await page.getByTestId("example-no-whatsapp").waitFor();
    await none(page, "Confirmación");
    await assertFits(page);
    await go(page, "/mis-turnos");
    await page.getByTestId("my-booking").getByTestId("example-tag").waitFor();
    await none(page, "Mis turnos");
  }, { session: null });

  await check(browser, "Ejemplo: el panel muestra \"Negocio de ejemplo\"", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByTestId("example-panel").waitFor();
    await assertFits(page);
  });
}

// Plan gratis y plan pago (tareas 162 a 164). Se llama al final del escenario A.
// Datos de ejemplo encendidos (el resto de las pruebas corre con ellos apagados).
async function scenarioDemo(browser) {
  section("Datos de ejemplo");
  for (const viewport of VIEWPORTS) {
    await check(browser, `Datos de ejemplo en ${viewport.width}px: cada negocio de muestra enseña reseñas, historias y antes y después marcados`, async (page) => {
      for (const business of businesses) {
        await go(page, `/site/${business.slug}?tab=resenas`);
        await page.getByTestId("demo-data-notice").waitFor();
        const reviews = page.getByTestId("reviews");
        await reviews.getByTestId("review").first().waitFor();
        await reviews.getByText(/reseñas de ejemplo/).waitFor();
        const shown = await reviews.getByTestId("review").count();
        if ((await reviews.getByTestId("example-tag").count()) !== shown) throw new Error(`${business.slug}: hay reseñas sin la etiqueta`);
        if (await reviews.getByRole("button", { name: /Reportar/ }).count()) throw new Error("Una reseña de ejemplo no se reporta");
        if ((await page.getByTestId("before-after").count()) !== 2) throw new Error(`${business.slug}: faltan los antes y después`);
        if ((await page.content()).includes("aggregateRating")) throw new Error(`${business.slug}: el puntaje de ejemplo llegó a los datos para Google`);
        await assertFits(page);
      }
      await page.getByTestId("site-stories").getByRole("button", { name: /Ver historias/ }).click();
      await page.getByTestId("story-viewer").getByText(/^Ejemplo: /).waitFor();
      await page.keyboard.press("Escape");
    }, { viewport });
  }
}

async function scenarioDemoGallery(browser) {
  await check(browser, "Datos de ejemplo en 390px: la galería está marcada 'Ejemplo' y, si una foto no carga, queda un degradado con ícono (sin cuadros lisos)", async (page) => {
    await go(page, "/site/glowesthetic");
    await page.getByTestId("gallery-row").waitFor();
    await page.getByTestId("tab-trabajos").getByRole("heading", { name: /Fotos de trabajos/ }).getByTestId("example-tag").waitFor();
    // Sin imágenes: cada miniatura muestra su degradado con ícono, no un cuadro liso
    await page.route(/\/_next\/image|\/demo\//, (route) => route.abort());
    await page.reload({ waitUntil: "load" });
    await page.getByTestId("gallery-row").waitFor();
    const photos = page.getByTestId("gallery-photo");
    const total = await photos.count();
    if (!total) throw new Error("No hay miniaturas");
    for (let index = 0; index < total; index++) {
      const photo = photos.nth(index);
      await photo.scrollIntoViewIfNeeded();
      if (!(await photo.getByTestId("gallery-fallback").locator("svg").count())) throw new Error(`La miniatura ${index + 1} queda lisa sin su ícono`);
      const background = await photo.evaluate((el) => getComputedStyle(el).backgroundImage);
      if (!background.includes("gradient")) throw new Error(`La miniatura ${index + 1} no tiene degradado: ${background}`);
    }
    await assertFits(page);
  });
}

async function scenarioDemoAvatars(browser) {
  await check(browser, "Reseñas de ejemplo: hay recientes y viejas (con fecha), de la más nueva a la más vieja", async (page) => {
    await go(page, "/site/glowesthetic?tab=resenas");
    const reviews = page.getByTestId("reviews");
    await reviews.getByTestId("review-date").first().waitFor();
    while (await reviews.getByRole("button", { name: "Ver más" }).count()) await reviews.getByRole("button", { name: "Ver más" }).click();
    await page.waitForTimeout(300);
    const dates = await reviews.getByTestId("review-date").evaluateAll((els) => els.map((el) => [el.textContent.trim(), el.getAttribute("datetime")]));
    const texts = dates.map(([text]) => text);
    if (!texts.some((text) => text.startsWith("hace"))) throw new Error(`Sin reseñas recientes: ${texts.join(", ")}`);
    if (texts.filter((text) => /^\d{2}\/\d{2}\/\d{4}$/.test(text)).length < 2) throw new Error(`Faltan las de hace 40 días y de más de un año: ${texts.join(", ")}`);
    if (dates.some(([, day], i) => i && day > dates[i - 1][1])) throw new Error(`No van de la más nueva a la más vieja: ${texts.join(", ")}`);
  }, { session: null });

  await check(browser, "Reseñas de ejemplo en 390px: cada una con un avatar ilustrado distinto, estable y marcada como ejemplo", async (page) => {
    for (const business of businesses) {
      await go(page, `/site/${business.slug}?tab=resenas`);
      const circles = page.getByTestId("review-avatar");
      await circles.first().waitFor();
      const read = () => circles.evaluateAll((els) => els.map((el) => `${el.dataset.kind}|${el.querySelector("img")?.getAttribute("src")}|${el.querySelector("img")?.getAttribute("alt")}`));
      let first = await read();
      // Se ven de a 2: se pide el resto para ver todas
      while (await page.getByRole("button", { name: "Ver más" }).count()) await page.getByRole("button", { name: "Ver más" }).click();
      first = await read();
      if (first.some((item) => !item.startsWith("avatar|/avatares/") || !/\|Avatar estilo \S+/.test(item))) throw new Error(`${business.slug}: ${first.join(", ")}`);
      if (new Set(first).size !== first.length) throw new Error(`${business.slug}: hay avatares repetidos`);
      if ((await page.getByTestId("reviews").getByTestId("example-tag").count()) !== first.length) throw new Error(`${business.slug}: falta "Ejemplo" en alguna reseña`);
      await page.reload({ waitUntil: "load" });
      await circles.first().waitFor();
      while (await page.getByRole("button", { name: "Ver más" }).count()) await page.getByRole("button", { name: "Ver más" }).click();
      if ((await read()).join() !== first.join()) throw new Error(`${business.slug}: los avatares cambiaron al recargar`);
      await assertFits(page);
    }
  });
}

async function scenarioDemoCarousel(browser) {
  await check(browser, "Datos de ejemplo en 390px: 'Antes y después' en carrusel con fichas que se comparan solo con su línea", async (page) => {
    await go(page, "/site/glowesthetic");
    const slides = page.getByTestId("before-after-slide");
    await slides.first().waitFor();
    const total = await slides.count();
    if (total < 2) throw new Error("El carrusel de prueba tiene menos de 2 fichas");
    const track = page.getByTestId("before-after-carousel").locator("ul");
    const [trackBox, firstBox, secondBox] = await Promise.all([track.boundingBox(), slides.nth(0).boundingBox(), slides.nth(1).boundingBox()]);
    const share = firstBox.width / (trackBox.width - 40);
    if (share < 0.8 || share > 0.9) throw new Error(`La ficha mide ${Math.round(share * 100)}% del ancho (tendría que rondar 85%)`);
    if (secondBox.x >= 390) throw new Error("No se asoma un pedacito de la ficha siguiente");
    const frame = slides.first().getByTestId("before-after");
    const height = (await frame.locator("div").first().boundingBox()).height;
    if (height < 220 || height > 260) throw new Error(`La ficha mide ${height}px de alto`);
    if ((await page.getByTestId("before-after-carousel").getByRole("button", { name: /^Ver antes y después/ }).count()) !== total) throw new Error("Faltan los puntitos");
    // La línea: con flechas y arrastrando solo desde su zona
    const handle = slides.first().getByTestId("before-after-handle");
    await handle.focus();
    const start = Number(await handle.getAttribute("aria-valuenow"));
    await page.keyboard.press("ArrowRight");
    if (Number(await handle.getAttribute("aria-valuenow")) !== start + 5) throw new Error("La flecha no movió la línea");
    const box = await handle.boundingBox();
    if (box.width < 43.5) throw new Error(`La zona de la línea mide ${box.width}px`);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x - 60, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    if (Number(await handle.getAttribute("aria-valuenow")) >= start) throw new Error("Arrastrar la línea no movió la comparación");
    // Deslizar en otro lugar de la ficha mueve el carrusel, no la línea
    const before = Number(await handle.getAttribute("aria-valuenow"));
    await track.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
    await page.getByTestId("before-after-carousel").getByRole("button", { name: `Ver antes y después ${total} de ${total}` }).and(page.locator('[aria-current="true"]')).waitFor();
    if (Number(await handle.getAttribute("aria-valuenow")) !== before) throw new Error("Deslizar el carrusel movió la línea");
    await assertFits(page);
  });
}

async function scenarioDemoExplore(browser, on) {
  for (const viewport of VIEWPORTS) {
    const name = on ? "reseñas, historias y antes y después marcados como ejemplo" : "con el interruptor apagado no muestra los datos de ejemplo";
    await check(browser, `Datos de ejemplo en el Explorar (${viewport.width}px): ${name}`, async (page) => {
      await go(page, "/explorar/glowesthetic");
      const slide = page.getByTestId("explore-slide").and(page.getByLabel("Glow Esthetic", { exact: true }));
      await slide.waitFor();
      if (!on) {
        if (await page.getByRole("button", { name: /^Ver historias de/ }).count()) throw new Error("Quedaron historias de ejemplo");
        if (await page.getByTestId("explore-review").getByTestId("example-tag").count()) throw new Error("Quedaron reseñas de ejemplo");
        return;
      }
      await slide.getByTestId("explore-review").waitFor();
      if ((await slide.getByTestId("example-tag").count()) !== 1) throw new Error("Debe haber una sola etiqueta 'Ejemplo' por negocio");
      await assertFits(page);
      await slide.getByRole("button", { name: "Ver historias de Glow Esthetic" }).click();
      const viewer = page.getByTestId("story-viewer");
      await viewer.getByText(/^Ejemplo: /).waitFor();
      await viewer.getByRole("button", { name: "Cerrar" }).click();
      await viewer.waitFor({ state: "detached" });
      await slide.getByRole("button", { name: "Antes y después" }).click();
      const compare = page.getByTestId("before-after-viewer");
      await compare.getByText(/Ejemplo: primer trabajo/).waitFor();
      if ((await compare.getByTestId("before-after").count()) !== 2) throw new Error("Faltan los antes y después de ejemplo");
    }, { viewport });
  }
}

async function scenarioPlans(browser) {
  section("Planes");
  const month = (count) => Array.from({ length: count }, (_, i) => ({ customer: `Clienta ${i}`, date: isoDay(0), time: `${String(i % 24).padStart(2, "0")}:0${5 + Math.floor(i / 24)}` }));

  await check(browser, "Plan pago: sin barra de uso y con semana y estadísticas", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await page.getByRole("tab", { name: "Turnos" }).click();
    await page.getByTestId("week-view").waitFor();
    if (await page.getByTestId("plan-usage").count()) throw new Error("El plan pago muestra la barra de uso");
    if (await page.getByTestId("paid-feature").count()) throw new Error("El plan pago bloquea algo");
  });

  await check(browser, "Plan gratis: muestra el uso del mes y bloquea CSV, semana y estadísticas", async (page) => {
    await patchMock("businesses", 1, { plan: "gratis" });
    await go(page, "/dashboard/glowesthetic");
    await page.getByTestId("plan-usage").waitFor();
    if (!/\d+ de 50 turnos este mes/.test(await page.getByTestId("plan-usage").innerText())) throw new Error("Falta el uso del mes");
    if (await page.getByTestId("plan-warning").count()) throw new Error("Avisa antes del 80%");
    await page.getByRole("button", { name: "Descargar CSV" }).click();
    await page.getByTestId("paid-feature").waitFor();
    await page.getByRole("tab", { name: "Turnos" }).click();
    await page.getByRole("heading", { name: "Semana y estadísticas" }).waitFor();
    if (await page.getByTestId("week-view").count()) throw new Error("La semana no quedó bloqueada");
    await assertFits(page);
  });

  await check(browser, "Plan gratis: reserva con el tope alcanzado avisa y ofrece WhatsApp sin perder lo escrito", async (page) => {
    await injectFault(page, "appointments", ["POST"], { status: 400, body: JSON.stringify({ code: "P0001", message: "limite_mensual_alcanzado" }) });
    await reservar(page, { slug: "glowesthetic", serviceId: 101, staffId: 1, date: isoDay(2), time: "10:00", name: "Ana Prueba", phone: "11 2345 6789" });
    await page.getByTestId("booking-error").filter({ hasText: "ya completó sus reservas online" }).waitFor();
    const link = await page.getByTestId("limit-whatsapp").getAttribute("href");
    if (!link?.startsWith("https://wa.me/")) throw new Error(`Link de WhatsApp: ${link}`);
    if ((await page.locator('input[name="customer"]').inputValue()) !== "Ana Prueba") throw new Error("Se perdió el nombre");
    await assertFits(page);
  }, { session: null });

  await check(browser, "Plan: la marca Hecho con Velune Nodo aparece solo en el sitio del plan gratis", async (page) => {
    // El sitio se rearma cada 30 s: se prueban dos negocios distintos y se recarga hasta ver el cambio.
    await go(page, "/site/glowesthetic");
    if (await page.getByTestId("made-with").count()) throw new Error("Aparece sin plan gratis");
    await patchMock("businesses", 6, { plan: "gratis" });
    await until(async () => {
      await go(page, "/site/barberia-don-ciro");
      return page.getByTestId("made-with").count();
    }, 1, "No aparece en el plan gratis");
    const href = await page.getByRole("link", { name: "Hecho con Velune Nodo" }).getAttribute("href");
    if (href !== "/para-negocios") throw new Error(`La marca lleva a ${href}`);
    await assertFits(page);
  }, { session: null });

  for (const [count, text] of [[40, "pocas reservas"], [50, "Llegaste al tope"]]) {
    await check(browser, `Plan gratis: aviso con ${count} turnos en el mes`, async (page) => {
      await patchMock("businesses", 1, { plan: "gratis" });
      await go(page, "/dashboard/glowesthetic");
      await page.getByTestId("plan-warning").filter({ hasText: text }).waitFor();
    }, { data: month(count) });
  }
}

async function scenarioDarkMode(browser) {
  const routes = ["/site/glowesthetic", "/site/glowesthetic/services", "/site/glowesthetic/booking?serviceId=101&staffId=1",
    `/site/glowesthetic/booking/confirmation?serviceId=101&staffId=1&date=${isoDay(3)}&time=10:00`, "/ingresar"];
  const shot = async (page, name) => page.screenshot({ path: path.join(os.tmpdir(), `qa-tema-${name}.png`), fullPage: true });

  await check(browser, "Modo oscuro: sigue al sistema, el botón cambia y la elección se recuerda", async (page) => {
    await go(page, "/site/glowesthetic");
    const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
    const toggle = page.getByTestId("theme-toggle");
    await until(theme, "dark", "Con el sistema en oscuro");
    // Solo íconos arriba: sin el texto "Modo oscuro: no", con nombre accesible, 44 px y alineado con el menú
    for (const route of ["", "/services", `/booking?serviceId=${businesses[0].categories[0].services[0].id}`]) {
      await go(page, `/site/glowesthetic${route}`);
      await toggle.waitFor();
      if (await page.getByText(/Modo oscuro:/).count()) throw new Error(`${route}: quedó el texto 'Modo oscuro: ...'`);
      if ((await toggle.innerText()).trim()) throw new Error(`${route}: el botón muestra texto`);
      await page.getByRole("button", { name: "Modo oscuro" }).waitFor();
      const [a, b] = await Promise.all([toggle.boundingBox(), page.getByRole("button", { name: "Abrir menú" }).boundingBox()]);
      if (a.width < 43.5 || a.height < 43.5 || Math.abs(a.y - b.y) > 2 || Math.abs(a.height - b.height) > 1) throw new Error(`${route}: el botón no está alineado con el menú (${JSON.stringify([a, b])})`);
      if ((await toggle.locator("svg").getAttribute("aria-hidden")) !== "true") throw new Error("El ícono no es decorativo");
    }
    await go(page, "/site/glowesthetic");
    await until(theme, "dark", "Con el sistema en oscuro (de nuevo)");
    await toggle.click();
    await until(theme, "light", "Después de tocar el botón");
    await page.reload({ waitUntil: "load" });
    await until(theme, "light", "Al recargar");
    await until(() => toggle.getAttribute("aria-pressed"), "false", "El botón al recargar");
  }, { session: null, colorScheme: "dark" });

  await check(browser, "Modo oscuro: los cinco acentos y la reserva se leen bien (y capturas en los dos modos)", async (page) => {
    const found = [];
    const perAccent = [...new Map(businesses.map((b) => [b.accent.main, `/site/${b.slug}`])).values()];
    for (const scheme of ["dark", "light"]) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const [index, route] of [...routes, ...perAccent].entries()) {
        await go(page, route);
        await page.getByTestId("theme-toggle").waitFor();
        await settle(page);
        if (scheme === "dark") found.push(...(await contrastProblems(page)).filter((p) => !p.startsWith("solo se")).map((p) => `${route}: ${p}`));
        if (index < routes.length) await shot(page, `${scheme}-${index}`);
      }
    }
    if (found.length) throw new Error(found.slice(0, 6).join(" | "));
  }, { session: null });
}

async function scenarioStories(browser) {
  const story = (id, businessId, caption, hours = 24) => ({
    id, business_id: businessId, caption,
    media_url: `http://localhost:${MOCK_PORT}/storage/v1/object/public/media/${businessId}/stories/${id}.jpg`,
    expires_at: new Date(Date.now() + hours * 3_600_000).toISOString(),
  });
  const addStories = async (rows) => {
    for (const row of rows) await fetch(`http://localhost:${MOCK_PORT}/rest/v1/stories`, { method: "POST", body: JSON.stringify(row) });
  };

  await check(browser, "Explorar: una reseña real a la vez sobre la foto, rotando, sin tapar los botones", async (page) => {
    const review = (id, business_id, display_name, rating, comment, status = "published") => ({
      id, business_id, display_name, rating, comment, status, reply: null, service_name: null, created_at: new Date(Date.now() - id * 60000).toISOString(),
    });
    for (const row of [
      review(1, 1, "Camila P.", 5, "Me atendieron bárbaro"),
      review(2, 1, "Lucía G.", 4, "muy bien ".repeat(30)),
      review(3, 1, "Oculta O.", 5, "No debería verse", "hidden"),
      review(4, 2, "Sofía R.", 5, "Única reseña"),
    ]) await fetch(`http://localhost:${MOCK_PORT}/rest/v1/reviews`, { method: "POST", body: JSON.stringify(row) });
    await go(page, "/explorar/glowesthetic");
    const slide = (name) => page.locator(`[data-testid=explore-slide][aria-label="${name}"]`);
    const card = slide("Glow Esthetic").getByTestId("explore-review");
    await until(async () => (await card.textContent()).includes("Me atendieron bárbaro"), true, "No muestra la mejor reseña primero");
    if (!(await card.textContent()).includes("Camila") || (await card.textContent()).includes("Camila P")) throw new Error("Debe mostrar solo el primer nombre");
    // El texto entra deslizando (300 ms): se mide hasta que queda en su lugar.
    await until(async () => {
      const box = await card.boundingBox();
      const bar = await page.getByTestId("explore-toolbar").boundingBox();
      return box.y + box.height <= bar.y && box.y >= 60;
    }, true, "La reseña tapa los botones");
    // La que se va y la que llega se cruzan: nunca queda el lugar vacío
    await slide("Glow Esthetic").getByTestId("explore-review-leaving").waitFor({ state: "attached", timeout: 9000 });
    if ((await card.count()) !== 1) throw new Error("Quedó el lugar vacío durante el cambio");
    // Tarea 289: el cruce dura ~1,4 s y en un instante intermedio se ven las dos (la que se va, translúcida).
    await page.waitForTimeout(500);
    const swap = await slide("Glow Esthetic").evaluate((el) => {
      const out = el.querySelector("[data-testid=explore-review-leaving]");
      const inn = el.querySelector("[data-testid=explore-review]");
      if (!out || !inn) return null;
      const a = getComputedStyle(out), b = getComputedStyle(inn);
      return { out: Number(a.opacity), in: Number(b.opacity), duration: a.animationDuration };
    });
    if (!swap) throw new Error("En la mitad del cruce no están las dos reseñas");
    if (swap.duration !== "1.4s") throw new Error(`El cruce dura ${swap.duration}, se esperaba 1.4s`);
    if (!(swap.out > 0.2 && swap.out < 1) || !(swap.in > 0.05)) throw new Error(`En la mitad del cruce no se ven las dos: ${JSON.stringify(swap)}`);
    await until(async () => (await card.textContent()).includes("Lucía"), true, "No rotó a la siguiente");
    await until(() => page.getByTestId("explore-review-leaving").count(), 0, "La anterior no se fue");
    const text = await card.locator("blockquote").textContent();
    if (text.length > 120 || !text.endsWith("…")) throw new Error(`El texto largo no se recortó (${text.length})`);
    if ((await page.getByText("No debería verse").count()) !== 0) throw new Error("Se ve una reseña oculta");
    if (!(await slide("Manos de Seda").getByTestId("explore-review").textContent()).includes("Única reseña")) throw new Error("Falta la reseña única");
    if ((await page.getByTestId("explore-review").count()) !== 2) throw new Error("Un negocio sin reseñas muestra algo");
    // Mantener apretado el cartel pausa el ciclo (el dedo pasa a la foto, que pausa).
    const box = await card.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await until(() => slide("Glow Esthetic").evaluate((el) => el.hasAttribute("data-paused")), true, "Mantener apretada la reseña no pausa el ciclo");
    await page.mouse.up();
    await assertFits(page);
  }, { session: null });

  await check(browser, "Antes y después: el dueño carga un par y se compara en el Explorar y en su página", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await openTab(page, "Mi página");
    const card = page.getByTestId("before-after-card");
    await card.getByTestId("pairs-count").waitFor();
    await card.getByRole("button", { name: "Publicar trabajo" }).click();
    await card.getByText("Faltan datos").waitFor();
    await card.getByTestId("before-file").setInputFiles("public/demo/hero.jpg");
    await card.getByTestId("after-file").setInputFiles("public/demo/facial1.jpg");
    await card.getByTestId("pair-title").fill("Lifting de prueba");
    await card.getByLabel("Tengo permiso").check();
    await card.getByRole("button", { name: "Publicar trabajo" }).click();
    await card.getByText("Trabajo publicado.").waitFor();
    await until(() => card.getByTestId("own-pair").count(), 1, "No aparece en la lista");
    await assertFits(page);

    await go(page, "/explorar/glowesthetic");
    const slide = page.locator('[data-testid=explore-slide][aria-label="Glow Esthetic"]');
    await slide.getByRole("button", { name: "Antes y después" }).click();
    const viewer = page.getByTestId("before-after-viewer");
    await viewer.getByAltText("Antes: Lifting de prueba").waitFor();
    await viewer.getByAltText("Después: Lifting de prueba").waitFor();
    const range = viewer.getByRole("slider", { name: /Comparar antes y después/ });
    await range.focus();
    await page.keyboard.press("ArrowRight");
    await until(() => range.inputValue(), "55", "El teclado no mueve la línea");
    const box = await viewer.getByTestId("before-photo").boundingBox();
    await page.mouse.move(box.x + box.width * 0.5, box.y + 80);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.2, box.y + 80);
    await page.mouse.up();
    await until(() => range.inputValue(), "20", "Arrastrar no mueve la línea");
    await assertFits(page);
    await page.keyboard.press("Escape");
    await viewer.waitFor({ state: "detached" });
    await page.getByTestId("explore").waitFor();

    await go(page, "/site/glowesthetic");
    await page.getByTestId("before-after").getByAltText("Después: Lifting de prueba").waitFor();
    await assertFits(page);

    await go(page, "/dashboard/glowesthetic");
    await openTab(page, "Mi página");
    await card.getByRole("button", { name: "Borrar" }).click();
    await card.getByRole("button", { name: "Sí, borrar" }).click();
    await card.getByText("Trabajo borrado.").waitFor();
  });

  await check(browser, "Historias: anillo en el Explorar, visor a pantalla completa, pausa y cierre", async (page) => {
    await addStories([story(1, 1, "Primera historia"), story(2, 1, "Segunda historia"), story(3, 2, "Ya vencida", -1)]);
    await go(page, "/explorar/glowesthetic");
    const open = page.getByRole("button", { name: "Ver historias de Glow Esthetic" });
    await until(() => open.getByTestId("story-ring").getAttribute("data-unseen"), "true", "El anillo no marca historias sin ver");
    if (await page.getByRole("button", { name: "Ver historias de Manos de Seda" }).count()) throw new Error("Se muestra una historia vencida");
    await open.click();
    const viewer = page.getByTestId("story-viewer");
    const caption = viewer.getByTestId("story-caption");
    await until(() => caption.textContent(), "Primera historia", "No abrió en la primera");
    if ((await viewer.getByTestId("story-bar").count()) !== 2) throw new Error("Faltan las barras de avance");
    await assertFits(page);
    await page.mouse.click(330, 420);
    await until(() => caption.textContent(), "Segunda historia", "El toque a la derecha no avanzó");
    await page.mouse.click(40, 420);
    await until(() => caption.textContent(), "Primera historia", "El toque a la izquierda no volvió");
    await page.mouse.move(200, 420);
    await page.mouse.down();
    await until(() => viewer.getAttribute("data-paused"), "true", "Mantener apretado no pausa");
    await page.mouse.move(200, 600);
    await page.mouse.up();
    await viewer.waitFor({ state: "detached" });
    await open.click();
    await page.keyboard.press("Escape");
    await viewer.waitFor({ state: "detached" });
    await page.getByTestId("explore").waitFor();
    // Sin tocar nada, avanza sola y al terminar se cierra.
    await open.click();
    await viewer.waitFor({ state: "detached", timeout: 20000 });
    await until(() => open.getByTestId("story-ring").getAttribute("data-unseen"), "false", "No recordó las vistas");
  }, { session: null });

  await check(browser, "Historias en Guardados: primero las no vistas", async (page) => {
    await addStories([story(11, 1, "De Glow"), story(12, 2, "De Manos")]);
    await page.addInitScript(() => {
      localStorage.setItem("tf-favoritos", JSON.stringify(["glowesthetic", "manos-de-seda"]));
      localStorage.setItem("tf-historias-vistas", JSON.stringify(["11"]));
    });
    await go(page, "/guardados");
    const rings = page.getByTestId("saved-stories").getByRole("button");
    await until(() => rings.count(), 2, "Faltan los anillos de los guardados");
    await until(() => rings.first().getAttribute("aria-label"), "Ver historias de Manos de Seda (sin ver)", "No van primero las no vistas");
    await assertFits(page);
    await rings.first().click();
    await page.getByTestId("story-viewer").getByText("De Manos").waitFor();
    await page.getByTestId("story-viewer").getByRole("button", { name: "Cerrar" }).click();
    await page.getByTestId("story-viewer").waitFor({ state: "detached" });
  }, { session: null });

  await check(browser, "Panel, Mis historias: subir, ver el tiempo que queda, tope y borrar", async (page) => {
    await go(page, "/dashboard/glowesthetic");
    await openTab(page, "Mi página");
    const card = page.getByTestId("stories-card");
    await until(() => card.getByTestId("stories-count").textContent(), "0 de 3 activas", "El contador no arranca en cero");
    const publish = async (text) => {
      await card.getByTestId("story-file").setInputFiles("public/demo/hero.jpg");
      await card.getByTestId("story-preview").waitFor();
      await card.getByTestId("story-text").fill(text);
      await card.getByRole("button", { name: "Publicar historia" }).click();
    };
    for (const [index, text] of ["Una", "Dos", "Tres"].entries()) {
      await publish(text);
      await until(() => card.getByTestId("own-story").count(), index + 1, "No se publicó la historia");
    }
    await card.getByText(/quedan 2[34] h/).first().waitFor();
    await publish("Cuatro");
    await card.getByText("Llegaste al máximo de tu plan").waitFor();
    await assertFits(page);
    await card.getByTestId("own-story").first().getByRole("button", { name: "Borrar" }).click();
    await card.getByRole("button", { name: "Sí, borrar" }).click();
    await until(() => card.getByTestId("own-story").count(), 2, "No se borró la historia");
    const rows = await dbRows("stories");
    if (rows.length !== 2 || !/\/media\/1\/stories\/.+\.jpg$/.test(rows[0].media_url)) throw new Error(`La base quedó mal: ${JSON.stringify(rows)}`);
  });
}

async function scenarioPwa(browser) {
  await check(browser, "App instalable: íconos y atajos del manifest responden", async (page) => {
    const manifest = await (await fetch(`${BASE}/manifest.webmanifest`)).json();
    if (manifest.icons.length < 3 || !manifest.shortcuts?.length) throw new Error("Faltan íconos o atajos en el manifest");
    for (const url of [...manifest.icons.map((i) => i.src), ...manifest.shortcuts.map((s) => s.url), "/sw.js", "/offline.html"]) {
      const res = await fetch(BASE + url);
      if (!res.ok) throw new Error(`${url} respondió ${res.status}`);
    }
    await go(page, "/");
  }, { session: null });

  await check(browser, "Sin conexión: aparece el aviso y no se guarda ninguna página ni turno", async (page) => {
    await go(page, "/negocios");
    // En desarrollo la app no lo registra sola: se registra acá para probar el archivo.
    await page.evaluate(async () => {
      await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
    });
    await page.reload({ waitUntil: "load" });
    await go(page, "/site/glowesthetic/booking?serviceId=101&staffId=1");
    await page.waitForLoadState("networkidle");
    const cached = await page.evaluate(async () => {
      const urls = [];
      for (const key of await caches.keys()) urls.push(...(await (await caches.open(key)).keys()).map((r) => new URL(r.url)));
      return urls.filter((u) => u.origin !== location.origin || !/^\/(_next\/static\/|icons\/|offline\.html$)/.test(u.pathname)).map(String);
    });
    if (cached.length) throw new Error(`Se guardó algo que no es estático: ${cached.join(", ")}`);
    await page.context().setOffline(true);
    await go(page, "/mis-turnos");
    await page.getByRole("heading", { name: "Sin conexión" }).waitFor();
    await assertFits(page);
    await page.context().setOffline(false);
    await page.getByRole("button", { name: "Reintentar" }).click();
    await page.getByRole("heading", { name: "Sin conexión" }).waitFor({ state: "detached" });
  }, { session: null, expectedErrors: /Failed to|fetch|WebSocket/i });
}

async function scenarioDemoPanel(browser) {
  section("Panel de ejemplo con movimiento");
  console.log("\nEscenario G: modo ejemplo del panel con datos ficticios");
  for (const viewport of VIEWPORTS) {
    await check(browser, `Panel en modo ejemplo en ${viewport.width}px: turnos, mes, reseñas para responder y avance`, async (page) => {
      await go(page, "/dashboard/manos-de-seda");
      await page.getByText(/Modo ejemplo · datos de muestra/).waitFor();
      await until(async () => (await page.getByTestId("appointment-card").count()) >= 5, true, "Hoy no tiene al menos 5 turnos");
      await page.getByTestId("page-checklist").getByText(/de 8 listos/).waitFor();
      await assertFits(page);
      // "Hoy" corto: con turnos, la tarjeta de pasos justo después de la lista (antes de los recordatorios),
      // alertas sin repetir, recordatorios plegados y menos de 3 pantallas
      const order = await page.evaluate(() => {
        const top = (id) => document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect().top ?? -1;
        return { checklist: top("page-checklist"), reminders: top("reminders") };
      });
      if (order.checklist < 0 || order.checklist > order.reminders) throw new Error("'Completá tu página' quedó al final, después de los recordatorios");
      const alerts = await page.getByTestId("schedule-alert").allInnerTexts();
      if (new Set(alerts).size !== alerts.length) throw new Error(`Alertas repetidas: ${alerts.join(" / ")}`);
      if ((await page.getByTestId("reminders").evaluate((el) => el.tagName === "DETAILS" && el.open))) throw new Error("Los recordatorios no arrancan plegados");
      if (viewport.width === 390) {
        const height = await page.evaluate(() => document.querySelector('[role="tabpanel"]').getBoundingClientRect().height);
        if (height > 3 * 844) throw new Error(`"Hoy" mide ${(height / 844).toFixed(1)} pantallas`);
        console.log(`    "Hoy" en modo ejemplo: ${(height / 844).toFixed(1)} pantallas`);
      }
      await openTab(page, "Turnos");
      await page.getByTestId("example-month").waitFor();
      if ((await page.getByTestId("example-month-day").count()) !== 30) throw new Error("El mes no tiene 30 barras");
      if (Number(await page.getByTestId("stat-week").innerText()) < 10) throw new Error("La semana tiene muy pocos turnos");
      await assertFits(page);
      await openTab(page, "Mi página");
      const reviews = page.getByTestId("owner-reviews");
      await reviews.getByRole("button", { name: /Sin responder/ }).click();
      const first = reviews.getByTestId("owner-review").first();
      await first.getByRole("button", { name: "Responder" }).click();
      await first.getByLabel(/Tu respuesta/).fill("Gracias por venir");
      await reviews.getByRole("button", { name: "Publicar respuesta" }).click();
      await reviews.getByRole("button", { name: /Todas/ }).click();
      await reviews.getByText("Gracias por venir").first().waitFor();
      await assertFits(page);
    }, { viewport });
  }
}

async function main() {
  const executablePath = findChromium();
  const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
  const { server } = await startMockSupabase(MOCK_PORT);
  let stop = await startApp({
    NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${MOCK_PORT}`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "qa",
  });
  try {
    await scenarioA(browser);
    await scenarioPlans(browser);
    await scenarioDarkMode(browser);
    await scenarioStories(browser);
    await scenarioPwa(browser);
    await scenarioDemoExplore(browser, false);
  } finally { await stop(); }

  // En este escenario, además, un negocio deja de ser destacado (para probar "Todos los negocios").
  stop = await startApp({ NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "", QA_NOT_FEATURED: "brisa-spa" });
  try { await scenarioB(browser); } finally { await stop(); }

  await resetMock();
  stop = await startApp({
    NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${MOCK_PORT}`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "qa",
    NEXT_PUBLIC_QA_REAL_BUSINESSES: "centro-raiz",
  });
  try { await scenarioExample(browser); } finally { await stop(); }

  const hung = await startMockSupabase(MOCK_PORT + 1, { hang: true });
  stop = await startApp({
    NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${MOCK_PORT + 1}`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "qa",
  });
  try { await scenarioC(browser); } finally { await stop(); }

  const failing = await startMockSupabase(MOCK_PORT + 2, { fail: true });
  stop = await startApp({
    NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${MOCK_PORT + 2}`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "qa",
  });
  try { await scenarioD(browser); } finally { await stop(); }

  await resetMock();
  stop = await startApp({
    NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${MOCK_PORT}`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "qa",
    NEXT_PUBLIC_DATOS_EJEMPLO: "",
    NEXT_PUBLIC_QA_REAL_BUSINESSES: "",
  });
  try {
    await scenarioDemo(browser);
    await scenarioDemoCarousel(browser);
    await scenarioDemoGallery(browser);
    await scenarioDemoAvatars(browser);
    await scenarioDemoExplore(browser, true);
  } finally { await stop(); }

  stop = await startApp({ NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "", NEXT_PUBLIC_DATOS_EJEMPLO: "", NEXT_PUBLIC_QA_REAL_BUSINESSES: "" });
  try { await scenarioDemoPanel(browser); } finally { await stop(); }

  await browser.close();
  failing.server.close();
  server.close();
  hung.server.close();

  const failed = results.filter((r) => !r.ok);
  console.log(`\nResultado: ${results.length - failed.length} de ${results.length} pruebas pasaron.`);
  if (retried.length) {
    console.log(`\nAviso: ${retried.length} prueba(s) se repitieron por una falla de tiempo:`);
    retried.forEach((line) => console.log(` - ${line}`));
  }
  if (failed.length) {
    console.log("\nQué falló:");
    failed.forEach((f) => console.log(` - ${f.name}\n   ${f.detail}\n   (en ${f.url})`));
    process.exit(1);
  }
}

main().catch((e) => { console.error("La prueba no pudo correr:", e); process.exit(2); });
