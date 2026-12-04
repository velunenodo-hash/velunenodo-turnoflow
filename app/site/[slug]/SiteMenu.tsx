"use client";

import Link from "next/link";
import { useRef, type KeyboardEvent, type MouseEvent } from "react";

/*
  Menú lateral del negocio. Usa <dialog> modal: lo de atrás queda inactivo y Escape lo cierra.
  También cierra con la X, al tocar afuera y al elegir un enlace.
*/
export default function SiteMenu({ slug, name, initials }: { slug: string; name: string; initials: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const link = "flex min-h-12 items-center rounded-xl px-3 font-semibold hover:bg-[var(--biz-accent-soft)]";

  // Tab no se escapa del menú (ni siquiera a la barra del navegador).
  function trap(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>("a, button")];
    const from = event.shiftKey ? items[0] : items[items.length - 1];
    if (document.activeElement !== from) return;
    event.preventDefault();
    (event.shiftKey ? items[items.length - 1] : items[0]).focus();
  }

  return (
    <>
      <button
        type="button"
        aria-label="Abrir menú"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)]"
      >
        <span aria-hidden="true" className="text-xl leading-none">☰</span>
      </button>

      <dialog
        ref={dialog}
        aria-label={`Menú de ${name}`}
        data-testid="site-menu"
        onKeyDown={trap}
        // El contenido ocupa todo el panel: un clic que llega al <dialog> es en el fondo.
        onClick={(event: MouseEvent) => event.target === dialog.current && close()}
        className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-[var(--ui-surface)] p-0 text-[var(--ui-text)] backdrop:bg-black/50"
      >
        <div className="flex min-h-full flex-col p-4">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="ui-avatar !h-12 !w-12 !text-base">{initials}</span>
            <p className="ui-serif-title min-w-0 flex-1 text-xl break-words">{name}</p>
            <button type="button" aria-label="Cerrar menú" onClick={close} className="flex h-11 w-11 shrink-0 items-center justify-center text-2xl">
              <span aria-hidden="true">×</span>
            </button>
          </div>

          <nav aria-label="Secciones del negocio" className="mt-4 flex flex-col">
            <Link href={`/site/${slug}`} onClick={close} className={link}>Principal</Link>
            <Link href={`/site/${slug}#services`} onClick={close} className={link}>Servicios</Link>
            <Link href={`/site/${slug}/services`} onClick={close} className={link}>Reservar un turno</Link>
          </nav>

          <div className="mt-auto border-t border-[var(--ui-border)] pt-4">
            <p className="px-3 text-sm text-[var(--ui-muted)]">Ingresar como:</p>
            <Link href="/mis-turnos" onClick={close} className={link}>Cliente</Link>
            <Link href={`/ingresar?negocio=${slug}`} onClick={close} className={link}>Negocio</Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
