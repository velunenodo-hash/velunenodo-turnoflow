import Link from "next/link";

type Step = {
  id: string;
  title: string;
  help: string;
  done: boolean;
  action: string;
} & ({ href: string; onClick?: never } | { onClick: () => void; href?: never });

// Lista guiada para un negocio que recién empieza. Cada paso se tilda solo, según lo que ya hay cargado.
export default function FirstSteps({ steps }: { steps: Step[] }) {
  const done = steps.filter((step) => step.done).length;

  return (
    <section data-testid="first-steps" className="panel-card mb-4 p-4 sm:mb-6 sm:p-6">
      <h2 className="panel-title">Primeros pasos</h2>

      <p className="mt-1 text-sm text-[var(--ui-muted)]">
        {done} de {steps.length} listos
      </p>

      <ol className="mt-4 space-y-3">
        {steps.map((step) => (
          <li
            key={step.id}
            data-testid={`step-${step.id}`}
            data-done={step.done}
            className="panel-item flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 gap-3">
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${
                  step.done ? "panel-selected border-transparent" : "border-[var(--ui-border-strong)]"
                }`}
              >
                {step.done ? "✓" : ""}
              </span>

              <div className="min-w-0">
                <h3 className="break-words font-semibold">
                  {step.title}
                  <span className="sr-only">{step.done ? " (listo)" : " (pendiente)"}</span>
                </h3>
                {!step.done && <p className="mt-1 text-sm text-[var(--ui-muted)]">{step.help}</p>}
              </div>
            </div>

            {!step.done && (
              <div className="theme-panel flex shrink-0 flex-col">
                {step.href ? (
                  <Link href={step.href} className="ui-btn ui-btn-sm ui-btn-outline">
                    {step.action}
                  </Link>
                ) : (
                  <button type="button" onClick={step.onClick} className="ui-btn ui-btn-sm ui-btn-outline">
                    {step.action}
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
