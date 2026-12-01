// Archivos CSV para abrir en Excel o Google Sheets.
// Se separa con punto y coma porque así Excel en español (Argentina) arma las columnas solo.
const SEPARATOR = ";";
// Marca de UTF-8: sin esto Excel muestra mal las tildes y las eñes.
const BOM = "﻿";

function escapeCell(value: string) {
  // Excel toma como fórmula lo que empieza con = @ + -, y el nombre y el teléfono los escribe
  // cualquiera al reservar. Un apóstrofo adelante lo deja como texto (los teléfonos no lo necesitan).
  const looksLikeFormula =
    /^\s*[=@]/.test(value) || (/^\s*[+-]/.test(value) && !/^\s*[+-][\d\s().-]*$/.test(value));
  const safe = looksLikeFormula ? `'${value}` : value;

  // Todo entre comillas, y las comillas de adentro duplicadas.
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toCsv(rows: string[][]) {
  return rows.map((row) => row.map(escapeCell).join(SEPARATOR)).join("\r\n") + "\r\n";
}

/** Descarga el CSV desde el navegador, sin pasar por ningún servidor. */
export function downloadCsv(filename: string, rows: string[][]) {
  const url = URL.createObjectURL(new Blob([BOM + toCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Algunos navegadores empiezan la descarga un instante después del clic.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
