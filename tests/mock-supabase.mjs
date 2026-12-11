// Base de datos de mentira que imita lo mínimo de la API de Supabase (PostgREST).
// Sirve para probar el panel con datos realistas sin tocar la base real.
import http from "node:http";

// Usuarios de prueba (uno por negocio) para el login real simulado.
export const QA_PASSWORD = "clave-qa";
export const QA_CODE = "12345678";
export const QA_REVIEW_TOKENS = {
  ok: "11111111-1111-4111-8111-111111111111",
  expired: "22222222-2222-4222-8222-222222222222",
  notAllowed: "33333333-3333-4333-8333-333333333333",
};
export const QA_USERS = {
  glowesthetic: { id: "user-glow", email: "glow@qa.test" },
  "manos-de-seda": { id: "user-manos", email: "manos@qa.test" },
  "calma-masajes": { id: "user-calma", email: "calma@qa.test" },
  "piel-suave": { id: "user-piel", email: "piel@qa.test" },
  "brisa-spa": { id: "user-brisa", email: "brisa@qa.test" },
  "barberia-don-ciro": { id: "user-barberia", email: "barberia@qa.test" },
  "tijera-viva": { id: "user-tijera", email: "tijera@qa.test" },
  "estudio-lima": { id: "user-lima", email: "lima@qa.test" },
  "centro-raiz": { id: "user-raiz", email: "raiz@qa.test" },
  // Usuario válido pero sin negocio asignado
  sinnegocio: { id: "user-nadie", email: "nadie@qa.test" },
};

