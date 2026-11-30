import Link from "next/link";
import { notFound } from "next/navigation";
import ConfirmBooking from "./ConfirmBooking";
import BookingSteps from "../BookingSteps";
import { formatBookingDate } from "../dates";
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
          <ConfirmBooking
            slug={slug}
            businessName={business.name}
            whatsapp={business.whatsapp}
            serviceId={selectedService.id}
            staffId={selectedStaff.id}
            serviceName={selectedService.name}
            staffName={selectedStaff.name}
            date={date}
            dateLabel={formatBookingDate(date)}
            time={time}
            price={selectedService.price}
            deposit={selectedService.deposit}
          />
        ) : (
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="mb-6">
              <BookingSteps current={selectedService ? 2 : 1} />
            </div>

            <h1 className="text-2xl font-bold">Reserva incompleta</h1>

            <p className="mt-2 text-[#5c5c5c]">
              Faltan datos para confirmar el turno. Elegí el servicio, la profesional, la fecha y la hora.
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
