import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "../../../../components/Breadcrumbs";
import ConfirmBooking from "./ConfirmBooking";
import BookingSteps from "../BookingSteps";
import { formatDateLong } from "../../../../../lib/format";
import { getAllServices } from "../../../../../data/businesses";
import { getSiteBusiness } from "../../../../../lib/siteBusiness";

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

  const business = await getSiteBusiness(slug);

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
    <main className="min-h-screen px-5 py-8">
      <section className="mx-auto max-w-xl">
        <div className="mb-4">
          <Breadcrumbs
            items={[
              { label: business.name, href: `/site/${slug}` },
              { label: "Servicios", href: `/site/${slug}/services` },
              ...(completeBooking
                ? [
                    { label: "Reserva", href: `/site/${slug}/booking?serviceId=${selectedService.id}&staffId=${selectedStaff.id}&date=${date}&time=${time}` },
                    { label: "Confirmar" },
                  ]
                : [{ label: "Reserva incompleta" }]),
            ]}
          />
        </div>

        {completeBooking ? (
          <ConfirmBooking
            slug={slug}
            businessName={business.name}
            city={business.city}
            address={business.address}
            mapsQuery={`${business.address || business.name}, ${business.zona ?? business.city}`}
            example={business.example}
            whatsapp={business.example ? undefined : business.whatsapp}
            serviceId={selectedService.id}
            staffId={selectedStaff.id}
            serviceName={selectedService.name}
            duration={selectedService.duration}
            staffName={selectedStaff.name}
            date={date}
            dateLabel={formatDateLong(date)}
            time={time}
            staffHours={selectedStaff.workingHours}
            price={selectedService.price}
            deposit={selectedService.deposit}
          />
        ) : (
          <div className="ui-card p-6">
            <div className="mb-6">
              <BookingSteps
                current={selectedStaff ? 3 : selectedService ? 2 : 1}
                links={[`/site/${slug}/services`, selectedService ? `/site/${slug}/booking?serviceId=${selectedService.id}` : undefined]}
              />
            </div>

            <h1 className="ui-serif-title text-3xl">Reserva incompleta</h1>

            <p className="mt-2 text-[var(--ui-muted)]">
              Faltan datos para confirmar el turno. Elegí el servicio, la profesional, la fecha y la hora.
            </p>

            <Link
              href={`/site/${slug}/services`}
              className="ui-btn ui-btn-primary mt-6 w-full"
            >
              Volver a servicios
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
