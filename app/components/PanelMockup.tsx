// Maqueta ilustrada del panel de un negocio, dibujada con HTML y CSS.
// No usa capturas ni datos reales, y sus "botones" son dibujos: no se pueden tocar.

const appointments = [
  { time: "10:00", name: "Ana", service: "Semipermanente", status: "Confirmado" },
  { time: "11:30", name: "Carla", service: "Limpieza facial", status: "Pendiente" },
  { time: "15:00", name: "Julieta", service: "Perfilado de cejas", status: "Confirmado" },
];

// Un punto por turno, de lunes a domingo
const week = [
  { day: "Lu", dots: 2 },
  { day: "Ma", dots: 3 },
  { day: "Mi", dots: 1 },
  { day: "Ju", dots: 3 },
  { day: "Vi", dots: 4 },
  { day: "Sá", dots: 2 },
  { day: "Do", dots: 0 },
];

export default function PanelMockup({ detailed = false }: { detailed?: boolean }) {
  return (
    <figure className="w-full">
      <div className="ui-card-glass p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[var(--ui-muted)]">Tu panel</p>
            <p className="text-lg font-bold">Turnos de hoy</p>
          </div>
          <span className="rounded-full border border-[var(--ui-border-strong)] bg-white/10 px-3 py-1.5 text-xs font-semibold">
            + Nuevo turno
          </span>
        </div>

        {detailed && (
          <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-2">
            {week.map((item, index) => (
              <div
                key={item.day}
                className={`flex flex-col items-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                  index === 1 ? "border-[var(--ui-accent)] bg-white/10" : "border-[var(--ui-border)]"
                }`}
              >
                <span>{item.day}</span>
                <span className="flex min-h-9 flex-col items-center gap-1">
                  {Array.from({ length: item.dots }, (_, dot) => (
                    <span key={dot} className="h-1.5 w-1.5 rounded-full bg-[var(--ui-accent)]" />
                  ))}
                </span>
              </div>
            ))}
          </div>
        )}

        <ul className="mt-4 space-y-2">
          {appointments.map((item) => (
            <li key={item.time} className="rounded-2xl border border-[var(--ui-border)] bg-black/20 p-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold tabular-nums">{item.time}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{item.name}</p>
                  <p className="text-xs text-[var(--ui-muted)]">{item.service}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    item.status === "Pendiente"
                      ? "bg-amber-300/15 text-amber-200"
                      : "bg-emerald-300/15 text-emerald-200"
                  }`}
                >
                  {item.status}
                </span>
              </div>

              {detailed && item.status === "Pendiente" && (
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-white px-3 py-1.5 text-slate-900">Confirmar</span>
                  <span className="rounded-full border border-emerald-300/50 px-3 py-1.5 text-emerald-200">
                    Avisar por WhatsApp
                  </span>
                </div>
              )}
            </li>
          ))}
        </ul>

        {detailed && (
          <div className="mt-3 rounded-2xl border border-dashed border-[var(--ui-border-strong)] p-3">
            <p className="text-sm font-semibold">Recordatorios para mañana</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[var(--ui-muted)]">09:30 · Marina · Pedicuría</span>
              <span className="rounded-full border border-emerald-300/50 px-3 py-1.5 font-semibold text-emerald-200">
                Recordar por WhatsApp
              </span>
            </div>
          </div>
        )}
      </div>

      <figcaption className="mt-3 text-center text-xs text-[var(--ui-muted)]">
        Ilustración del panel con datos de ejemplo
      </figcaption>
    </figure>
  );
}
