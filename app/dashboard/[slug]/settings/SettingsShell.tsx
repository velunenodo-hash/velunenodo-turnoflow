"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import Icon from "../../../components/Icon";
import { rememberedTabs, TABS } from "../../../components/panelTabs";

// Estilos compartidos por las pantallas de configuración (los mismos que usa "Hoy").
export const SETTINGS_CARD = "panel-card p-5 sm:p-6";
export const SETTINGS_FIELD = "ui-field panel-field mt-2 w-full";
export const SETTINGS_LABEL = "text-sm font-semibold text-[var(--ui-muted)]";

type SettingsShellProps = {
  slug: string;
  /** Para dónde lleva el botón de volver */
  backHref: string;
  backLabel: string;
  /** Rótulo chico de arriba: el negocio o la sección */
  eyebrow?: string;
  title: string;
  subtitle?: string;
  /** Ancho de la columna: las de formulario son más angostas */
  narrow?: boolean;
  children: ReactNode;
};

// Marco de las pantallas de Configuración: mismo fondo, encabezado y barra de pestañas de abajo que "Hoy".
export default function SettingsShell({ slug, backHref, backLabel, eyebrow, title, subtitle, narrow = false, children }: SettingsShellProps) {
  return (
    <main data-testid="settings-shell" className="theme-dark panel-page relative min-h-screen px-4 py-6 max-sm:pb-28 sm:px-6 sm:py-8">
      <div aria-hidden="true" className="ui-glow !bottom-auto h-96" />

      <section className={`relative mx-auto ${narrow ? "max-w-md" : "max-w-5xl"}`}>
        <Link href={backHref} data-testid="settings-back" className="ui-btn ui-btn-outline ui-btn-sm !px-4">
          ← {backLabel}
        </Link>

        <header className="mt-6">
          {eyebrow && <p className="panel-eyebrow">{eyebrow}</p>}
          <h1 className="mt-1 break-words text-[2rem] font-extrabold leading-tight tracking-tight sm:mt-2 sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-[var(--ui-muted)]">{subtitle}</p>}
        </header>

        <div className="mt-6 sm:mt-8">{children}</div>
      </section>

      {/* Las mismas cinco vistas que en el panel: abajo en el celular y siempre a mano para volver. */}
      <nav
        aria-label="Vistas del panel"
        data-testid="settings-tabbar"
        className="panel-card fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 gap-1 !rounded-none border-x-0 border-b-0 bg-[var(--tf-surface)] px-2 pb-[calc(0.25rem+env(safe-area-inset-bottom))] pt-1 sm:hidden"
      >
        {TABS.map((item) => (
          <Link
            key={item.value}
            href={`/dashboard/${slug}`}
            onClick={() => rememberedTabs.set(slug, item.value)}
            className="flex min-h-14 flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-full px-1 py-2 text-sm font-semibold text-[var(--ui-muted)] max-[360px]:text-xs"
          >
            <Icon name={item.icon} className="h-5 w-5" />
            {item.label}
          </Link>
        ))}
      </nav>
    </main>
  );
}
