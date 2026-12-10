"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getBusinessBySlug } from "../../../../data/businesses";
import { RUBROS_DEL_ASISTENTE, serviciosSugeridos, type ServicioSugerido } from "../../../../data/serviciosSugeridos";
import { businessDbId } from "../../../../lib/dbIds";
import { formatPrice } from "../../../../lib/format";
import { logWarning } from "../../../../lib/log";
import { writePref, sharedKey } from "../../../../lib/panelPrefs";
import { hasControlChars, hasMarkup } from "../../../../lib/validation";
import { normalizeArPhone } from "../../../../lib/whatsapp";
import ShareCard from "../../../components/ShareCard";
import { rememberedTabs } from "../../../components/panelTabs";
import { ListSkeleton, Spinner } from "../../../components/Loading";
import SettingsShell, { SETTINGS_CARD, SETTINGS_FIELD, SETTINGS_LABEL } from "../settings/SettingsShell";
import { crearHorario, crearServicios, guardarNombreYRubro, guardarWhatsApp, leerNegocio, type EstadoDelNegocio } from "./acciones";
import { armadoVistoKey, guardarProgreso, leerProgreso } from "./progreso";

const PASOS = ["Tu negocio", "Servicios", "Horarios", "Foto y WhatsApp", "Tu link"] as const;
const MAX_NOMBRE = 60;

// Los números de ejemplo (0000-000X) son de relleno: no cuentan como WhatsApp cargado.
const whatsappReal = (phone: string | null | undefined) => Boolean(phone?.trim()) && !/0000-?000\d$/.test((phone ?? "").replace(/\s/g, ""));
const textoMalo = (value: string) => hasMarkup(value) || hasControlChars(value);

function errorDeServicio(servicio: ServicioSugerido): string | null {
  const nombre = servicio.name.trim();
  if (!nombre) return "Poné un nombre.";
  if (nombre.length > MAX_NOMBRE || textoMalo(nombre)) return `El nombre puede tener hasta ${MAX_NOMBRE} letras, sin < ni >.`;
  if (!Number.isInteger(servicio.duration) || servicio.duration < 5 || servicio.duration > 600) return "La duración va de 5 a 600 minutos.";
  if (!Number.isFinite(servicio.price) || servicio.price < 0 || servicio.price > 10_000_000) return "Revisá el precio.";
  return null;
}

// Qué pasos ya están hechos según lo que hay en la base: el asistente no vuelve a pedirlos.
function pasosHechos(estado: EstadoDelNegocio, nombre: string, rubro: string) {
  return {
    1: Boolean(nombre.trim() && rubro.trim()),
    2: estado.services.length > 0,
    3: estado.staff.some((member) => member.workingHours.start && member.workingHours.end),
    4: whatsappReal(estado.whatsapp),
  } as Record<number, boolean>;
}

