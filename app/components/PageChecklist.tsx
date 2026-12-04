"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getBusinessBySlug } from "../../data/businesses";
import { readPref, writePref, listoHiddenKey, photoSeenKey, qrDownloadedKey } from "../../lib/panelPrefs";
import { getBusinessPageFromSupabase, withTimeout } from "../../lib/storage";
import { supabase } from "../../lib/supabase";
import { logWarning } from "../../lib/log";

type Page = { description: boolean; whatsapp: boolean; address: boolean; photo: boolean };

// Los números de ejemplo (0000-000X) son de relleno: no cuentan como WhatsApp cargado.
const realPhone = (phone: string) => phone.trim() !== "" && !/0000-?000\d$/.test(phone.replace(/\s/g, ""));

// "Completá tu página": cada paso se tilda según lo que ven los clientes (lo guardado manda; si no
// hay nada guardado, el dato de ejemplo del archivo, igual que la página pública).
export default function PageChecklist({
  slug,
  businessId,
  hasServices,
  hasStaff,
  hasHours,
  onGoTo,
  example = false,
}: {
  slug: string;
  businessId: number;
  hasServices: boolean;
  hasStaff: boolean;
  hasHours: boolean;
  /** Abre "Mi página" y lleva a esa tarjeta */
  onGoTo: (testId: string) => void;
  /** Modo ejemplo: un avance inventado, sin consultar la base */
  example?: boolean;
}) {
  const [page, setPage] = useState<Page | null>(example ? { description: true, whatsapp: false, address: true, photo: false } : null);
  const [hidden, setHidden] = useState(() => readPref(listoHiddenKey(slug)) === "1");
  const [qrDone] = useState(() => readPref(qrDownloadedKey(slug)) === "1");

  useEffect(() => {
    if (example) return;
    let alive = true;
    const site = getBusinessBySlug(slug);
    void (async () => {
      try {
        const [row, stories] = await withTimeout(
          Promise.all([
            getBusinessPageFromSupabase(businessId),
            Promise.resolve(supabase.from("stories").select("id").eq("business_id", businessId).limit(1)),
          ]),
        );
        // Las historias vencen y se borran: una vez vista, el paso queda hecho en este navegador.
        const photo = Boolean(stories.data?.length) || readPref(photoSeenKey(slug)) === "1";
        if (stories.data?.length) writePref(photoSeenKey(slug), "1");
        if (!alive) return;
        setPage({
          description: Boolean((row?.description?.trim() || site?.description || "").trim()),
          whatsapp: realPhone(row?.whatsapp ?? site?.whatsapp ?? ""),
          address: Boolean((row?.address ?? site?.address ?? "").trim()),
          photo,
        });
      } catch (error) {
        // Sin los datos no se adivina nada: la tarjeta no aparece.
        logWarning("No se pudo revisar la página del negocio", error);
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug, businessId, example]);

  if (!page) return null;

  const settings = `/dashboard/${slug}/settings`;
  const steps: { id: string; title: string; done: boolean; href?: string; target?: string }[] = [
    { id: "description", title: "Descripción", done: page.description, target: "edit-page-card" },
    { id: "whatsapp", title: "WhatsApp", done: page.whatsapp, target: "edit-page-card" },
    { id: "address", title: "Dirección", done: page.address, target: "edit-page-card" },
    { id: "services", title: "Al menos un servicio", done: hasServices, href: `${settings}/services` },
    { id: "staff", title: "Al menos un profesional", done: hasStaff, href: `${settings}/staff` },
    { id: "hours", title: "Horarios definidos", done: hasHours, href: `${settings}/staff` },
    { id: "photo", title: "Primera foto o historia", done: page.photo, target: "stories-card" },
    { id: "qr", title: "Imprimir o guardar el cartel QR", done: qrDone, target: "qr-poster" },
  ];
  const done = steps.filter((step) => step.done).length;

  if (done === steps.length) {
    if (hidden) return null;
    return (
      <section data-testid="page-checklist" className="panel-card mb-4 flex flex-wrap items-center justify-between gap-3 p-4 sm:mb-6">
        <p className="font-semibold">¡Listo! Tu página está completa.</p>
        <button
          type="button"
          onClick={() => {
            writePref(listoHiddenKey(slug), "1");
            setHidden(true);
          }}
          className="ui-btn ui-btn-sm ui-btn-outline"
        >
          Ocultar
        </button>
      </section>
    );
  }

  return (
    <details data-testid="page-checklist" className="panel-card mb-4 p-4 sm:mb-6 sm:p-6">
      <summary className="min-h-11 cursor-pointer">
        <span className="panel-title">Completá tu página</span>
        <span className="mt-1 block text-sm text-[var(--ui-muted)]">
          {done} de {steps.length} listos
        </span>
        <progress aria-label="Avance de tu página" value={done} max={steps.length} className="mt-2 block h-2 w-full accent-emerald-400" />
      </summary>

      <Link href="/ayuda/primeros-pasos" className="mt-3 inline-flex min-h-11 items-center font-semibold underline">
        Ver la guía paso a paso
      </Link>

      <ul className="mt-4 space-y-2">
        {steps.map((step) => (
          <li key={step.id} data-testid={`page-step-${step.id}`} data-done={step.done} className="panel-item flex min-h-14 items-center justify-between gap-3 px-4 py-2">
            <span className="min-w-0 break-words">
              <span aria-hidden="true">{step.done ? "✓ " : "○ "}</span>
              {step.title}
              <span className="sr-only">{step.done ? " (listo)" : " (pendiente)"}</span>
            </span>
            {!step.done &&
              (step.href ? (
                <Link href={step.href} aria-label={`Completar: ${step.title}`} className="ui-btn ui-btn-sm ui-btn-outline shrink-0">
                  Completar
                </Link>
              ) : (
                <button type="button" onClick={() => onGoTo(step.target!)} aria-label={`Completar: ${step.title}`} className="ui-btn ui-btn-sm ui-btn-outline shrink-0">
                  Completar
                </button>
              ))}
          </li>
        ))}
      </ul>
    </details>
  );
}
