import Icon, { type IconName } from "./Icon";

const steps: { icon: IconName; title: string; text: string }[] = [
  { icon: "grid", title: "Elegís", text: "Un negocio y el servicio que querés." },
  { icon: "clock", title: "Elegís horario", text: "Profesional, día y hora libres." },
  { icon: "calendar", title: "Listo", text: "Tu turno queda pedido y el negocio te lo confirma." },
];

// Respuestas según lo que existe hoy: la página no cobra ni cancela turnos por su cuenta.
const faqs: { question: string; answer: string }[] = [
  {
    question: "¿Se paga ahora?",
    answer: "No. Esta página no cobra nada. Si el negocio pide una seña, la acordás directamente con él.",
  },
  {
    question: "¿Cómo cancelo un turno?",
    answer: "Escribile al negocio por WhatsApp. Su contacto aparece en su página y en la confirmación de tu reserva.",
  },
  {
    question: "¿Me llega un recordatorio?",
    answer: "Depende del negocio: algunos te escriben por WhatsApp para confirmar o recordarte el turno. Esta página no envía avisos sola.",
  },
  {
    question: "¿Es gratis para mí?",
    answer: "Sí, reservar no tiene costo para quien reserva. Solo pagás el servicio al negocio, como siempre.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: { "@type": "Answer", text: faq.answer },
  })),
};

/* Entre la lista de negocios y "Para negocios": cómo se reserva y dudas comunes de los clientes. */
export default function HowItWorks() {
  return (
    <section id="como-funciona" aria-labelledby="como-funciona-titulo" data-testid="how-it-works" className="ui-container pb-12">
      <p className="ui-eyebrow">Cómo funciona</p>
      <h2 id="como-funciona-titulo" className="ui-section-title mt-3">
        Reservá en <span className="ui-gradient-text">3 pasos</span>
      </h2>

      <ol data-testid="how-steps" className="mt-6 grid gap-4 md:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="ui-card flex gap-4 p-5 md:flex-col">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[image:var(--ui-gradient)] text-white">
              <Icon name={step.icon} />
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-bold">
                {index + 1}. {step.title}
              </h3>
              <p className="mt-1 text-sm leading-6 text-[var(--ui-muted)]">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <h3 className="mt-10 text-xl font-bold">Preguntas frecuentes</h3>
      <div data-testid="customer-faq" className="mt-4 grid gap-3 md:grid-cols-2">
        {faqs.map((faq) => (
          <details key={faq.question} className="ui-card group p-5">
            <summary className="cursor-pointer font-semibold">{faq.question}</summary>
            <p className="mt-2 text-sm leading-6 text-[var(--ui-muted)]">{faq.answer}</p>
          </details>
        ))}
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
    </section>
  );
}