export default function Asistente({ slug, siteOrigin }: { slug: string; siteOrigin?: string }) {
  const site = getBusinessBySlug(slug);
  const businessId = businessDbId(slug) ?? 0;
  const [estado, setEstado] = useState<EstadoDelNegocio | null>(null);
  const [loadError, setLoadError] = useState(false);
  // Modo ejemplo: sin base, el asistente se recorre igual con un negocio vacío y no guarda nada.
  const [ejemplo, setEjemplo] = useState(false);
  const [paso, setPaso] = useState(1);
  const [nombre, setNombre] = useState("");
  const [rubro, setRubro] = useState("");
  const [borrador, setBorrador] = useState<ServicioSugerido[]>([]);
  const [rubroDelBorrador, setRubroDelBorrador] = useState("");
  const [quien, setQuien] = useState("");
  const [desde, setDesde] = useState("09:00");
  const [hasta, setHasta] = useState("18:00");
  const [whatsapp, setWhatsapp] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setLoadError(false);
    setEjemplo(false);
    try {
      const leido = await leerNegocio(businessId);
      const nombreInicial = leido.name?.trim() || site?.name || "";
      const rubroInicial = leido.rubro?.trim() || site?.rubro || "";
      setEstado(leido);
      setNombre(nombreInicial);
      setRubro(rubroInicial);
      setWhatsapp(whatsappReal(leido.whatsapp) ? leido.whatsapp! : whatsappReal(site?.whatsapp) ? (site?.whatsapp ?? "") : "");
      const guardado = leerProgreso(slug);
      if (guardado?.borrador?.length) {
        setBorrador(guardado.borrador);
        setRubroDelBorrador(guardado.rubroDelBorrador ?? rubroInicial);
      }
      const hechos = pasosHechos(leido, nombreInicial, rubroInicial);
      const primeroQueFalta = [1, 2, 3, 4].find((n) => !hechos[n]) ?? 5;
      // Retoma donde quedó; si no había empezado (o ya había terminado), el primer paso que le falta.
      setPaso(guardado && !guardado.terminado ? Math.min(Math.max(1, guardado.paso), 5) : primeroQueFalta);
    } catch (problem) {
      logWarning("No se pudo leer el negocio para el asistente", problem);
      setLoadError(true);
    }
  }, [businessId, site, slug]);

  useEffect(() => {
    writePref(armadoVistoKey(slug), "1");
    queueMicrotask(() => void cargar());
  }, [cargar, slug]);

  // Cada cambio de paso (y lo que va armando en Servicios) queda guardado para retomar después.
  useEffect(() => {
    if (!estado || ejemplo) return;
    guardarProgreso(slug, { paso, borrador, rubroDelBorrador, terminado: false });
  }, [estado, ejemplo, paso, borrador, rubroDelBorrador, slug]);

  // Al llegar al paso 2 sin servicios, propone los del rubro (si el borrador era de otro rubro, se cambia).
  useEffect(() => {
    if (paso !== 2 || !estado || estado.services.length > 0) return;
    if (borrador.length > 0 && rubroDelBorrador === rubro) return;
    queueMicrotask(() => {
      setBorrador(serviciosSugeridos(rubro));
      setRubroDelBorrador(rubro);
    });
  }, [paso, estado, borrador.length, rubroDelBorrador, rubro]);

  function ir(n: number) {
    setError(null);
    setPaso(n);
    window.scrollTo({ top: 0 });
  }

  function recorrerDeMuestra() {
    setEjemplo(true);
    setLoadError(false);
    setEstado({ name: site?.name ?? "", rubro: site?.rubro ?? "", whatsapp: null, services: [], staff: [] });
    setNombre(site?.name ?? "");
    setRubro(site?.rubro ?? "");
    setWhatsapp("");
    setBorrador([]);
    setPaso(1);
  }

  async function guardar(accion: () => Promise<void>, siguiente: number) {
    // De muestra no se guarda nada: solo se avanza.
    if (ejemplo) return ir(siguiente);
    setSaving(true);
    setError(null);
    try {
      await accion();
      const leido = await leerNegocio(businessId);
      setEstado(leido);
      ir(siguiente);
    } catch (problem) {
      logWarning("El asistente no pudo guardar", problem);
      setError("No se pudo guardar. Revisá la conexión y probá de nuevo: lo que escribiste sigue acá.");
    } finally {
      setSaving(false);
    }
  }

  function siguientePaso1() {
    const limpio = nombre.trim();
    if (!limpio || limpio.length > MAX_NOMBRE || textoMalo(limpio)) {
      setError(`Escribí el nombre del negocio (hasta ${MAX_NOMBRE} letras, sin < ni >).`);
      return;
    }
    if (!rubro) {
      setError("Elegí un rubro.");
      return;
    }
    if (limpio === estado?.name && rubro === estado?.rubro) return ir(2);
    void guardar(() => guardarNombreYRubro(businessId, limpio, rubro), 2);
  }

  function siguientePaso2() {
    if (!estado || estado.services.length > 0) return ir(3);
    if (borrador.length === 0) {
      setError("Dejá al menos un servicio: es lo que tus clientes van a reservar.");
      return;
    }
    const problema = borrador.map(errorDeServicio).find(Boolean);
    if (problema) {
      setError(problema);
      return;
    }
    void guardar(async () => {
      await crearServicios(businessId, borrador.map((s) => ({ name: s.name.trim(), duration: s.duration, price: s.price })));
      setBorrador([]);
    }, 3);
  }

  function siguientePaso3() {
    if (pasosHechos(estado!, nombre, rubro)[3]) return ir(4);
    const persona = quien.trim();
    if (!persona || persona.length > MAX_NOMBRE || textoMalo(persona)) {
      setError("Escribí quién atiende (tu nombre, por ejemplo).");
      return;
    }
    if (!desde || !hasta || hasta <= desde) {
      setError("La hora de cierre tiene que ser después de la de apertura.");
      return;
    }
    void guardar(() => crearHorario(businessId, persona, desde, hasta), 4);
  }

  function siguientePaso4() {
    const numero = whatsapp.trim();
    if (!numero) return ir(5);
    if (!/^\+?[0-9 ()-]{8,25}$/.test(numero) || !normalizeArPhone(numero)) {
      setError("Escribí un número de WhatsApp con el código de área, por ejemplo 11 5555-0000.");
      return;
    }
    if (numero === estado?.whatsapp) return ir(5);
    void guardar(() => guardarWhatsApp(businessId, numero), 5);
  }

  function cambiarServicio(index: number, cambios: Partial<ServicioSugerido>) {
    setBorrador((actual) => actual.map((s, i) => (i === index ? { ...s, ...cambios } : s)));
  }

  const hechos = estado ? pasosHechos(estado, nombre, rubro) : {};

  const botones = (onNext: () => void, label = "Guardar y seguir") => (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      {paso > 1 && (
        <button type="button" onClick={() => ir(paso - 1)} className="ui-btn ui-btn-outline">
          Atrás
        </button>
      )}
      <button type="button" data-testid="armar-siguiente" onClick={onNext} disabled={saving} className="ui-btn ui-btn-primary disabled:cursor-wait disabled:opacity-60">
        {saving && <Spinner />}
        {saving ? "Guardando..." : label}
      </button>
    </div>
  );

  const yaCargado = (texto: string) => (
    <p data-testid="armar-ya-cargado" className="panel-item mt-4 p-4 text-sm">
      <span aria-hidden="true">✓ </span>
      {texto}
    </p>
  );

  return (
    <SettingsShell
      slug={slug}
      backHref={`/dashboard/${slug}`}
      backLabel="Salir y seguir después"
      eyebrow={nombre || site?.name}
      title="Armá tu negocio"
      subtitle="Cinco pasos cortos y tu página queda lista para recibir turnos."
      narrow
    >
      {ejemplo && (
        <p data-testid="armar-ejemplo" role="status" className="panel-item mb-4 p-3 text-sm">
          <strong>Modo ejemplo:</strong> el asistente es solo de muestra y no guarda nada.{" "}
          <button type="button" onClick={() => void cargar()} className="font-semibold underline">
            Reintentar con mis datos
          </button>
        </p>
      )}
      {loadError ? (
        <div role="alert" data-testid="armar-sin-datos" className="panel-empty">
          <p className="font-semibold">Modo ejemplo: no pudimos leer los datos de tu negocio</p>
          <p className="mt-1 text-sm text-[var(--ui-muted)]">
            Podés recorrer el asistente de muestra (no se guarda nada) o revisar la conexión y probar de nuevo.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" data-testid="armar-recorrer" onClick={recorrerDeMuestra} className="ui-btn ui-btn-primary ui-btn-sm">
              Recorrerlo de muestra
            </button>
            <button type="button" onClick={() => void cargar()} className="ui-btn ui-btn-outline ui-btn-sm">
              Reintentar
            </button>
          </div>
        </div>
      ) : !estado ? (
        <ListSkeleton label="Cargando tu negocio..." />
      ) : (
        <div data-testid="armar" data-paso={paso}>
          <div className="mb-5">
            <p className="text-sm font-semibold">
              Paso {paso} de 5 · {PASOS[paso - 1]}
            </p>
            <div
              role="progressbar"
              aria-label="Avance del armado"
              aria-valuemin={1}
              aria-valuemax={5}
              aria-valuenow={paso}
              className="mt-2 grid grid-cols-5 gap-1.5"
            >
              {PASOS.map((titulo, i) => (
                <span
                  key={titulo}
                  title={titulo}
                  className={`h-2 rounded-full ${i < paso ? "bg-[var(--ui-accent)]" : "bg-[var(--ui-border-strong)]"}`}
                />
              ))}
            </div>
          </div>

          <section className={SETTINGS_CARD} aria-labelledby="armar-titulo">
            {paso === 1 && (
              <>
                <h2 id="armar-titulo" className="panel-title">¿Cómo se llama tu negocio?</h2>
                <label htmlFor="armar-nombre" className={`mt-4 block ${SETTINGS_LABEL}`}>Nombre</label>
                <input id="armar-nombre" value={nombre} maxLength={MAX_NOMBRE} onChange={(e) => setNombre(e.target.value)} className={SETTINGS_FIELD} />
                <label htmlFor="armar-rubro" className={`mt-4 block ${SETTINGS_LABEL}`}>Rubro</label>
                <select id="armar-rubro" value={rubro} onChange={(e) => setRubro(e.target.value)} className={SETTINGS_FIELD}>
                  <option value="">Elegí uno</option>
                  {rubro && !(RUBROS_DEL_ASISTENTE as readonly string[]).includes(rubro) && <option value={rubro}>{rubro}</option>}
                  {RUBROS_DEL_ASISTENTE.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <p className="mt-2 text-sm text-[var(--ui-muted)]">Con el rubro te sugerimos servicios en el paso siguiente.</p>
                {botones(siguientePaso1)}
              </>
            )}

            {paso === 2 && (
              <>
                <h2 id="armar-titulo" className="panel-title">Tus servicios</h2>
                {hechos[2] ? (
                  <>
                    {yaCargado(`Ya tenés ${estado.services.length === 1 ? "1 servicio cargado" : `${estado.services.length} servicios cargados`}.`)}
                    <ul className="mt-3 space-y-1 text-sm">
                      {estado.services.map((s) => (
                        <li key={s.id}>{s.name} · {s.duration} min · {formatPrice(s.price)}</li>
                      ))}
                    </ul>
                    <Link href={`/dashboard/${slug}/settings/services`} className="mt-3 inline-block text-sm font-semibold underline">Cambiar precios o duración</Link>
                    {botones(siguientePaso2, "Siguiente")}
                  </>
                ) : (
                  <>
                    <p className="mt-1 text-sm text-[var(--ui-muted)]">
                      Te sugerimos estos para {rubro || "tu rubro"}. Cambiá el nombre, el precio o la duración, o borrá los que no hacés.
                    </p>
                    <ul className="mt-4 space-y-3">
                      {borrador.map((s, i) => (
                        <li key={i} data-testid="armar-servicio" className="panel-item p-3">
                          <label htmlFor={`armar-servicio-${i}`} className="sr-only">Nombre del servicio {i + 1}</label>
                          <input id={`armar-servicio-${i}`} value={s.name} maxLength={MAX_NOMBRE} placeholder="Nombre del servicio" onChange={(e) => cambiarServicio(i, { name: e.target.value })} className={`${SETTINGS_FIELD} !mt-0`} />
                          <div className="mt-2 grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                            <label className="text-xs font-semibold text-[var(--ui-muted)]">
                              Precio ($)
                              <input type="number" inputMode="numeric" min={0} value={s.price} onChange={(e) => cambiarServicio(i, { price: Number(e.target.value) })} className={`${SETTINGS_FIELD} !mt-1`} />
                            </label>
                            <label className="text-xs font-semibold text-[var(--ui-muted)]">
                              Minutos
                              <input type="number" inputMode="numeric" min={5} step={5} value={s.duration} onChange={(e) => cambiarServicio(i, { duration: Number(e.target.value) })} className={`${SETTINGS_FIELD} !mt-1`} />
                            </label>
                            <button type="button" aria-label={`Borrar ${s.name || `servicio ${i + 1}`}`} onClick={() => setBorrador((actual) => actual.filter((_, j) => j !== i))} className="ui-btn ui-btn-outline ui-btn-sm min-h-11">
                              Borrar
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <button type="button" onClick={() => setBorrador((actual) => [...actual, { name: "", duration: 60, price: 0 }])} className="ui-btn ui-btn-outline ui-btn-sm mt-3">
                      + Agregar otro servicio
                    </button>
                    {botones(siguientePaso2)}
                  </>
                )}
              </>
            )}

            {paso === 3 && (
              <>
                <h2 id="armar-titulo" className="panel-title">¿En qué horario atendés?</h2>
                {hechos[3] ? (
                  <>
                    {yaCargado("Ya tenés los horarios cargados.")}
                    <ul className="mt-3 space-y-1 text-sm">
                      {estado.staff.map((m) => (
                        <li key={m.id}>{m.name}: {m.workingHours.start} a {m.workingHours.end}</li>
                      ))}
                    </ul>
                    <Link href={`/dashboard/${slug}/settings/staff`} className="mt-3 inline-block text-sm font-semibold underline">Cambiar horarios</Link>
                    {botones(siguientePaso3, "Siguiente")}
                  </>
                ) : (
                  <>
                    <label htmlFor="armar-quien" className={`mt-4 block ${SETTINGS_LABEL}`}>¿Quién atiende?</label>
                    <input id="armar-quien" value={quien} maxLength={MAX_NOMBRE} placeholder="Tu nombre" onChange={(e) => setQuien(e.target.value)} className={SETTINGS_FIELD} />
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="armar-desde" className={SETTINGS_LABEL}>Abre</label>
                        <input id="armar-desde" type="time" value={desde} onChange={(e) => setDesde(e.target.value)} className={SETTINGS_FIELD} />
                      </div>
                      <div>
                        <label htmlFor="armar-hasta" className={SETTINGS_LABEL}>Cierra</label>
                        <input id="armar-hasta" type="time" value={hasta} onChange={(e) => setHasta(e.target.value)} className={SETTINGS_FIELD} />
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-[var(--ui-muted)]">Si atienden más personas, las sumás después en Configuración → Personal.</p>
                    {botones(siguientePaso3)}
                  </>
                )}
              </>
            )}

            {paso === 4 && (
              <>
                <h2 id="armar-titulo" className="panel-title">Foto y WhatsApp</h2>
                <label htmlFor="armar-whatsapp" className={`mt-4 block ${SETTINGS_LABEL}`}>WhatsApp del negocio</label>
                <input id="armar-whatsapp" type="tel" inputMode="tel" value={whatsapp} placeholder="11 5555-0000" onChange={(e) => setWhatsapp(e.target.value)} className={SETTINGS_FIELD} />
                <p className="mt-2 text-sm text-[var(--ui-muted)]">Para que tus clientes te escriban con un toque. Si preferís, lo cargás después.</p>
                <div className="panel-item mt-4 p-4 text-sm">
                  <p className="font-semibold">Una foto de tu trabajo o tu logo</p>
                  <p className="mt-1 text-[var(--ui-muted)]">Se sube desde Mi página y aparece en tu sitio. Tu avance queda guardado.</p>
                  <Link
                    href={`/dashboard/${slug}`}
                    onClick={() => rememberedTabs.set(slug, "business")}
                    className="ui-btn ui-btn-outline ui-btn-sm mt-3"
                  >
                    Subir una foto
                  </Link>
                </div>
                {botones(siguientePaso4, whatsapp.trim() ? "Guardar y seguir" : "Seguir sin WhatsApp")}
              </>
            )}

            {paso === 5 && (
              <>
                <h2 id="armar-titulo" className="panel-title">¡Listo! Este es tu link</h2>
                <p className="mt-1 text-sm text-[var(--ui-muted)]">Compartilo en Instagram y por WhatsApp: desde ahí tus clientes reservan solos.</p>
                <div className="mt-4">
                  <ShareCard slug={slug} businessName={nombre || site?.name || "mi negocio"} siteOrigin={siteOrigin} onShared={() => writePref(sharedKey(slug), "1")} />
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button type="button" onClick={() => ir(4)} className="ui-btn ui-btn-outline">Atrás</button>
                  <Link href={`/site/${slug}`} className="ui-btn ui-btn-outline">Ver mi página</Link>
                  <Link
                    href={`/dashboard/${slug}`}
                    data-testid="armar-terminar"
                    onClick={() => !ejemplo && guardarProgreso(slug, { paso: 5, terminado: true })}
                    className="ui-btn ui-btn-primary"
                  >
                    Ir al panel
                  </Link>
                </div>
              </>
            )}

            {error && (
              <p role="alert" className="mt-4 text-sm font-semibold text-red-400">{error}</p>
            )}
          </section>
        </div>
      )}
    </SettingsShell>
  );
}
