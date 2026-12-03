"use client";

// Script que corre antes del primer pintado (ver la guía de Next "preventing flash before hydration").
// En el navegador se marca como texto para que React no avise por un <script> que no va a correr.
export default function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
