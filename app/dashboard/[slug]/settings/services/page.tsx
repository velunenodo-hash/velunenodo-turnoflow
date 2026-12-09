"use client";

import Link from "next/link";
import { getBusinessBySlug } from "../../../../../data/businesses";
import SettingsShell from "../SettingsShell";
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
    <SettingsShell
      slug={slug}
      backHref={`/dashboard/${slug}/settings`}
      backLabel="Volver a Configuración"
      eyebrow={getBusinessBySlug(slug)?.name}
      title="Servicios"
      subtitle="Administrá precios y duración de servicios."
    >
        {!isLoaded ? (
          <ListSkeleton label="Cargando servicios..." />
        ) : services.length === 0 ? (
          <div className="panel-empty">
            <p className="font-semibold">Todavía no hay servicios cargados</p>
            <p className="mt-1 text-sm text-[var(--ui-muted)]">Cuando estén cargados, acá vas a poder cambiar precios y duración.</p>
            <Link
              href={`/dashboard/${slug}`}
              className="ui-btn ui-btn-outline ui-btn-sm mt-4"
            >
              Volver al panel
            </Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {services.map((service) => (
              <div
                key={service.id}
                className="panel-card p-5 sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="panel-title">
                      {service.name}
                    </h2>

                    <p className="mt-1 text-[var(--ui-muted)]">
                      Duración: {service.duration} minutos
                    </p>

                    <p className="font-semibold">
                      Precio: {formatPrice(service.price)}
                    </p>
                  </div>

                  <button
                      type="button"
                      onClick={() => setEditingServiceId(service.id)}
                      id={`editar-service-${service.id}`}
                      aria-label={`Editar ${service.name}`}
                      className="ui-btn ui-btn-outline ui-btn-sm shrink-0"
                      >
                      Editar
                      </button>
                </div>
                {editingServiceId === service.id && (
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      <div>
        <label htmlFor={`servicio-${service.id}-duracion`} className="text-sm font-semibold text-[var(--ui-muted)]">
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
          className="ui-field panel-field mt-2 w-full"
        />
      </div>

      <div>
        <label htmlFor={`servicio-${service.id}-precio`} className="text-sm font-semibold text-[var(--ui-muted)]">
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
          className="ui-field panel-field mt-2 w-full"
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
    className="ui-btn ui-btn-primary disabled:cursor-wait disabled:opacity-60 md:col-span-2"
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
    </SettingsShell>
  );
}