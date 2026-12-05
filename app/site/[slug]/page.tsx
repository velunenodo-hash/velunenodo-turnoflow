import type { Metadata } from "next";
import Link from "next/link";
import { EXAMPLE_NO_WHATSAPP, ExampleTag } from "../../components/ExampleNotice";
import DirectoryLink from "../../components/DirectoryLink";
import FavoriteButton from "../../components/FavoriteButton";
import Icon from "../../components/Icon";
import { notFound } from "next/navigation";
import { getAllServices } from "../../../data/businesses";
import { getSiteBusiness } from "../../../lib/siteBusiness";
import { isFreePlan } from "../../../lib/plans";
import { getRatings } from "../../../lib/ratings";
import { formatDateShort, formatPrice } from "../../../lib/format";
import { buildLocalBusinessJsonLd, serializeJsonLd } from "../../../lib/jsonld";
import { buildWhatsAppLink } from "../../../lib/whatsapp";
import BookBar from "./BookBar";
import DemoStories from "./DemoStories";
import BusinessInfo from "./BusinessInfo";
import Gallery from "./Gallery";
import { initials } from "./initials";
import Location from "./Location";
import NextSlot from "./NextSlot";
import BeforeAfter from "../../components/BeforeAfter";
import { getBeforeAfter } from "../../../lib/beforeAfter";
import { antesYDespuesDeEjemplo, historiasDeEjemplo, tieneDatosDeEjemplo } from "../../../lib/demo";
import { getStories } from "../../../lib/stories";
import Reviews from "./Reviews";
import ShareButton from "./ShareButton";
import ServiceIcon from "./ServiceIcon";
import SoftImage from "./SoftImage";
import StaffAvatar from "./StaffAvatar";
import { activePromo } from "../../../lib/promo";

// Se rearma cada 30 s para que un cambio del dueño se vea rápido.
export const revalidate = 30;

const SOCIAL_CLASS = "flex h-11 w-11 items-center justify-center rounded-full border border-white/60 hover:bg-black/20";

type PublicBusinessPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PublicBusinessPageProps): Promise<Metadata> {
  const business = await getSiteBusiness((await params).slug);

  if (!business) {
    return { title: "Negocio no encontrado | Velune Nodo" };
  }

  const title = `${business.name} · ${business.rubro} en ${business.city}`;
  const description = `Reservá tu turno online en ${business.name}, ${business.city}. ${business.description}`;

  return { title, description, openGraph: { title, description, type: "website", locale: "es_AR" } };
}

