import { notFound, redirect } from "next/navigation";
import Breadcrumbs from "../../../../components/Breadcrumbs";
import ConfirmBooking from "./ConfirmBooking";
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

  // Entrada directa o link incompleto: nada de pantallas de error, se lleva al catálogo con un aviso amable.
  if (!completeBooking) redirect(`/site/${slug}/services?aviso=incompleta`);

  return (
    <main className="min-h-screen px-5 py-8">
      <section className="mx-auto max-w-xl min-[900px]:max-w-2xl">
        <div className="mb-4">
          <Breadcrumbs
            items={[
              { label: business.name, href: `/site/${slug}` },
              { label: "Servicios", href: `/site/${slug}/services` },
              { label: "Reserva", href: `/site/${slug}/booking?serviceId=${selectedService.id}&staffId=${selectedStaff.id}&date=${date}&time=${time}` },
              { label: "Confirmar" },
            ]}
          />
        </div>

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
      </section>
    </main>
  );
}
