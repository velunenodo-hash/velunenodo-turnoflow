import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getAllServices, getBusinessBySlug } from "../../../data/businesses";
import { buildWhatsAppLink } from "../../../lib/whatsapp";

const availableSlots = ["Hoy 16:30", "Mañana 10:00", "Mañana 14:30"];

type PublicBusinessPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function PublicBusinessPage({
  params,
}: PublicBusinessPageProps) {
  const { slug } = await params;
  const business = getBusinessBySlug(slug);

  if (!business) {
    notFound();
  }

  const allServices = getAllServices(business);

  const featuredServices = business.featuredServiceIds.flatMap((id) => {
    const service = allServices.find((item) => item.id === id);
    const category = business.categories.find((item) =>
      item.services.some((categoryService) => categoryService.id === id),
    );

    return service && category ? [{ ...service, detail: category.name }] : [];
  });

  const whatsappLink = buildWhatsAppLink(
    business.whatsapp ?? "",
    `Hola ${business.name}, vi su página y quiero hacer una consulta.`,
  );

  return (
    <main className="min-h-screen bg-[#faf8f4] pb-28 text-[#1f1f1f] md:pb-0">
      <section className="mx-auto max-w-6xl px-5 py-6 md:px-10">
        <header className="flex items-center justify-between">
          <Link href="/" className="text-sm font-semibold tracking-tight">
            Velune Nodo
          </Link>

          <Link
            href={`/site/${slug}/services`}
            className="hidden rounded-full bg-[#1f1f1f] px-5 py-3 text-sm font-semibold text-white md:inline-block"
          >
            Reservar turno
          </Link>
        </header>

        <section className="grid gap-6 py-8 md:grid-cols-2 md:items-center md:py-12">
          <div className="order-2 md:order-1">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              <span className="rounded-full bg-[#1f1f1f] px-3 py-1 text-white">
                {business.rubro}
              </span>
              <span className="rounded-full bg-[#f0e7da] px-3 py-1">
                {business.city}
              </span>
            </p>

            <h1 className="mt-3 break-words text-4xl font-bold tracking-tight sm:text-5xl md:text-7xl">
              {business.name}
            </h1>

            <p className="mt-4 text-lg text-[#5c5c5c]">
              {business.category}
            </p>

            <p className="mt-5 max-w-xl text-base leading-8 text-[#5c5c5c]">
              {business.description}
            </p>

            <div className="mt-6 rounded-3xl bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-[#6f6457]">
                Próximos turnos disponibles
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {availableSlots.map((slot) => (
                  <span
                    key={slot}
                    className="rounded-full bg-[#f0e7da] px-4 py-2 text-sm font-semibold"
                  >
                    {slot}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-7 grid gap-3">
              <Link
                href={`/site/${slug}/services`}
                className="rounded-2xl bg-[#1f1f1f] px-6 py-4 text-center font-semibold text-white"
              >
                Ver servicios
              </Link>

              <div className={whatsappLink ? "grid gap-3 sm:grid-cols-2" : "grid gap-3"}>
                {whatsappLink && (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-2xl bg-white px-6 py-4 text-center font-semibold shadow-sm"
                  >
                    Escribinos por WhatsApp
                  </a>
                )}

                <a
                  href="#"
                  className="rounded-2xl bg-white px-6 py-4 text-center font-semibold shadow-sm"
                >
                  Instagram
                </a>
              </div>
            </div>
          </div>

          <div className="order-1 md:order-2">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[2rem] shadow-sm md:aspect-[4/5]">
              <Image
                src={business.heroImage}
                alt={business.name}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />

              <div className="absolute inset-0 bg-black/10" />

              <div className="absolute bottom-4 left-4 rounded-2xl bg-white/90 px-4 py-3 backdrop-blur">
                <p className="text-sm font-semibold">{business.badge.title}</p>
                <p className="text-xs text-[#5c5c5c]">
                  {business.badge.text}
                </p>
              </div>
            </div>
          </div>
        </section>
      </section>

      <section id="services" className="mx-auto max-w-6xl px-5 py-6 md:px-10">
        <div className="mb-5">
          <p className="text-sm uppercase tracking-[0.25em] text-[#6f6457]">
            Servicios
          </p>

          <h2 className="mt-2 text-3xl font-bold md:text-5xl">
            Elegí tu próximo turno
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {featuredServices.map((service) => (
            <article
              key={service.id}
              className="flex flex-col rounded-3xl bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold md:text-2xl">{service.name}</h3>

                  <p className="mt-2 text-sm text-[#5c5c5c]">
                    {service.detail}
                  </p>
                </div>

                <span className="shrink-0 whitespace-nowrap rounded-full bg-[#f0e7da] px-3 py-2 text-xs font-semibold">
                  {service.duration}
                </span>
              </div>

              <p className="mt-auto pt-5 text-3xl font-bold">
                ${service.price.toLocaleString("es-AR")}
              </p>

              <Link
                href={`/site/${slug}/booking?serviceId=${service.id}`}
                className="mt-5 block rounded-2xl bg-[#1f1f1f] px-5 py-3 text-center font-semibold text-white"
              >
                Reservar
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 md:px-10">
        <div className="mb-5">
          <p className="text-sm uppercase tracking-[0.25em] text-[#6f6457]">
            Galería
          </p>

          <h2 className="mt-2 text-3xl font-bold md:text-5xl">
            Trabajos recientes
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {business.gallery.map((item) => (
            <div
              key={item.title}
              className="relative aspect-square overflow-hidden rounded-3xl"
            >
              <Image
                src={item.image}
                alt={item.title}
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover"
              />

              <div className="absolute inset-0 bg-black/20" />

              <div className="absolute bottom-2 left-2 right-2 w-fit rounded-xl bg-white px-3 py-1.5 text-xs font-semibold md:bottom-3 md:left-3 md:text-sm">
                {item.title}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 md:px-10">
        <div className="mb-5">
          <p className="text-sm uppercase tracking-[0.25em] text-[#6f6457]">
            Equipo
          </p>

          <h2 className="mt-2 text-3xl font-bold md:text-5xl">
            Profesionales
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {business.staff.map((member) => (
            <article
              key={member.id}
              className="overflow-hidden rounded-[2rem] bg-white shadow-sm"
            >
              <div className="relative h-44 w-full">
                <Image
                  src={member.image}
                  alt={member.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                />
              </div>

              <div className="p-4">
                <h3 className="text-2xl font-bold">{member.name}</h3>

                <p className="mt-1 text-[#5c5c5c]">{member.role}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 md:px-10">
        <div className="rounded-[2rem] bg-[#1f1f1f] p-6 text-white md:p-8">
          <p className="text-sm uppercase tracking-[0.25em] text-[#d9cfc1]">
            Reserva online
          </p>

          <h2 className="mt-3 text-3xl font-bold md:text-4xl">
            Reservá sin esperar respuesta por WhatsApp
          </h2>

          <p className="mt-4 text-white/70">
            Elegí servicio, profesional y horario disponible desde un solo lugar.
          </p>

          <Link
            href={`/site/${slug}/services`}
            className="mt-6 block rounded-2xl bg-white px-6 py-4 text-center font-semibold text-[#1f1f1f]"
          >
            Ver servicios
          </Link>
        </div>
      </section>

      <footer className="px-5 pb-10 text-center">
        <Link href={`/ingresar?negocio=${slug}`} className="text-sm text-[#6f6457] underline">
          Soy el dueño: ingresar al panel
        </Link>
      </footer>

      {/* En el celular, el botón de reservar queda siempre a mano */}
      <div
        data-testid="book-bar"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-black/10 bg-white/95 px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden"
      >
        <Link
          href={`/site/${slug}/services`}
          className="block rounded-2xl bg-[#1f1f1f] px-6 py-4 text-center font-semibold text-white"
        >
          Reservar turno
        </Link>
      </div>
    </main>
  );
}
