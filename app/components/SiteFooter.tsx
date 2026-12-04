"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type SiteFooterProps = {
  links: { href: string; label: string }[];
  children?: ReactNode;
};

// "Ayuda" va en el pie de todas las pantallas (menos en la propia /ayuda, que no la necesita).
export default function SiteFooter({ links, children }: SiteFooterProps) {
  const pathname = usePathname();
  const allLinks = pathname === "/ayuda" ? links : [...links, { href: "/ayuda", label: "Ayuda" }];

  return (
    <footer className="relative border-t border-[var(--ui-border)]">
      <div className="ui-container flex flex-col gap-4 py-8 text-sm text-[var(--ui-muted)] sm:flex-row sm:items-center sm:justify-between">
        <div>{children}</div>

        <nav aria-label="Pie de página" className="flex flex-wrap gap-x-6">
          {allLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex min-h-11 min-w-11 items-center justify-center font-semibold text-[var(--ui-text)] underline-offset-4 hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
