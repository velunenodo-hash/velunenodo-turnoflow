// Base de datos de mentira que imita lo mínimo de la API de Supabase (PostgREST).
// Sirve para probar el panel con datos realistas sin tocar la base real.
import http from "node:http";

function isoDay(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().split("T")[0];
}

export function startMockSupabase(port, { hang = false, fail = false } = {}) {
  const db = {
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
    ],
    staff: [
      { id: 1, name: "Sofía", start_hour: "09:00", end_hour: "18:00" },
      { id: 2, name: "Camila", start_hour: "10:00", end_hour: "19:00" },
    ],
  };

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    res.setHeader("access-control-allow-origin", req.headers.origin || "*");
    res.setHeader("access-control-allow-headers", req.headers["access-control-request-headers"] || "*");
    res.setHeader("access-control-allow-methods", "GET,POST,PATCH,DELETE,OPTIONS");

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

    const match = url.pathname.match(/^\/rest\/v1\/(\w+)$/);
    const table = match && db[match[1]];

    if (!table) {
      res.writeHead(404, { "content-type": "application/json" });
      return res.end(JSON.stringify({ message: "tabla desconocida" }));
    }

    const idFilter = url.searchParams.get("id");
    const wantedId = idFilter && idFilter.startsWith("eq.") ? Number(idFilter.slice(3)) : null;

    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      const body = raw ? JSON.parse(raw) : null;

      if (req.method === "GET") {
        const rows = wantedId === null ? table : table.filter((row) => row.id === wantedId);
        res.writeHead(200, { "content-type": "application/json" });
        return res.end(JSON.stringify(rows));
      }

      if (req.method === "POST") {
        for (const row of Array.isArray(body) ? body : [body]) table.push(row);
        res.writeHead(201);
        return res.end();
      }

      if (req.method === "PATCH") {
        table.filter((row) => row.id === wantedId).forEach((row) => Object.assign(row, body));
        res.writeHead(204);
        return res.end();
      }

      if (req.method === "DELETE") {
        const index = table.findIndex((row) => row.id === wantedId);
        if (index >= 0) table.splice(index, 1);
        res.writeHead(204);
        return res.end();
      }

      res.writeHead(405);
      res.end();
    });
  });

  return new Promise((resolve) => server.listen(port, () => resolve({ server, db })));
}
