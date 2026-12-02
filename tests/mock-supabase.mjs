// Base de datos de mentira que imita lo mínimo de la API de Supabase (PostgREST).
// Sirve para probar el panel con datos realistas sin tocar la base real.
import http from "node:http";

// Usuarios de prueba (uno por negocio) para el login real simulado.
export const QA_PASSWORD = "clave-qa";
export const QA_USERS = {
  glowesthetic: { id: "user-glow", email: "glow@qa.test" },
  "manos-de-seda": { id: "user-manos", email: "manos@qa.test" },
  "calma-masajes": { id: "user-calma", email: "calma@qa.test" },
  "piel-suave": { id: "user-piel", email: "piel@qa.test" },
  "brisa-spa": { id: "user-brisa", email: "brisa@qa.test" },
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
    businesses: [
      { id: 1, slug: "glowesthetic", owner_id: QA_USERS.glowesthetic.id },
      { id: 2, slug: "manos-de-seda", owner_id: QA_USERS["manos-de-seda"].id },
      { id: 3, slug: "calma-masajes", owner_id: QA_USERS["calma-masajes"].id },
      { id: 4, slug: "piel-suave", owner_id: QA_USERS["piel-suave"].id },
      { id: 5, slug: "brisa-spa", owner_id: QA_USERS["brisa-spa"].id },
      { id: 6, slug: "don-filo", owner_id: null },
      { id: 7, slug: "salon-rizos", owner_id: null },
      { id: 8, slug: "estudio-lima", owner_id: null },
      { id: 9, slug: "centro-raiz", owner_id: null },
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
      { id: 6101, name: "Corte clásico", duration: 40, price: 12000, business_id: 6 },
      { id: 6102, name: "Degradé y diseño", duration: 50, price: 15000, business_id: 6 },
      { id: 6103, name: "Corte infantil", duration: 30, price: 9000, business_id: 6 },
      { id: 6201, name: "Perfilado de barba", duration: 30, price: 8000, business_id: 6 },
      { id: 6202, name: "Afeitado con toalla caliente", duration: 40, price: 11000, business_id: 6 },
      { id: 7101, name: "Tintura completa", duration: 120, price: 42000, business_id: 7 },
      { id: 7102, name: "Reflejos", duration: 180, price: 58000, business_id: 7 },
      { id: 7103, name: "Matiz y brillo", duration: 75, price: 26000, business_id: 7 },
      { id: 7201, name: "Corte y brushing", duration: 60, price: 22000, business_id: 7 },
      { id: 7202, name: "Peinado para eventos", duration: 75, price: 30000, business_id: 7 },
      { id: 8101, name: "Semipermanente", duration: 75, price: 15000, business_id: 8 },
      { id: 8102, name: "Esculpidas", duration: 120, price: 26000, business_id: 8 },
      { id: 8103, name: "Nail art simple", duration: 40, price: 9000, business_id: 8 },
      { id: 8201, name: "Pedicura clásica", duration: 60, price: 17000, business_id: 8 },
      { id: 8202, name: "Pedicura con semipermanente", duration: 75, price: 22000, business_id: 8 },
      { id: 9101, name: "Descontracturante", duration: 60, price: 24000, business_id: 9 },
      { id: 9102, name: "Piedras calientes", duration: 75, price: 30000, business_id: 9 },
      { id: 9103, name: "Masaje en pareja", duration: 60, price: 52000, business_id: 9 },
      { id: 9201, name: "Drenaje linfático", duration: 60, price: 26000, business_id: 9 },
      { id: 9202, name: "Pies cansados", duration: 30, price: 14000, business_id: 9 },
    ],
    staff: [
      { id: 1, name: "Sofía", start_hour: "09:00", end_hour: "18:00" },
      { id: 2, name: "Camila", start_hour: "10:00", end_hour: "19:00" },
      { id: 201, name: "Lucía", start_hour: "09:00", end_hour: "18:00", business_id: 2 },
      { id: 202, name: "Marina", start_hour: "11:00", end_hour: "20:00", business_id: 2 },
      { id: 601, name: "Nicolás", start_hour: "10:00", end_hour: "19:00", business_id: 6 },
      { id: 602, name: "Ramiro", start_hour: "12:00", end_hour: "21:00", business_id: 6 },
      { id: 701, name: "Julia", start_hour: "09:30", end_hour: "18:30", business_id: 7 },
      { id: 702, name: "Bruno", start_hour: "11:30", end_hour: "20:30", business_id: 7 },
      { id: 801, name: "Agustina", start_hour: "10:00", end_hour: "18:00", business_id: 8 },
      { id: 802, name: "Pilar", start_hour: "13:00", end_hour: "21:00", business_id: 8 },
      { id: 901, name: "Marcos", start_hour: "09:00", end_hour: "17:00", business_id: 9 },
      { id: 902, name: "Elena", start_hour: "14:00", end_hour: "22:00", business_id: 9 },
    ],
  });
  let db = makeDb();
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

    // Reinicia los datos de prueba (solo para tests/qa.mjs)
    if (url.pathname === "/__reset") {
      db = makeDb();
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

      if (req.method === "POST") {
        for (const row of Array.isArray(body) ? body : [body]) {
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
          table.push({ id: row.id ?? Math.max(0, ...table.map((r) => r.id)) + 1, ...row });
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

      if (req.method === "PATCH") {
        const rows = table.filter((row) => row.id === wantedId);
        rows.forEach((row) => Object.assign(row, body));
        return reply(rows);
      }

      if (req.method === "DELETE") {
        const index = table.findIndex((row) => row.id === wantedId);
        return reply(index >= 0 ? table.splice(index, 1) : []);
      }

      res.writeHead(405);
      res.end();
    });
  });

  return new Promise((resolve) => server.listen(port, () => resolve({ server, db })));
}
