// Genera docs/supabase-datos-negocios.sql a partir de data/businesses.ts.
// Uso: node --experimental-strip-types scripts/generate-seed-sql.mjs
// El SQL lo aplica Claude (planificador) en Supabase; los agentes no tocan la base.
import { writeFileSync } from "node:fs";
import { businesses, getAllServices } from "../data/businesses.ts";
import { BUSINESS_DB_ID, serviceDbId, staffDbId } from "../lib/dbIds.ts";

function durationToMinutes(duration) {
  const h = Number(duration.match(/(\d+)\s*h/)?.[1] ?? 0);
  const m = Number(duration.match(/(\d+)\s*min/)?.[1] ?? 0);
  return h * 60 + m;
}
const q = (text) => `'${String(text).replaceAll("'", "''")}'`;


const serviceRows = [];
const staffRows = [];
const otherStaffRows = [];
for (const b of businesses) {
  const businessId = BUSINESS_DB_ID[b.slug];
  for (const s of getAllServices(b)) {
    serviceRows.push(`  (${serviceDbId(b.slug, s.id)}, ${q(s.name)}, ${durationToMinutes(s.duration)}, ${s.price}, ${businessId})`);
  }
  for (const st of b.staff) {
    const row = `  (${staffDbId(b.slug, st.id)}, ${q(st.name)}, ${q(st.workingHours.start)}, ${q(st.workingHours.end)}, ${businessId})`;
    staffRows.push(row);
    if (businessId !== 1) otherStaffRows.push(row);
  }
}

const sql = `-- Datos de los negocios, generado desde data/businesses.ts (no editar a mano).
-- Fuente de verdad: el sitio. Se aplica con el paso A del esquema ya aplicado.

-- 1. Glow: los profesionales 1 y 2 pasan a ser Sofía y Camila (los turnos viejos siguen apuntando a ellos).
update public.staff set name = 'Sofía',  start_hour = '09:00', end_hour = '18:00' where id = 1;
update public.staff set name = 'Camila', start_hour = '10:00', end_hour = '19:00' where id = 2;

-- 2. Servicios de todos los negocios (los servicios viejos 1 a 3 de Glow se conservan porque los usan los 8 turnos de junio).
insert into public.services (id, name, duration, price, business_id) values
${serviceRows.join(",\n")}
on conflict (id) do update set name = excluded.name, duration = excluded.duration, price = excluded.price, business_id = excluded.business_id;

-- 3. Profesionales de los otros negocios.
insert into public.staff (id, name, start_hour, end_hour, business_id) values
${otherStaffRows.join(",\n")}
on conflict (id) do update set name = excluded.name, start_hour = excluded.start_hour, end_hour = excluded.end_hour, business_id = excluded.business_id;

-- 4. Un mismo profesional no puede tener dos turnos activos en el mismo día y horario.
create unique index if not exists appointments_no_double_booking
  on public.appointments (business_id, staff_id, date, time)
  where status <> 'cancelled';
`;
writeFileSync(new URL("../docs/supabase-datos-negocios.sql", import.meta.url), sql);
console.log(`Servicios: ${serviceRows.length}, profesionales: ${staffRows.length}`);
