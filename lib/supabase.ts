import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Si faltan las variables de entorno (por ejemplo, en una vista previa de Vercel
// que no las tiene cargadas), la página NO se rompe: se usan datos de ejemplo.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

// ".invalid" nunca resuelve: sirve de valor de relleno para que createClient no falle.
export const supabase = createClient(
  supabaseUrl || "https://sin-configurar.invalid",
  supabaseKey || "sin-configurar"
);
