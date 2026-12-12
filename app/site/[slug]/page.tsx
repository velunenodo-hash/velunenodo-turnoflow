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
import { formatDateNumeric } from "../../../lib/format";
import { buildLocalBusinessJsonLd, serializeJsonLd } from "../../../lib/jsonld";
import { buildWhatsAppLink } from "../../../lib/whatsapp";
import BookBar from "./BookBar";
import DemoStories from "./DemoStories";
import BusinessInfo from "./BusinessInfo";
import Gallery from "./Gallery";
import { initials } from "./initials";
import Location from "./Location";
import NextSlot from "./NextSlot";
import { getBeforeAfter } from "../../../lib/beforeAfter";
import { antesYDespuesDeEjemplo, historiasDeEjemplo, tieneDatosDeEjemplo } from "../../../lib/demo";
import { getStories } from "../../../lib/stories";
import Reviews from "./Reviews";
import RepeatBooking from "./RepeatBooking";
import ServiceList from "./ServiceList";
import SiteTabs, { type SiteTab } from "./SiteTabs";
import WorkCarousel from "./WorkCarousel";
import { businessDbId } from "../../../lib/dbIds";
import ShareButton from "./ShareButton";
import SoftImage from "./SoftImage";
import { activePromo } from "../../../lib/promo";

import { NOMBRE_PLATAFORMA } from "../../../lib/marca";
// Se rearma cada 30 s para que un cambio del dueño se vea rápido.
export const revalidate = 30;

const SOCIAL_CLASS = "flex h-11 w-11 items-center justify-center rounded-full border border-white/60 hover:bg-black/20";

type PublicBusinessPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PublicBusinessPageProps): Promise<Metadata> {
  const business = await getSiteBusiness((await params).slug);

  if (!business) {
    return { title: `Negocio no encontrado | ${NOMBRE_PLATAFORMA}` };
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

  const tabs: SiteTab[] = [];
  if (pairs.length > 0 || business.gallery.length > 0) {
    tabs.push({
      key: "trabajos",
      label: "Trabajos",
      content: (
        <div data-testid="tab-trabajos" className="space-y-5">
          {pairs.length > 0 && <WorkCarousel pairs={pairs} example={demoPairs} />}
          {business.gallery.length > 0 && (
            <div>
              <h3 className="ui-serif-title mb-2 flex flex-wrap items-center gap-2 text-xl">
                Fotos de trabajos
                {demo && <ExampleTag />}
              </h3>
              <Gallery items={business.gallery} slug={slug} />
            </div>
          )}
        </div>
      ),
    });
  }
  if (businessDbId(slug) !== undefined) tabs.push({ key: "resenas", label: "Reseñas", content: <Reviews slug={slug} /> });
  // Con una sola persona no hay a quién elegir: la pestaña no aparece.
  if (staff.length > 1) {
    tabs.push({
      key: "equipo",
      label: "Equipo",
      content: (
        <ul data-testid="team" className="flex flex-wrap gap-2">
          {staff.map((member) =>
            allServices.some((service) => service.staffIds.includes(member.id)) ? (
              <li key={member.id} data-testid="staff-card">
                {/* La reserva abre con esta persona ya elegida: solo falta decir qué servicio. */}
                <Link href={`/site/${slug}/booking?staffId=${member.id}`} className="ui-btn ui-btn-soft ui-btn-sm">
                  Reservar con {member.name}
                </Link>
              </li>
            ) : null,
          )}
        </ul>
      ),
    });
  }
  tabs.push({
    key: "info",
    label: "Info",
    content: (
      <div className="space-y-5">
        <p className="leading-7 break-words">{business.description}</p>
        <BusinessInfo business={business} />
      </div>
    ),
  });

  // Sin logo cargado: las iniciales del negocio
  const logo = (
    <span
      aria-hidden="true"
      data-testid="site-logo"
      className="ui-serif-title flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-[3px] border-white bg-[var(--biz-accent)] text-xl text-white"
    >
      {initials(business.name)}
    </span>
  );

  return (
    <main data-site-home className="min-h-screen pb-28 md:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <header className="ui-container flex items-center justify-between gap-3 py-1">
        <DirectoryLink className="flex min-h-11 items-center text-sm font-semibold tracking-tight">
          ← {NOMBRE_PLATAFORMA}
        </DirectoryLink>

        <div className="flex items-center gap-2">
          <FavoriteButton slug={slug} name={business.name} />
          <ShareButton slug={slug} businessName={business.name} />
        </div>
      </header>

      {/* Encabezado compacto: logo, nombre, rubro, barrio y próximo turno. Enseguida, los servicios. */}
      <section data-testid="site-hero" className="ui-container pb-3">
        <div className="ui-accent-panel">
          {/* Con foto: la portada se ve (~160 px) y el logo, el nombre y el rubro van sobre ella, con un
              degradado oscuro abajo para que el texto se lea. Sin foto: el degradado del negocio, como antes. */}
          {business.heroImage ? (
            <div data-testid="site-cover" className="relative h-40 md:h-48">
              <SoftImage
                src={business.heroImage}
                alt={business.name}
                fill
                loading="eager"
                fetchPriority="high"
                sizes="(max-width: 767px) 100vw, 1100px"
                className="object-cover"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 px-4 pb-3 text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.6)]">
                {logo}
                <div className="min-w-0">
                  <h1 className="ui-serif-title pb-0.5 text-2xl leading-tight break-words md:text-3xl">{business.name}</h1>
                  <p className="text-sm font-semibold">{business.category}</p>
                </div>
              </div>
            </div>
          ) : null}

          <div className="relative px-4 pb-3">
            {!business.heroImage && (
              <>
                <div className="flex items-end gap-3 pt-4">
                  {logo}
                  <h1 className="ui-serif-title min-w-0 pb-0.5 text-2xl leading-tight break-words md:text-4xl">{business.name}</h1>
                </div>
                <p className="mt-1 text-sm font-semibold">{business.category}</p>
              </>
            )}

            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold">
              <span className="rounded-full bg-black/30 px-3 py-0.5">{business.rubro}</span>
              <span className="rounded-full border border-white/60 px-3 py-0.5">{business.city}</span>
              {business.example && <ExampleTag />}
            </p>

            <NextSlot business={business} />

            {promo && (
              <p data-testid="promo" className="max-w-full rounded-xl bg-white px-3 py-1.5 text-sm font-bold text-neutral-900">
                {promo.text}
                <span className="font-normal"> · hasta el {formatDateNumeric(promo.until)}</span>
              </p>
            )}

            {(whatsappLink || instagramLink || business.address) && (
              <div data-testid="site-actions" className="mt-2 flex flex-wrap items-center gap-2">
                {whatsappLink && (
                  <a data-testid="site-social" href={whatsappLink} target="_blank" rel="noopener noreferrer" aria-label="Escribinos por WhatsApp" className={SOCIAL_CLASS}>
                    <Icon name="chat" className="h-5 w-5" />
                  </a>
                )}
                {instagramLink && (
                  <a href={instagramLink} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={SOCIAL_CLASS}>
                    <Icon name="camera" className="h-5 w-5" />
                  </a>
                )}
                {business.address && <Location business={business} />}
              </div>
            )}

            {/* En computadora (dos columnas) el botón queda a mano en la columna fija; en el celular está la barra de abajo. */}
            {allServices.length > 0 && (
              <Link
                href={`/site/${slug}/services`}
                data-testid="site-hero-book"
                className="ui-btn mt-3 hidden w-full bg-white font-bold text-neutral-900 hover:bg-white/90 min-[900px]:flex"
              >
                Reservar turno
              </Link>
            )}

            {business.example && (
              <p data-testid="example-no-whatsapp" className="mt-2 text-sm">
                Negocio ficticio. WhatsApp: {EXAMPLE_NO_WHATSAPP.toLowerCase()}.
              </p>
            )}
          </div>
        </div>
      </section>

      {demoStories.length > 0 && <DemoStories business={business} stories={demoStories} />}

      <section id="services" className="ui-container scroll-mt-4 pb-6">
        <RepeatBooking slug={slug} serviceIds={allServices.map((service) => service.id)} staffIds={staff.map((member) => member.id)} />
        <h2 className="ui-serif-title mb-2 text-xl">Elegí tu turno</h2>

        {allServices.length === 0 ? (
          <div data-testid="no-services" className="ui-card p-6 text-center">
            <p className="font-semibold">Pronto habrá servicios para reservar.</p>
            {whatsappLink && (
              <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-primary mt-4">
                Escribinos por WhatsApp
              </a>
            )}
          </div>
        ) : (
          <ServiceList slug={slug} categories={business.categories.filter((category) => category.services.length > 0)} staff={staff} />
        )}
      </section>

      {/* Zona 2: lo demás, debajo y sin molestar */}
      <section aria-labelledby="mas-info" data-testid="more-info" className="ui-container ui-reveal pb-6">
        <h2 id="mas-info" className="ui-serif-title mb-1 text-xl">Más información</h2>
        <SiteTabs tabs={tabs} />
      </section>

      {(whatsappLink || instagramLink) && (
        <section aria-labelledby="contacto" data-testid="business-contact" className="ui-container ui-reveal pb-4">
          <div className="ui-card flex flex-col gap-3 p-4">
            <h2 id="contacto" className="ui-serif-title text-lg">
              ¿Tenés una consulta?
            </h2>

            <div className="flex flex-col gap-2 sm:flex-row">
              {whatsappLink && (
                <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-primary ui-btn-sm">
                  Escribinos por WhatsApp
                </a>
              )}

              {instagramLink && (
                <a href={instagramLink} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-outline ui-btn-sm">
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
              Hecho con {NOMBRE_PLATAFORMA}
            </Link>
          </p>
        )}
      </footer>

      {/* En el celular, el botón de reservar aparece cuando el de arriba sale de la vista */}
      <BookBar slug={slug} />
    </main>
  );
}