// Vercel informa el dominio principal del proyecto; fuera de Vercel se usa el publicado (igual que el sitemap).
const SITE_URL = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || "velunenodo-turnoflow.vercel.app"}`;

export default async function PublicBusinessPage({
  params,
}: PublicBusinessPageProps) {
  const { slug } = await params;
  const business = await getSiteBusiness(slug);

  if (!business) {
    notFound();
  }

  // Marca "Hecho con Velune Nodo" en el pie: solo plan gratis.
  const [freePlan, ratings] = await Promise.all([isFreePlan(slug), getRatings()]);

  const allServices = getAllServices(business);
  // Solo para la prueba automática (esa variable no existe en la página publicada): equipo de una persona.
  const staff =
    process.env.NEXT_PUBLIC_QA_REAL_BUSINESSES && business.description === "qa:un-profesional" ? business.staff.slice(0, 1) : business.staff;

  // Negocio de muestra con datos de ejemplo: si tiene algo real cargado, se muestra solo eso.
  const demo = tieneDatosDeEjemplo(business);
  const loadedPairs = (await getBeforeAfter([business]))[slug] ?? [];
  const realPairs = loadedPairs.filter((pair) => !pair.id.startsWith("ejemplo-"));
  const demoPairs = demo && realPairs.length === 0;
  const pairs = demoPairs ? antesYDespuesDeEjemplo(business) : loadedPairs;
  const hasRealStories = demo && ((await getStories([business]))[slug] ?? []).some((story) => !story.id.startsWith("ejemplo-"));
  const demoStories = demo && !hasRealStories ? historiasDeEjemplo(business) : [];

  const featuredServices = business.featuredServiceIds.flatMap((id) => {
    const service = allServices.find((item) => item.id === id);
    const category = business.categories.find((item) =>
      item.services.some((categoryService) => categoryService.id === id),
    );

    return service && category ? [{ ...service, detail: category.name }] : [];
  });

  // El número de un negocio de ejemplo es inventado: no se publica ni como botón ni para Google.
  const promo = activePromo(business.promo);
  const whatsapp = business.example ? undefined : business.whatsapp;
  const whatsappLink = buildWhatsAppLink(
    whatsapp ?? "",
    `Hola ${business.name}, vi su página y quiero hacer una consulta.`,
  );

  // Sin usuario cargado no hay botón: nada de links que no llevan a ningún lado.
  const instagramLink = business.instagram
    ? `https://www.instagram.com/${encodeURIComponent(business.instagram)}/`
    : null;

  // Datos para buscadores: solo lo que el negocio tiene cargado (ver lib/jsonld.ts).
  const structuredData = buildLocalBusinessJsonLd({ ...business, whatsapp, slug }, SITE_URL, instagramLink, ratings[slug]);

  return (
    <main className="min-h-screen pb-28 md:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <header className="ui-container flex items-center justify-between gap-3 py-2">
        <DirectoryLink className="flex min-h-11 items-center text-sm font-semibold tracking-tight">
          ← Velune Nodo
        </DirectoryLink>

        <div className="flex items-center gap-2">
          <FavoriteButton slug={slug} name={business.name} />
          <ShareButton slug={slug} businessName={business.name} />
        </div>
      </header>

      {/* Portada simple: banner, logo, nombre, una frase, redes y tres botones. Lo demás va debajo. */}
      <section data-testid="site-hero" className="ui-container pb-4">
        <div className="ui-accent-panel text-center">
          <div className="relative h-28 sm:h-48 md:h-60">
            <SoftImage
              src={business.heroImage}
              alt={business.name}
              fill
              loading="eager"
              fetchPriority="high"
              sizes="(max-width: 767px) 100vw, 1100px"
              className="object-cover"
            />
          </div>

          <div className="relative mx-auto flex max-w-xl flex-col items-center px-5 pb-5 sm:pb-10">
            {/* Sin logo cargado: las iniciales del negocio */}
            <span
              aria-hidden="true"
              data-testid="site-logo"
              className="ui-serif-title -mt-10 flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-[var(--biz-accent)] text-2xl text-white"
            >
              {initials(business.name)}
            </span>

            <p className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm font-semibold">
              <span className="rounded-full bg-black/30 px-3 py-0.5">{business.rubro}</span>
              <span className="rounded-full border border-white/60 px-3 py-0.5">{business.city}</span>
              {business.example && <ExampleTag />}
            </p>

            <h1 className="ui-serif-title mt-2 text-4xl break-words md:text-6xl">{business.name}</h1>

            <p className="mt-1 font-semibold">{business.category}</p>

            <NextSlot business={business} />

            {promo && (
              <p data-testid="promo" className="mt-3 inline-block max-w-full rounded-2xl bg-white px-4 py-2 font-bold text-neutral-900">
                {promo.text}
                <span className="block text-sm font-normal">Hasta el {formatDateShort(promo.until)}</span>
              </p>
            )}

            {(whatsappLink || instagramLink) && (
              <div data-testid="site-social" className="mt-3 flex justify-center gap-3">
                {whatsappLink && (
                  <a href={whatsappLink} target="_blank" rel="noopener noreferrer" aria-label="Escribinos por WhatsApp" className={SOCIAL_CLASS}>
                    <Icon name="chat" className="h-5 w-5" />
                  </a>
                )}
                {instagramLink && (
                  <a href={instagramLink} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={SOCIAL_CLASS}>
                    <Icon name="camera" className="h-5 w-5" />
                  </a>
                )}
              </div>
            )}

            <div data-testid="site-actions" className="mt-4 flex w-full flex-col gap-2.5 sm:max-w-sm">
              <Link id="reservar-principal" href={`/site/${slug}/services`} className="ui-btn ui-btn-light w-full">
                Reservar un turno
              </Link>
              <a href="#services" className="ui-btn ui-btn-on-accent w-full">
                Servicios
              </a>
              {business.address && <Location business={business} />}
            </div>

            {/* Después de los botones: una descripción larga no los empuja fuera de la pantalla. */}
            <p className="mt-4 max-w-xl leading-7 break-words">{business.description}</p>

            {business.example && (
              <p data-testid="example-no-whatsapp" className="mt-3 text-sm">
                Negocio ficticio. WhatsApp: {EXAMPLE_NO_WHATSAPP.toLowerCase()}.
              </p>
            )}
          </div>
        </div>
      </section>

      {demoStories.length > 0 && <DemoStories business={business} stories={demoStories} />}

      <section id="services" className="ui-container ui-reveal scroll-mt-4 py-10 md:py-16">
        <p className="ui-accent-eyebrow">Servicios</p>
        <h2 className="ui-serif-title mt-3 text-3xl md:text-5xl">Elegí tu próximo turno</h2>

        {allServices.length === 0 && (
          <div data-testid="no-services" className="ui-card mt-8 p-6 text-center">
            <p className="font-semibold">Pronto habrá servicios para reservar.</p>
            {whatsappLink && (
              <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-primary mt-4">
                Escribinos por WhatsApp
              </a>
            )}
          </div>
        )}

        <div className="mt-8 grid gap-4">
          {featuredServices.map((service) => (
            <article key={service.id} data-testid="featured-service" className="ui-card ui-card-hover flex flex-col p-6">
              <ServiceIcon category={service.detail} />
              <p className="mt-3 text-sm text-[var(--ui-muted)]">{service.detail}</p>
              <h3 className="ui-serif-title mt-2 text-2xl">{service.name}</h3>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
                <p className="text-3xl font-bold">{formatPrice(service.price)}</p>
                <span className="ui-accent-chip">{service.duration}</span>
              </div>

              <Link href={`/site/${slug}/booking?serviceId=${service.id}`} className="ui-btn ui-btn-soft mt-5">
                Reservar
              </Link>
            </article>
          ))}
        </div>

        {allServices.length > 0 && (
          <Link href={`/site/${slug}/services`} className="ui-btn ui-btn-outline mt-6 w-full sm:w-auto">
            Ver todos los servicios
          </Link>
        )}
      </section>

      <section className="ui-container ui-reveal py-10 md:py-16">
        <p className="ui-accent-eyebrow">Galería</p>
        <h2 className="ui-serif-title mt-3 text-3xl md:text-5xl">Trabajos recientes</h2>

        <Gallery items={business.gallery} />
      </section>

      {pairs.length > 0 && (
        <section aria-labelledby="antes-despues" className="ui-container ui-reveal py-10 md:py-16">
          <h2 id="antes-despues" className="ui-serif-title text-3xl md:text-5xl">Antes y después</h2>
          <div className="mt-8 grid justify-items-center gap-6 sm:grid-cols-2">
            {pairs.map((pair) => (
              <div key={pair.id} className="w-full max-w-[360px]">
                {demoPairs && <ExampleTag className="mb-2" />}
                <BeforeAfter pair={pair} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Con una sola persona no hay a quién elegir: la sección no aparece. */}
      {staff.length > 1 && (
        <section aria-labelledby="equipo" data-testid="team" className="ui-container ui-reveal py-10 md:py-16">
          <p className="ui-accent-eyebrow">Equipo</p>
          <h2 id="equipo" className="ui-serif-title mt-3 text-3xl md:text-5xl">Profesionales</h2>

          <div className="mt-8 grid gap-4">
            {staff.map((member) => (
              <article key={member.id} data-testid="staff-card" className="ui-card flex items-center gap-4 px-4 py-2 md:px-5">
                <StaffAvatar name={member.name} image={member.image} />

                <div className="min-w-0">
                  <h3 className="ui-serif-title text-2xl">{member.name}</h3>
                  <p className="text-sm text-[var(--ui-muted)]">{member.role}</p>
                  <p data-testid="staff-hours" className="text-sm text-[var(--ui-muted)]">
                    Atiende de {member.workingHours.start} a {member.workingHours.end}
                  </p>
                  {/* La reserva abre con esta persona ya elegida: solo falta decir qué servicio. */}
                  {allServices.some((service) => service.staffIds.includes(member.id)) && (
                    <Link href={`/site/${slug}/booking?staffId=${member.id}`} className="ui-btn ui-btn-soft ui-btn-sm mt-1">
                      Reservar con {member.name}
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <Reviews slug={slug} />

      <BusinessInfo business={business} />

      <section className="ui-container ui-reveal py-6">
        <div className="ui-accent-panel p-6 md:p-12">
          <p className="text-sm font-bold uppercase tracking-[0.18em]">Reserva online</p>

          <h2 className="ui-serif-title mt-3 max-w-2xl text-3xl md:text-4xl">
            Reservá sin esperar respuesta por WhatsApp
          </h2>

          <p className="mt-4">Elegí servicio, profesional y horario disponible desde un solo lugar.</p>

          <Link href={`/site/${slug}/services`} className="ui-btn ui-btn-light mt-6 w-full sm:w-auto">
            Ver servicios
          </Link>
        </div>
      </section>

      {(whatsappLink || instagramLink) && (
        <section aria-labelledby="contacto" data-testid="business-contact" className="ui-container ui-reveal py-6">
          <div className="ui-card flex flex-col gap-5 p-6 md:p-8">
            <div className="min-w-0">
              <p className="ui-accent-eyebrow">Contacto</p>
              <h2 id="contacto" className="ui-serif-title mt-2 text-2xl md:text-3xl">
                ¿Tenés una consulta?
              </h2>
              <p className="mt-2 text-[var(--ui-muted)]">
                {business.name} · {business.city}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              {whatsappLink && (
                <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-primary">
                  Escribinos por WhatsApp
                </a>
              )}

              {instagramLink && (
                <a href={instagramLink} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-outline">
                  Instagram
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      <footer className="px-5 pb-10 pt-4 text-center">
        <Link
          href={`/ingresar?negocio=${slug}`}
          className="inline-flex min-h-11 items-center text-sm text-[var(--ui-muted)] underline"
        >
          Soy el dueño: ingresar al panel
        </Link>
        <nav aria-label="Textos legales" className="flex justify-center gap-x-6 text-sm text-[var(--ui-muted)]">
          <Link href="/terminos" className="inline-flex min-h-11 items-center underline">
            Términos
          </Link>
          <Link href="/privacidad" className="inline-flex min-h-11 items-center underline">
            Privacidad
          </Link>
        </nav>
        {demo && (
          <p data-testid="demo-data-notice" className="mx-auto mt-2 max-w-md text-sm text-[var(--ui-muted)]">
            Datos de ejemplo: las reseñas, historias y fotos de antes y después marcadas como “Ejemplo” son ficticias.
          </p>
        )}
        {freePlan && (
          <p data-testid="made-with">
            <Link href="/para-negocios" className="inline-flex min-h-11 items-center text-xs text-[var(--ui-muted)]">
              Hecho con Velune Nodo
            </Link>
          </p>
        )}
      </footer>

      {/* En el celular, el botón de reservar aparece cuando el de arriba sale de la vista */}
      <BookBar slug={slug} anchorId="reservar-principal" />
    </main>
  );
}
