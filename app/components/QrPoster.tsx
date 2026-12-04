"use client";

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { getAllServices, getBusinessBySlug } from "../../data/businesses";
import { accentFromKey } from "../../lib/accents";
import { qrDownloadedKey, writePref } from "../../lib/panelPrefs";
import { qrPath } from "../../lib/qr";
import { isSupabaseConfigured, supabase } from "../../lib/supabase";

const noSubscribe = () => () => {};

function QrCode({ link, label }: { link: string; label: string }) {
  const { size, path } = qrPath(link);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} data-link={link} shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}

// El color que el negocio guardó en "Editar mi página"; sin dato (o si la base falla) no devuelve nada.
function useSavedAccent(slug: string) {
  const [accent, setAccent] = useState<string>();

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    Promise.resolve(supabase.from("businesses").select("accent").eq("slug", slug).limit(1))
      .then(({ data }) => {
        if (active) setAccent(accentFromKey(data?.[0]?.accent)?.main);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [slug]);

  return accent;
}

// El código QR del link del negocio (o de un servicio o persona puntual) y su cartel para imprimir (A5 o A4).
export default function QrPoster({ slug, businessName, link }: { slug: string; businessName: string; link: string }) {
  const isClient = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [serviceId, setServiceId] = useState("");
  const [staffId, setStaffId] = useState("");
  const [paper, setPaper] = useState<"a5" | "a4">("a5");
  const savedAccent = useSavedAccent(slug);
  const business = getBusinessBySlug(slug);
  if (!business || !isClient) return null;

  const services = getAllServices(business);
  const service = services.find((item) => String(item.id) === serviceId);
  const staff = business.staff.filter((item) => !service || service.staffIds?.includes(item.id));
  const person = staff.find((item) => String(item.id) === staffId);

  const params = new URLSearchParams();
  if (service) params.set("servicio", String(service.id));
  if (person) params.set("profesional", String(person.id));
  const target = params.size > 0 ? `${link}/booking?${params}` : link;
  const detail = [service?.name, person && `con ${person.name}`].filter(Boolean).join(" ");
  const label = `Código QR para reservar en ${businessName}`;

  return (
    <div data-testid="qr-poster" className="panel-item mt-4 flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
      <div className="mx-auto w-48 shrink-0 overflow-hidden rounded-xl sm:mx-0">
        <QrCode link={target} label={label} />
      </div>

      <div className="theme-panel flex min-w-0 flex-1 flex-col gap-3">
        <h3 className="font-semibold">Mi código QR</h3>

        <label className="text-sm font-semibold">
          Servicio
          <select value={serviceId} onChange={(event) => setServiceId(event.target.value)} className="ui-field mt-1 w-full">
            <option value="">Todos (mi página)</option>
            {services.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>

        <label className="text-sm font-semibold">
          Profesional
          <select value={person ? staffId : ""} onChange={(event) => setStaffId(event.target.value)} className="ui-field mt-1 w-full">
            <option value="">Cualquiera</option>
            {staff.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>

        <label className="text-sm font-semibold">
          Tamaño del cartel
          <select value={paper} onChange={(event) => setPaper(event.target.value === "a4" ? "a4" : "a5")} className="ui-field mt-1 w-full">
            <option value="a5">A5 (media hoja, para el mostrador)</option>
            <option value="a4">A4 (hoja entera, para la pared o la vidriera)</option>
          </select>
        </label>

        <p data-testid="qr-link" className="select-all break-all text-sm text-[var(--ui-muted)]">{target}</p>

        <button type="button" onClick={() => {
            writePref(qrDownloadedKey(slug), "1");
            printPoster(paper);
          }} className="ui-btn ui-btn-sm ui-btn-outline">
          Imprimir cartel
        </button>
      </div>

      {createPortal(
        <div
          className="print-poster"
          data-testid="print-poster"
          aria-hidden="true"
          style={{ "--poster-accent": savedAccent ?? business.accent.main } as CSSProperties}
        >
          <span className="print-poster-initial" data-testid="poster-initial">
            {businessName.trim().charAt(0).toUpperCase()}
          </span>
          <h1>{businessName}</h1>
          <p className="print-poster-call">Reservá tu turno escaneando</p>
          {detail && <p>{detail}</p>}
          <QrCode link={target} label={label} />
          <small>{target}</small>
        </div>,
        document.body,
      )}
    </div>
  );
}

// Marca el <body> mientras se imprime, para que salga el cartel y no la agenda del día.
function printPoster(paper: "a5" | "a4") {
  document.body.dataset.print = "poster";
  document.body.dataset.paper = paper;
  window.addEventListener(
    "afterprint",
    () => {
      delete document.body.dataset.print;
      delete document.body.dataset.paper;
    },
    { once: true },
  );
  window.print();
}
