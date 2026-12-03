"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { businessDbId } from "../../../../../lib/dbIds";
import { getExampleDashboardData } from "../../../../../lib/exampleData";
import { formatPrice } from "../../../../../lib/format";

import {
  getServicesFromSupabase,
  updateServiceInSupabase,
  withTimeout,
} from "../../../../../lib/storage";
import { ListSkeleton, Spinner } from "../../../../components/Loading";
import { logWarning } from "../../../../../lib/log";

export default function ServicesPage() {
  const { slug } = useParams<{ slug: string }>();
  const businessId = businessDbId(slug) ?? 1;
  const [services, setServices] = useState(() => getExampleDashboardData(slug).services);
  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  useEffect(() => {
  queueMicrotask(async () => {
    try {
      const servicesFromSupabase = await withTimeout(getServicesFromSupabase(businessId));

      setServices(servicesFromSupabase);
    } catch (error) {
      logWarning("No se pudieron cargar los servicios", error);
    } finally {
      setIsLoaded(true);
    }
  });
}, [businessId]);
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-8 text-white">
      <section className="mx-auto max-w-5xl">
        <Link
          href={`/dashboard/${slug}/settings`}
          className="text-sm text-emerald-300"
        >
          ← Volver a configuración
        </Link>

        <div className="mt-6">
          <h1 className="text-3xl font-bold">
            Servicios
          </h1>

          <p className="mt-2 text-slate-400">
            Administrá precios y duración de servicios.
          </p>
        </div>

        {!isLoaded ? (
          <ListSkeleton label="Cargando servicios..." className="mt-8" />
        ) : services.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-white/25 p-6 text-center">
            <p className="font-semibold">Todavía no hay servicios cargados</p>
            <p className="mt-1 text-sm text-slate-300">Cuando estén cargados, acá vas a poder cambiar precios y duración.</p>
            <Link
              href={`/dashboard/${slug}`}
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full border border-white/25 px-5 text-sm font-semibold"
            >
              Volver al panel
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-4">
            {services.map((service) => (
              <div
                key={service.id}
                className="rounded-2xl bg-slate-900 p-6"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-semibold">
                      {service.name}
                    </h2>

                    <p className="mt-2 text-slate-400">
                      Duración: {service.duration} minutos
                    </p>

                    <p className="text-emerald-300">
                      Precio: {formatPrice(service.price)}
                    </p>
                  </div>

                  <button
                      type="button"
                      onClick={() => setEditingServiceId(service.id)}
                      id={`editar-service-${service.id}`}
                      aria-label={`Editar ${service.name}`}
                      className="min-h-11 rounded-xl bg-sky-400/10 px-4 py-2 text-sm text-sky-300"
                      >
                      Editar
                      </button>
                </div>
                {editingServiceId === service.id && (
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      <div>
        <label htmlFor={`servicio-${service.id}-duracion`} className="text-sm text-slate-300">
          Duración
        </label>

        <input autoFocus id={`servicio-${service.id}-duracion`}
          type="number"
          value={service.duration}
          onChange={(event) => {
            const newDuration = Number(event.target.value);

            setServices((currentServices) =>
              currentServices.map((currentService) =>
                currentService.id === service.id
                  ? { ...currentService, duration: newDuration }
                  : currentService
              )
            );
          }}
          className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white"
        />
      </div>

      <div>
        <label htmlFor={`servicio-${service.id}-precio`} className="text-sm text-slate-300">
          Precio
        </label>

        <input id={`servicio-${service.id}-precio`}
          type="number"
          value={service.price}
          onChange={(event) => {
            const newPrice = Number(event.target.value);

            setServices((currentServices) =>
              currentServices.map((currentService) =>
                currentService.id === service.id
                  ? { ...currentService, price: newPrice }
                  : currentService
              )
            );
          }}
          className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white"
        />
      </div>

      <button
    type="button"
    disabled={isSaving}
    onClick={async () => {
      setIsSaving(true);

      try {
        await withTimeout(
          updateServiceInSupabase(service.id, service.duration, service.price)
        );
        setEditingServiceId(null);
        document.getElementById(`editar-service-${service.id}`)?.focus();
      } catch (error) {
        logWarning("No se pudo guardar el servicio", error);
      } finally {
        setIsSaving(false);
      }
    }}
    className="rounded-xl bg-emerald-400 px-4 py-3 font-semibold text-slate-950 disabled:cursor-wait disabled:opacity-60 md:col-span-2"
  >
    {isSaving && <Spinner />}
    {isSaving ? "Guardando..." : "Guardar cambios"}
  </button>
    </div>
  )}
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}