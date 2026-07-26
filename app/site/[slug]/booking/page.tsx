import Link from "next/link";
import { categories } from "../../../../data/catalog";
import { business } from "../../../../data/business";

type BookingPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ serviceId?: string }>;
};

export default async function BookingPage({
  params,
  searchParams,
}: BookingPageProps) {
  const { slug } = await params;
  const { serviceId } = await searchParams;

  const selectedService = categories
    .flatMap((category) => category.services)
    .find((service) => service.id === Number(serviceId));

  const availableStaff = business.staff.filter((employee) =>
    selectedService?.staffIds?.includes(employee.id),
  );

  return (
    <main className="min-h-screen bg-[#faf8f4] px-5 py-6 text-[#1f1f1f]">
      <section className="mx-auto max-w-xl">
        <Link
          href={`/site/${slug}/services`}
          className="text-sm font-semibold"
        >
          ← Volver a servicios
        </Link>

        <div className="mt-8">
          <p className="text-sm uppercase tracking-[0.25em] text-[#867b6d]">
            Reserva
          </p>

          <h1 className="mt-2 text-4xl font-bold">
            Elegí una profesional
          </h1>

          {selectedService ? (
            <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                <div>
                    <h2 className="text-xl font-bold">
                    {selectedService.name}
                    </h2>

                    <p className="mt-2 text-sm text-[#6d6d6d]">
                    Presencial • {selectedService.duration} • Seña $
                    {selectedService.deposit.toLocaleString("es-AR")}
                    </p>
                </div>

                <p className="shrink-0 text-lg font-bold">
                    ${selectedService.price.toLocaleString("es-AR")}
                </p>
                </div>
            </div>
            ) : (
            <p className="mt-6 rounded-xl bg-red-50 p-4 text-red-700">
                No encontramos el servicio seleccionado.
            </p>
            )}
            {selectedService && (
            <div className="mt-8">
                <h2 className="text-xl font-bold">
                Profesionales disponibles
                </h2>

                <div className="mt-4 space-y-3">
                {availableStaff.length > 0 ? (
                    availableStaff.map((employee) => (
                    <button
                        key={employee.id}
                        type="button"
                        className="flex w-full items-center justify-between rounded-2xl bg-white p-5 text-left shadow-sm transition active:scale-[0.99]"
                    >
                        <div>
                        <p className="font-bold">
                            {employee.name}
                        </p>

                        <p className="mt-1 text-sm text-[#6d6d6d]">
                            Horario: {employee.workingHours.start}–{employee.workingHours.end}
                        </p>
                        </div>

                        <span className="text-xl text-[#9a9a9a]">
                        ›
                        </span>
                    </button>
                    ))
                ) : (
                    <p className="rounded-xl bg-white p-4 text-[#6d6d6d] shadow-sm">
                    No hay profesionales asignadas a este servicio.
                    </p>
                )}
                </div>
            </div>
            )}
        </div>
      </section>
    </main>
  );
}