// Sesión como la guarda supabase-js en el navegador (para entrar ya logueado en las pruebas).
export function qaSession(slug) {
  const user = QA_USERS[slug];
  return {
    access_token: `qa.token.${slug}`,
    refresh_token: "qa-refresh",
    token_type: "bearer",
    expires_in: 315360000, // 10 años: la sesión nunca vence durante la prueba
    expires_at: Math.floor(Date.now() / 1000) + 315360000,
    user: { id: user.id, aud: "authenticated", role: "authenticated", email: user.email, app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" },
  };
}

function isoDay(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  // hora local (no UTC), igual que la app
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function startMockSupabase(port, { hang = false, fail = false } = {}) {
  const makeDb = () => ({
    // Reseñas (las pruebas cargan las que necesitan)
    reviews: [],
    review_reports: [],
    // Historial que anota la base en cada cambio de un turno (tarea 291). Solo lo escribe la "base".
    appointment_status_log: [],
    // Historias (las pruebas las cargan o las suben desde el panel)
    stories: [],
    before_after: [],
    businesses: [
      { id: 1, slug: "glowesthetic", owner_id: QA_USERS.glowesthetic.id },
      { id: 2, slug: "manos-de-seda", owner_id: QA_USERS["manos-de-seda"].id },
      { id: 3, slug: "calma-masajes", owner_id: QA_USERS["calma-masajes"].id },
      { id: 4, slug: "piel-suave", owner_id: QA_USERS["piel-suave"].id },
      { id: 5, slug: "brisa-spa", owner_id: QA_USERS["brisa-spa"].id },
      { id: 6, slug: "barberia-don-ciro", owner_id: QA_USERS["barberia-don-ciro"].id },
      { id: 7, slug: "tijera-viva", owner_id: QA_USERS["tijera-viva"].id },
      { id: 8, slug: "estudio-lima", owner_id: QA_USERS["estudio-lima"].id },
      { id: 9, slug: "centro-raiz", owner_id: QA_USERS["centro-raiz"].id },
    ],
    appointments: [
      { id: 1, customer: "María López", date: isoDay(0), time: "10:00", status: "confirmed", service_id: 1, staff_id: 1 },
      { id: 2, customer: "Camila Pérez", date: isoDay(0), time: "12:30", status: "pending", service_id: 2, staff_id: 2 },
      { id: 3, customer: "Lucía Gómez", date: isoDay(0), time: "15:00", status: "cancelled", service_id: 3, staff_id: 2 },
      { id: 4, customer: "Sofía Ruiz", date: isoDay(1), time: "11:00", status: "confirmed", service_id: 1, staff_id: 1 },
    ],
    services: [
      { id: 1, name: "Uñas semipermanentes", duration: 90, price: 12000 },
      { id: 2, name: "Kapping gel", duration: 120, price: 18000 },
      { id: 3, name: "Nail Art", duration: 60, price: 10000 },
      // Ids reales de la base: Glow usa los del sitio; los demás, negocio×1000+id (docs/supabase-datos-negocios.sql)
      { id: 103, name: "Esculpidas N° 1", duration: 120, price: 24000 },
      { id: 2101, name: "Manicura clásica", duration: 45, price: 12000, business_id: 2 },
      { id: 2201, name: "Pedicura clásica", duration: 60, price: 16000, business_id: 2 },
      // Negocios 4 a 9 (Calma, el 3, queda vacío a propósito: lo usa la prueba de "Primeros pasos"): los mismos servicios y equipo que data/businesses.ts, con los ids de lib/dbIds.ts
      { id: 4101, name: "Piernas completas", duration: 50, price: 28000, business_id: 4 },
      { id: 4102, name: "Axilas", duration: 20, price: 9000, business_id: 4 },
      { id: 4103, name: "Bikini", duration: 30, price: 14000, business_id: 4 },
      { id: 4201, name: "Cera en piernas", duration: 40, price: 12000, business_id: 4 },
      { id: 4202, name: "Cera facial", duration: 20, price: 6000, business_id: 4 },
      { id: 5101, name: "Limpieza facial profunda", duration: 60, price: 26000, business_id: 5 },
      { id: 5102, name: "Hidratación con mascarilla", duration: 45, price: 22000, business_id: 5 },
      { id: 5103, name: "Peeling suave", duration: 50, price: 24000, business_id: 5 },
      { id: 5201, name: "Ritual relax", duration: 90, price: 38000, business_id: 5 },
      { id: 5202, name: "Exfoliación corporal", duration: 50, price: 24000, business_id: 5 },
      { id: 6101, name: "Corte clásico", duration: 40, price: 9000, business_id: 6 },
      { id: 6102, name: "Corte y degradé", duration: 50, price: 11000, business_id: 6 },
      { id: 6103, name: "Corte infantil", duration: 30, price: 7500, business_id: 6 },
      { id: 6201, name: "Perfilado de barba", duration: 30, price: 6000, business_id: 6 },
      { id: 6202, name: "Corte + barba", duration: 70, price: 14000, business_id: 6 },
      { id: 7101, name: "Corte de pelo", duration: 45, price: 12000, business_id: 7 },
      { id: 7102, name: "Brushing", duration: 40, price: 9000, business_id: 7 },
      { id: 7103, name: "Peinado de fiesta", duration: 75, price: 18000, business_id: 7 },
      { id: 7201, name: "Color completo", duration: 150, price: 32000, business_id: 7 },
      { id: 7202, name: "Mechas", duration: 180, price: 45000, business_id: 7 },
      { id: 7203, name: "Tratamiento de keratina", duration: 120, price: 38000, business_id: 7 },
      { id: 8101, name: "Esmaltado semipermanente", duration: 60, price: 13000, business_id: 8 },
      { id: 8102, name: "Uñas esculpidas", duration: 120, price: 22000, business_id: 8 },
      { id: 8103, name: "Retiro y cuidado", duration: 40, price: 8000, business_id: 8 },
      { id: 8201, name: "Nail art por uña", duration: 10, price: 1500, business_id: 8 },
      { id: 8202, name: "Pedicura con esmaltado", duration: 60, price: 16000, business_id: 8 },
      { id: 9101, name: "Masaje relajante", duration: 60, price: 24000, business_id: 9 },
      { id: 9102, name: "Masaje descontracturante", duration: 60, price: 27000, business_id: 9 },
      { id: 9103, name: "Masaje con piedras calientes", duration: 75, price: 32000, business_id: 9 },
      { id: 9201, name: "Espalda y cuello", duration: 40, price: 18000, business_id: 9 },
      { id: 9202, name: "Piernas cansadas", duration: 40, price: 18000, business_id: 9 },
    ],
    staff: [
      { id: 1, name: "Sofía", start_hour: "09:00", end_hour: "18:00" },
      { id: 2, name: "Camila", start_hour: "10:00", end_hour: "19:00" },
      { id: 201, name: "Lucía", start_hour: "09:00", end_hour: "18:00", business_id: 2 },
      { id: 202, name: "Marina", start_hour: "11:00", end_hour: "20:00", business_id: 2 },
      { id: 401, name: "Julieta", start_hour: "09:00", end_hour: "17:00", business_id: 4 },
      { id: 402, name: "Romina", start_hour: "10:00", end_hour: "19:00", business_id: 4 },
      { id: 501, name: "Valeria", start_hour: "10:00", end_hour: "19:00", business_id: 5 },
      { id: 502, name: "Paula", start_hour: "11:00", end_hour: "20:00", business_id: 5 },
      { id: 601, name: "Mateo", start_hour: "10:00", end_hour: "19:00", business_id: 6 },
      { id: 602, name: "Tomás", start_hour: "12:00", end_hour: "21:00", business_id: 6 },
      { id: 701, name: "Julieta", start_hour: "09:30", end_hour: "18:30", business_id: 7 },
      { id: 702, name: "Romina", start_hour: "11:00", end_hour: "20:00", business_id: 7 },
      { id: 801, name: "Lara", start_hour: "10:00", end_hour: "18:00", business_id: 8 },
      { id: 802, name: "Agustina", start_hour: "13:00", end_hour: "21:00", business_id: 8 },
      { id: 901, name: "Natalia", start_hour: "08:30", end_hour: "17:30", business_id: 9 },
      { id: 902, name: "Emilio", start_hour: "12:00", end_hour: "21:00", business_id: 9 },
    ],
  });
  // Columnas que la base real completa sola en cada turno.
  const withReviewColumns = (row) => ({ review_token: `00000000-0000-4000-8000-${String(row.id).padStart(12, "0")}`, no_show_at: null, ...row });
  const freshDb = () => {
    const data = makeDb();
    data.appointments = data.appointments.map(withReviewColumns);
    return data;
  };
  let db = freshDb();

  // ---- Reglas de la base para los turnos (docs/reseñas-protegidas-sql.md, tarea 291) ----
  // Valen para lo que pide la página (con la sesión de un negocio). Lo que cargan las pruebas
  // directo (sin sesión) pasa sin reglas, como un arreglo hecho a mano en Supabase.
  const RULES = {
    reviewedChange: "Este turno tiene una reseña y no se puede cambiar.",
    reviewedDelete: "Este turno tiene una reseña y no se puede borrar.",
    closedDelete: "Un turno Realizado o No asistió no se borra: se archiva.",
    pastDelete: "Un turno que ya pasó no se borra: se archiva.",
    doneSealed: "Pasaron más de 30 minutos desde que se marcó Realizado: el turno quedó cerrado.",
    noShowSealed: "Pasaron más de 30 minutos desde que se marcó No asistió: el turno quedó cerrado.",
  };
  const WINDOW_MS = 30 * 60 * 1000;
  const val = (value) => value ?? null;
  const hasReview = (id) => db.reviews.some((review) => review.appointment_id === id);
  const sealed = (stamp) => Boolean(stamp) && Date.now() > Date.parse(stamp) + WINDOW_MS;
  const logChange = (row, field, oldValue, newValue) =>
    db.appointment_status_log.push({
      id: db.appointment_status_log.length + 1,
      appointment_id: row.id,
      business_id: row.business_id ?? 1,
      changed_at: new Date().toISOString(),
      field,
      old_value: oldValue,
      new_value: newValue,
    });
  const yesNo = (value) => (value ? "sí" : "no");
  // Devuelve el mensaje si la base rechaza el cambio; si no, lo aplica y lo anota.
  function updateAppointment(row, body) {
    const next = { ...row, ...body };
    if (hasReview(row.id) && Object.keys(body).some((key) => key !== "archived_at" && val(body[key]) !== val(row[key]))) return RULES.reviewedChange;
    const doneChanged = val(next.completed_at) !== val(row.completed_at);
    const noShowChanged = val(next.no_show_at) !== val(row.no_show_at);
    if (sealed(row.completed_at) && (doneChanged || next.no_show_at || next.status !== row.status)) return RULES.doneSealed;
    if (sealed(row.no_show_at) && (noShowChanged || next.completed_at || next.status !== row.status)) return RULES.noShowSealed;
    // La hora de "Realizado" y "No asistió" la pone la base.
    const now = new Date().toISOString();
    if (next.completed_at && doneChanged) next.completed_at = now;
    if (next.no_show_at && noShowChanged) next.no_show_at = now;
    if (next.status !== row.status) logChange(row, "status", row.status, next.status);
    if (!next.completed_at !== !row.completed_at) logChange(row, "completed", yesNo(row.completed_at), yesNo(next.completed_at));
    if (!next.no_show_at !== !row.no_show_at) logChange(row, "no_show", yesNo(row.no_show_at), yesNo(next.no_show_at));
    if (!next.archived_at !== !row.archived_at) logChange(row, "archived", yesNo(row.archived_at), yesNo(next.archived_at));
    Object.assign(row, next);
    return null;
  }
  function deleteRule(row) {
    if (hasReview(row.id)) return RULES.reviewedDelete;
    if (row.completed_at || row.no_show_at) return RULES.closedDelete;
    if (row.status === "confirmed" && row.date < isoDay(0)) return RULES.pastDelete;
    logChange(row, "deleted", row.status, null);
    return null;
  }
  // Falla pedida por la prueba (/__fault): afecta a los pedidos cuya dirección contiene `match`.
  // Sirve para lo que pide el servidor de Next, que el navegador de la prueba no puede interceptar.
  let fault = null;
  // Claves cambiadas durante la prueba (id de usuario → clave nueva)
  let passwords = new Map();

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    res.setHeader("access-control-allow-origin", req.headers.origin || "*");
    res.setHeader("access-control-allow-headers", req.headers["access-control-request-headers"] || "*");
    res.setHeader("access-control-allow-methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      return res.end();
    }

    // Simula un proyecto pausado: acepta la conexión y nunca responde.
    if (hang) return;

    // Simula permisos mal configurados (RLS): responde con error.
    if (fail) {
      res.writeHead(401, { "content-type": "application/json" });
      return res.end(JSON.stringify({ code: "42501", message: "permission denied for table appointments" }));
    }

    // Falla a pedido (solo para tests/qa.mjs): /__fault?match=taken_slots&status=500&body=...&abort=1&delay=5000
    // Sin `match` la apaga.
    if (url.pathname === "/__fault") {
      const match = url.searchParams.get("match");
      fault = match
        ? {
            match,
            status: Number(url.searchParams.get("status") || 0),
            body: url.searchParams.get("body") ?? "",
            abort: url.searchParams.has("abort"),
            delay: Number(url.searchParams.get("delay") || 0),
          }
        : null;
      res.writeHead(200);
      return res.end("ok");
    }
    if (fault && url.pathname.includes(fault.match)) {
      const current = fault;
      return setTimeout(() => {
        if (current.abort) return req.socket.destroy();
        res.writeHead(current.status || 200, { "content-type": "application/json" });
        res.end(current.body);
      }, current.delay);
    }

    // Reinicia los datos de prueba (solo para tests/qa.mjs)
    if (url.pathname === "/__reset") {
      fault = null;
      db = freshDb();
      passwords = new Map();
      res.writeHead(200);
      return res.end("ok");
    }

    // Login simulado (Supabase Auth): email + clave → sesión
    if (url.pathname === "/auth/v1/token") {
      let raw = "";
      req.on("data", (chunk) => (raw += chunk));
      req.on("end", () => {
        const { email, password } = JSON.parse(raw || "{}");
        const found = Object.values(QA_USERS).find((u) => u.email === email);
        if (!found || password !== (passwords.get(found.id) ?? QA_PASSWORD)) {
          res.writeHead(400, { "content-type": "application/json" });
          return res.end(JSON.stringify({ code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" }));
        }
        const slug = Object.keys(QA_USERS).find((k) => QA_USERS[k].id === found.id);
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(qaSession(slug)));
      });
      return;
    }
    // Cambio de clave simulado (supabase.auth.updateUser): el token de prueba dice de quién es.
    if (url.pathname === "/auth/v1/user" && req.method === "PUT") {
      let raw = "";
      req.on("data", (chunk) => (raw += chunk));
      req.on("end", () => {
        const { password } = JSON.parse(raw || "{}");
        const slug = Object.keys(QA_USERS).find((k) => req.headers.authorization === `Bearer ${qaSession(k).access_token}`);
        if (!slug) {
          res.writeHead(401, { "content-type": "application/json" });
          return res.end(JSON.stringify({ code: 401, error_code: "session_not_found", msg: "Session not found" }));
        }
        const user = QA_USERS[slug];
        if (password === (passwords.get(user.id) ?? QA_PASSWORD)) {
          res.writeHead(422, { "content-type": "application/json" });
          return res.end(JSON.stringify({ code: 422, error_code: "same_password", msg: "New password should be different from the old password." }));
        }
        passwords.set(user.id, password);
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(qaSession(slug).user));
      });
      return;
    }
    if (url.pathname === "/auth/v1/logout") {
      res.writeHead(204);
      return res.end();
    }

    // Ingreso sin contraseña de quien reseña: cualquier email; el código válido es QA_CODE.
    if (url.pathname === "/auth/v1/otp") {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end("{}");
    }
    if (url.pathname === "/auth/v1/verify") {
      let raw = "";
      req.on("data", (chunk) => (raw += chunk));
      req.on("end", () => {
        const { email, token } = JSON.parse(raw || "{}");
        if (token !== QA_CODE) {
          res.writeHead(403, { "content-type": "application/json" });
          return res.end(JSON.stringify({ code: 403, error_code: "otp_expired", msg: "Token has expired or is invalid" }));
        }
        res.writeHead(200, { "content-type": "application/json" });
        const session = qaSession("sinnegocio");
        res.end(JSON.stringify({ ...session, user: { ...session.user, email } }));
      });
      return;
    }
    // Funciones de reseñas. El código del link decide el caso (QA_REVIEW_TOKENS).
    if (url.pathname === "/rest/v1/rpc/create_review") {
      let raw = "";
      req.on("data", (chunk) => (raw += chunk));
      req.on("end", () => {
        const { p_token, p_rating, p_comment } = JSON.parse(raw || "{}");
        const fail = (code, message) => {
          res.writeHead(400, { "content-type": "application/json" });
          res.end(JSON.stringify({ code, message }));
        };
        if (p_token === QA_REVIEW_TOKENS.expired) return fail("P0001", "El link venció");
        if (p_token !== QA_REVIEW_TOKENS.ok) return fail("P0001", "Este turno no se puede reseñar");
        if (db.reviews.some((r) => r.token === p_token)) return fail("23505", "duplicate key value violates unique constraint");
        const id = db.reviews.length + 1;
        db.reviews.push({ id, token: p_token, business_id: 1, display_name: "Camila P.", rating: p_rating, comment: p_comment || null, status: "published", reply: null, replied_at: null, created_at: new Date().toISOString() });
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(id));
      });
      return;
    }
    if (url.pathname === "/rest/v1/rpc/report_review") {
      let raw = "";
      req.on("data", (chunk) => (raw += chunk));
      req.on("end", () => {
        const { p_review_id, p_reason } = JSON.parse(raw || "{}");
        db.review_reports.push({ id: db.review_reports.length + 1, review_id: p_review_id, reason: p_reason });
        res.writeHead(200, { "content-type": "application/json" });
        res.end("true");
      });
      return;
    }
    // Responder: solo el dueño del negocio reseñado (false si no es suyo)
    if (url.pathname === "/rest/v1/rpc/reply_to_review") {
      let raw = "";
      req.on("data", (chunk) => (raw += chunk));
      req.on("end", () => {
        const { p_review_id, p_reply } = JSON.parse(raw || "{}");
        const review = db.reviews.find((r) => r.id === p_review_id);
        const business = review && db.businesses.find((b) => b.id === review.business_id);
        const owner = business && req.headers.authorization === `Bearer ${qaSession(business.slug).access_token}`;
        if (owner) Object.assign(review, { reply: p_reply || null, replied_at: new Date().toISOString() });
        res.writeHead(200, { "content-type": "application/json" });
        res.end(String(Boolean(owner)));
      });
      return;
    }
    // Vista de la base: promedio por negocio, solo desde 3 reseñas
    if (url.pathname === "/rest/v1/business_ratings") {
      const groups = new Map();
      for (const r of db.reviews.filter((r) => r.status === "published")) groups.set(r.business_id, [...(groups.get(r.business_id) ?? []), r.rating]);
      const only = url.searchParams.get("business_id")?.replace("eq.", "");
      const rows = [...groups]
        .filter(([id, list]) => list.length >= 3 && (!only || String(id) === only))
        .map(([id, list]) => ({ business_id: id, total: list.length, average: Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 10) / 10 }));
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify(rows));
    }

    // Función de la base: horarios ocupados (hora + duración), sin datos de clientas
    if (url.pathname === "/rest/v1/rpc/taken_slots") {
      let raw = "";
      req.on("data", (chunk) => (raw += chunk));
      req.on("end", () => {
        const { p_business, p_staff, p_date } = JSON.parse(raw || "{}");
        const rows = db.appointments
          .filter((a) => (a.business_id ?? 1) === p_business && a.staff_id === p_staff && a.date === p_date && a.status !== "cancelled")
          .map((a) => ({ slot_time: a.time, duration: db.services.find((s) => s.id === a.service_id)?.duration ?? 60 }));
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(rows));
      });
      return;
    }

    // Archivos de las historias (Supabase Storage): subir, borrar y ver. La "foto" es un dibujo fijo.
    if (url.pathname.startsWith("/storage/v1/object/")) {
      req.on("data", () => {});
      req.on("end", () => {
        if (req.method === "GET") {
          res.writeHead(200, { "content-type": "image/svg+xml" });
          return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="700"><rect width="400" height="700" fill="#7c3aed"/></svg>');
        }
        res.writeHead(200, { "content-type": "application/json" });
        res.end(req.method === "DELETE" ? "[]" : JSON.stringify({ Key: url.pathname.replace("/storage/v1/object/", "") }));
      });
      return;
    }

    // Función de la base: plan y uso del mes, solo para el dueño. Sin `plan` cargado, es pago.
    if (url.pathname === "/rest/v1/rpc/booking_usage") {
      let raw = "";
      req.on("data", (chunk) => (raw += chunk));
      req.on("end", () => {
        const { p_business_id } = JSON.parse(raw || "{}");
        const business = db.businesses.find((b) => b.id === p_business_id);
        const owner = business && req.headers.authorization === `Bearer ${qaSession(business.slug).access_token}`;
        const plan = business?.plan ?? "pago";
        const month = isoDay(0).slice(0, 7);
        const used = db.appointments.filter((a) => (a.business_id ?? 1) === p_business_id && a.status !== "cancelled" && a.date.startsWith(month)).length;
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(owner ? [{ plan, used, monthly_limit: plan === "gratis" ? 50 : null }] : []));
      });
      return;
    }

    const match = url.pathname.match(/^\/rest\/v1\/(\w+)$/);
    const table = match && db[match[1]];

    if (!table) {
      res.writeHead(404, { "content-type": "application/json" });
      return res.end(JSON.stringify({ message: "tabla desconocida" }));
    }

    // Filtros tipo PostgREST: ?columna=eq.valor (los datos sin business_id cuentan como negocio 1)
    const filters = [...url.searchParams.entries()].filter(([key, value]) => key !== "select" && value.startsWith("eq."));
    const matches = (row) =>
      filters.every(([key, value]) => String(key === "business_id" ? row.business_id ?? 1 : row[key]) === value.slice(3));
    const idFilter = url.searchParams.get("id");
    const wantedId = idFilter && idFilter.startsWith("eq.") ? Number(idFilter.slice(3)) : null;

    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      const body = raw ? JSON.parse(raw) : null;

      if (req.method === "GET") {
        const rows = table.filter(matches);
        res.writeHead(200, { "content-type": "application/json" });
        return res.end(JSON.stringify(rows));
      }

      // Nadie escribe el historial desde la página (solo lo lee el dueño).
      if (match[1] === "appointment_status_log" && /^Bearer qa\.token\./.test(req.headers.authorization || "")) {
        res.writeHead(403, { "content-type": "application/json" });
        return res.end(JSON.stringify({ code: "42501", message: "permission denied for table appointment_status_log" }));
      }

      if (req.method === "POST") {
        for (const row of Array.isArray(body) ? body : [body]) {
          if (match[1] === "stories") {
            // Igual que la base: pone las fechas y corta en 3 activas (plan gratis)
            const active = table.filter((s) => s.business_id === row.business_id && Date.parse(s.expires_at) > Date.now());
            if (active.length >= 3) {
              res.writeHead(400, { "content-type": "application/json" });
              return res.end(JSON.stringify({ code: "P0001", message: "limite_historias" }));
            }
            row.created_at = new Date().toISOString();
            row.expires_at ??= new Date(Date.now() + 86_400_000).toISOString();
          }
          if (match[1] === "before_after" && table.filter((p) => p.business_id === row.business_id).length >= 6) {
            res.writeHead(400, { "content-type": "application/json" });
            return res.end(JSON.stringify({ code: "P0001", message: "limite_antes_despues" }));
          }
          // Igual que el índice único de la base: un profesional no puede tener dos turnos activos a la misma hora
          const duplicated =
            match[1] === "appointments" &&
            row.status !== "cancelled" &&
            table.some(
              (other) =>
                other.status !== "cancelled" &&
                (other.business_id ?? 1) === (row.business_id ?? 1) &&
                other.staff_id === row.staff_id &&
                other.date === row.date &&
                other.time === row.time
            );
          if (duplicated) {
            res.writeHead(409, { "content-type": "application/json" });
            return res.end(JSON.stringify({ code: "23505", message: "duplicate key value violates unique constraint" }));
          }
          const saved = { id: row.id ?? Math.max(0, ...table.map((r) => r.id)) + 1, ...row };
          table.push(match[1] === "appointments" ? withReviewColumns(saved) : saved);
        }
        res.writeHead(201);
        return res.end();
      }

      // Con "Prefer: return=representation" (supabase-js .select()) devuelve las filas afectadas
      const reply = (rows) => {
        const wantsRows = /return=representation/.test(req.headers.prefer || "");
        res.writeHead(wantsRows ? 200 : 204, wantsRows ? { "content-type": "application/json" } : {});
        res.end(wantsRows ? JSON.stringify(rows) : undefined);
      };

      // Pedidos de la página (con la sesión de un negocio): ahí valen las reglas de la base.
      const fromPage = /^Bearer qa\.token\./.test(req.headers.authorization || "");
      const rejected = (message) => {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ code: "P0001", message, details: null, hint: null }));
      };

      if (req.method === "PATCH") {
        const rows = table.filter((row) => row.id === wantedId);
        if (match[1] === "appointments" && fromPage) {
          for (const row of rows) {
            const message = updateAppointment(row, body);
            if (message) return rejected(message);
          }
          return reply(rows);
        }
        rows.forEach((row) => Object.assign(row, body));
        return reply(rows);
      }

      if (req.method === "DELETE") {
        const index = table.findIndex((row) => row.id === wantedId);
        if (index >= 0 && match[1] === "appointments" && fromPage) {
          const message = deleteRule(table[index]);
          if (message) return rejected(message);
        }
        return reply(index >= 0 ? table.splice(index, 1) : []);
      }

      res.writeHead(405);
      res.end();
    });
  });

  return new Promise((resolve) => server.listen(port, () => resolve({ server, db })));
}
