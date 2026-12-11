import ButtonLink from "./ButtonLink";

import { NOMBRE_PLATAFORMA } from "../../lib/marca";

/*
  Final de la portada, para el dueño de un negocio que llegó mirando los demás. Tarjeta compacta:
  el paso a paso completo vive en /para-negocios.
*/
export default function HomeForBusinesses() {
  return (
    <section id="para-negocios" aria-labelledby="para-negocios-titulo" className="ui-container pb-10">
      <div className="ui-card-glass relative overflow-hidden p-5 md:p-8">
        <div className="ui-glow" />

        <div className="relative">
          <h2 id="para-negocios-titulo" className="text-xl font-bold md:text-2xl">
            ¿Querés que tu negocio <span className="ui-gradient-text">esté acá?</span>
          </h2>

          <p data-testid="business-benefits" className="mt-2 text-sm leading-6 text-[var(--ui-muted)]">
            Aparecés en esta portada, recibís reservas las 24 horas y avisás por WhatsApp con el mensaje ya escrito.
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/para-negocios">Quiero sumar mi negocio</ButtonLink>

            <ButtonLink href="/negocios" variant="outline">
              Conocer {NOMBRE_PLATAFORMA}
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
