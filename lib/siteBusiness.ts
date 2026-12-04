// Datos del sitio público de un negocio: lo que cargó el dueño en la base (descripción, WhatsApp,
// dirección, color y horarios del personal) se combina con los datos de ejemplo de
// data/businesses.ts. Regla (docs/editar-pagina.md, sección 3): la base manda si el dato está
// cargado; si no, se usa el archivo. Si la base no responde, el sitio sale completo con el archivo.
import { cache } from "react";
import { getBusinessBySlug, type Business } from "../data/businesses";
import { accentFromKey } from "./accents";
import { BUSINESS_DB_ID, staffDbId } from "./dbIds";
import { isTrack } from "./music";
import { supabase, isSupabaseConfigured } from "./supabase";
import { withTimeout } from "./storage";
import { normalizeArPhone } from "./whatsapp";

// Cuánto se espera a la base antes de mostrar todo con el archivo.
const SITE_TIMEOUT_MS = 3000;

export type BusinessRow = {
  description?: string | null;
  whatsapp?: string | null;
  address?: string | null;
  accent?: string | null;
  music?: string | null;
};

export type StaffRow = { id: number; start_hour?: string | null; end_hour?: string | null };

// "09:00" o "09:00:00" (así devuelve Postgres una hora) → "09:00". Cualquier otra cosa: null.
function cleanTime(value: unknown): string | null {
  const found = typeof value === "string" ? value.trim().match(/^(\d{2}):(\d{2})(?::\d{2})?$/) : null;
  if (!found || Number(found[1]) > 23 || Number(found[2]) > 59) return null;
  return `${found[1]}:${found[2]}`;
}

const MAX_DESCRIPTION = 500;
const MAX_ADDRESS = 120;

// Función pura (la usa la prueba): combina el archivo con lo que dice la base.
export function mergeBusiness(base: Business, row: BusinessRow | null, staffRows: StaffRow[] | null): Business {
  const merged: Business = { ...base };

  if (row) {
    const description = typeof row.description === "string" ? row.description.trim() : "";
    // La página nunca queda sin descripción: vacía, se usa la del archivo.
    if (description && description.length <= MAX_DESCRIPTION) merged.description = description;

    // null: se usa el archivo. Texto vacío: el dueño lo borró a propósito, se oculta.
    // Un número que no sirve para armar el link también se oculta.
    if (typeof row.whatsapp === "string") {
      const phone = row.whatsapp.trim();
      merged.whatsapp = phone && normalizeArPhone(phone) ? phone : undefined;
    }

    if (typeof row.address === "string") {
      const address = row.address.trim();
      merged.address = address && address.length <= MAX_ADDRESS ? address : undefined;
    }

    if (isTrack(row.music)) merged.music = row.music;

    merged.accent = accentFromKey(row.accent) ?? base.accent;
  }

  if (staffRows) {
    merged.staff = base.staff.map((member) => {
      const found = staffRows.find((item) => item.id === staffDbId(base.slug, member.id));
      const start = cleanTime(found?.start_hour);
      const end = cleanTime(found?.end_hour);
      return start && end && end > start ? { ...member, workingHours: { start, end } } : member;
    });
  }

  return merged;
}

// El negocio tal como lo ve el público. `undefined` si no existe.
export const getSiteBusiness = cache(async (slug: string): Promise<Business | undefined> => {
  const base = getBusinessBySlug(slug);
  if (!base || !isSupabaseConfigured) return base;

  const businessId = BUSINESS_DB_ID[slug];
  if (businessId === undefined) return base;

  try {
    // Un solo límite de tiempo para las dos consultas: si la base no responde, no se espera más.
    // La música se pide aparte: si esa columna falla, lo demás se muestra igual.
    const [businessResult, staffResult, musicResult] = await withTimeout(
      Promise.all([
        Promise.resolve(supabase.from("businesses").select("description, whatsapp, address, accent").eq("slug", slug).limit(1)),
        Promise.resolve(supabase.from("staff").select("id, start_hour, end_hour").eq("business_id", businessId)),
        Promise.resolve(supabase.from("businesses").select("music").eq("slug", slug).limit(1)),
      ]),
      SITE_TIMEOUT_MS,
    );
    const row = businessResult.error ? null : ((businessResult.data?.[0] as BusinessRow | undefined) ?? null);
    const staffRows = staffResult.error ? null : ((staffResult.data as StaffRow[] | null) ?? null);
    const music = musicResult.error ? null : (musicResult.data?.[0] as BusinessRow | undefined)?.music;
    const merged = mergeBusiness(base, row && { ...row, music }, staffRows);
    // Solo para la prueba automática (esa variable no existe en la página publicada): negocio sin servicios.
    if (process.env.NEXT_PUBLIC_QA_REAL_BUSINESSES && row?.description === "qa:sin-servicios") {
      return { ...merged, categories: [], featuredServiceIds: [] };
    }
    return merged;
  } catch {
    return base;
  }
});
