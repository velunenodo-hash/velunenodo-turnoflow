"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

export const DIRECTORY_QUERY_KEY = "vn-directory-query";

// Guarda en el navegador los filtros de la portada (?rubro=...&zona=...) para poder volver a ellos.
export function rememberDirectoryQuery(query: string) {
  try {
    if (query) sessionStorage.setItem(DIRECTORY_QUERY_KEY, query);
    else sessionStorage.removeItem(DIRECTORY_QUERY_KEY);
  } catch {}
}

// Link a la portada que conserva los filtros que la persona había elegido (si no hay, va a "/").
export default function DirectoryLink({ className, children }: { className?: string; children: ReactNode }) {
  const [href, setHref] = useState("/");

  useEffect(() => {
    try {
      const query = sessionStorage.getItem(DIRECTORY_QUERY_KEY);
      if (query) setHref(`/?${query}`);
    } catch {}
  }, []);

  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
