import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAllServices,
  getBusinessBySlug,
} from "../../../../../data/businesses";

type ConfirmationPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    serviceId?: string;
    staffId?: string;
    date?: string;
    time?: string;
  }>;
};

export default async function ConfirmationPage({
  params,
  searchParams,
}: ConfirmationPageProps) {
  const { slug } = await params;
  const { serviceId, staffId, date, time } = await searchParams;

  const business = getBusinessBySlug(slug);

  if (!business) {
    notFound();
  }

  const selectedService = getAllServices(business).find(
    (service) => service.id === Number(serviceId),
  );

  const selectedStaff = business.staff.find(
    (employee) => employee.id === Number(staffId),
  );

  const completeBooking =
    selectedService && selectedStaff && date && time;

  return (
    <main className="min-h-screen bg-[#faf8f4] px-5 py-8 text-[#1f1f1f]">
      <section className="mx-auto max-w-xl">
        {completeBooking ? (
          <>
            <div className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#efe5d5] text-3xl">
                ✓
              </div>

              <p className="mt-6 text-sm uppercase tracking-[0.25em] text-[#867b6d]">
                Reserva confirmada
              </p>

              <h1 className="mt-2 text-4xl font-bold">
                ¡Tu turno está listo!
              </h1>

              <p className="mt-3 text-[#6d6d6d]">
                Guardá los datos de tu reserva.
              </p>
            </div>

            <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold">{selectedService.name}</h2>

              <div className="mt-5 space-y-4 text-sm">
                <div>
                  <p className="text-[#867b6d]">Profesional</p>
                  <p className="mt-1 font-semibold">{selectedStaff.name}</p>
                </div>

                <div>
                  <p className="text-[#867b6d]">Fecha</p>
                  <p className="mt-1 font-semibold">{date}</p>
                </div>

                <div>
                  <p className="text-[#867b6d]">Horario</p>
                  <p className="mt-1 font-semibold">{time}</p>
                </div>

                <div>
                  <p className="text-[#867b6d]">Precio</p>
                  <p className="mt-1 font-semibold">
                    ${selectedService.price.toLocaleString("es-AR")}
                  </p>
                </div>

                <div>
                  <p className="text-[#867b6d]">Seña</p>
                  <p className="mt-1 font-semibold">
                    ${selectedService.deposit.toLocaleString("es-AR")}
                  </p>
                </div>
              </div>
            </div>

            <Link
              href={`/site/${slug}`}
              className="mt-6 block w-full rounded-xl bg-[#1f1f1f] px-4 py-3 text-center font-semibold text-white"
            >
              Volver al negocio
            </Link>
          </>
        ) : (
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <h1 className="text-2xl font-bold">Reserva incompleta</h1>

            <p className="mt-2 text-[#6d6d6d]">
              Faltan datos para confirmar el turno.
            </p>

            <Link
              href={`/site/${slug}/services`}
              className="mt-6 block rounded-xl bg-[#1f1f1f] px-4 py-3 text-center font-semibold text-white"
            >
              Volver a servicios
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}