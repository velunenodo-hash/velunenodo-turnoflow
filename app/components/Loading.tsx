// Estados de carga compartidos: la pantalla nunca queda en blanco mientras se esperan los datos.

/** Rueda para los botones que están trabajando. El texto del botón dice qué está pasando. */
export function Spinner() {
  return <span aria-hidden="true" className="ui-spinner" />;
}

type LoadingProps = {
  /** Lo que escucha quien usa lector de pantalla */
  label: string;
  className?: string;
};

/** Esqueleto de una pantalla del panel: título, tarjetas y lista. */
export function PanelSkeleton({ label, className = "" }: LoadingProps) {
  return (
    <div role="status" data-testid="loading-skeleton" className={`mx-auto w-full max-w-6xl ${className}`}>
      <span className="sr-only">{label}</span>

      <div aria-hidden="true">
        <div className="ui-skeleton h-4 w-32" />
        <div className="ui-skeleton mt-3 h-9 w-64 max-w-full" />

        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
          {[1, 2, 3, 4].map((card) => (
            <div key={card} className="ui-skeleton h-28" />
          ))}
        </div>

        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((row) => (
            <div key={row} className="ui-skeleton h-24" />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Esqueleto de un formulario. */
export function FormSkeleton({ label, className = "" }: LoadingProps) {
  return (
    <div role="status" data-testid="loading-skeleton" className={`mx-auto w-full max-w-3xl ${className}`}>
      <span className="sr-only">{label}</span>

      <div aria-hidden="true">
        <div className="ui-skeleton h-9 w-56 max-w-full" />

        <div className="mt-8 space-y-6">
          {[1, 2, 3, 4].map((field) => (
            <div key={field}>
              <div className="ui-skeleton h-4 w-24" />
              <div className="ui-skeleton mt-2 h-12" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Esqueleto de una lista de tarjetas (servicios y personal en Configuración). */
export function ListSkeleton({ label, className = "" }: LoadingProps) {
  return (
    <div role="status" data-testid="loading-skeleton" className={className}>
      <span className="sr-only">{label}</span>

      <div aria-hidden="true" className="grid gap-4">
        {[1, 2, 3].map((row) => (
          <div key={row} className="ui-skeleton h-32" />
        ))}
      </div>
    </div>
  );
}

/** Esqueleto de la grilla de horarios de la reserva. */
export function SlotsSkeleton() {
  return (
    <div role="status" data-testid="slots-skeleton" className="mt-4">
      <span className="sr-only">Buscando horarios libres...</span>

      <div aria-hidden="true" className="grid grid-cols-3 gap-3">
        {Array.from({ length: 9 }, (_, index) => (
          <div key={index} className="ui-skeleton h-12 !rounded-full" />
        ))}
      </div>
    </div>
  );
}
