// Registro de errores en un solo lugar: dice en qué pantalla pasó y qué se estaba haciendo, sin datos
// personales. De un error solo se anota el tipo, el código y el mensaje limpio: los detalles de la base
// pueden repetir lo que la persona escribió (nombre, teléfono, email), así que no se copian.

/** Saca de un texto lo que puede identificar a alguien: emails, teléfonos, códigos y valores citados. */
export function scrub(text: string): string {
  return text
    .replace(/[^\s@"'()<>]+@[^\s@"'()<>]+/g, "[email]")
    .replace(/=\([^)]*\)/g, "=([dato])")
    .replace(/"[^"]*"|'[^']*'|«[^»]*»/g, "[dato]")
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, "[código]")
    .replace(/\+?\d[\d\s().-]{5,}\d/g, "[número]")
    .slice(0, 300);
}

export function describeError(error: unknown): string {
  if (typeof error === "string") return scrub(error);
  if (!error || typeof error !== "object") return "error sin detalle";
  const { name, code, status, message } = error as Record<string, unknown>;
  const parts = [name, code, status].filter((part) => typeof part === "string" || typeof part === "number");
  if (typeof message === "string") parts.push(scrub(message));
  return parts.join(" · ") || "error sin detalle";
}

// La dirección sin lo que va después de "?" (ahí viaja lo elegido al reservar) y sin códigos personales.
export function cleanRoute(path: string): string {
  return path.split(/[?#]/)[0].replace(/^(\/resena)\/.+/, "$1/[código]");
}

function line(action: string, error: unknown): string {
  const route = typeof window === "undefined" ? "servidor" : cleanRoute(window.location.pathname);
  return `[${route}] ${action}: ${describeError(error)}`;
}

/** Algo se rompió. */
export function logError(action: string, error: unknown) {
  console.error(line(action, error));
}

/** Algo falló pero la pantalla sigue andando (por ejemplo, con datos de ejemplo). */
export function logWarning(action: string, error: unknown) {
  console.warn(line(action, error));
}
