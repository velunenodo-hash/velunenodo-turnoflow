"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { pendingCards, rememberedTabs, type Tab } from "../../../components/panelTabs";

// Link de Configuración a una tarjeta del panel: abre la pestaña que corresponde y lleva a la tarjeta.
export default function PanelCardLink({
  slug,
  tab,
  card,
  className,
  children,
}: {
  slug: string;
  tab: Tab;
  card: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={`/dashboard/${slug}`}
      onClick={() => {
        rememberedTabs.set(slug, tab);
        pendingCards.set(slug, card);
      }}
      className={className}
    >
      {children}
    </Link>
  );
}
