import Link from "next/link";
import type { ReactNode } from "react";

type SiteHeaderProps = {
  brand: string;
  /** Botones o links de la derecha */
  children?: ReactNode;
};

export default function SiteHeader({ brand, children }: SiteHeaderProps) {
  return (
    <header className="relative z-10 border-b border-[var(--ui-border)]">
      <div className="ui-container flex items-center justify-between gap-3 py-3">
        <Link href="/" className="flex min-h-11 items-center gap-2 text-lg font-bold tracking-tight">
          <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full bg-[image:var(--ui-gradient)]" />
          {brand}
        </Link>

        <div className="flex shrink-0 items-center gap-2">{children}</div>
      </div>
    </header>
  );
}
