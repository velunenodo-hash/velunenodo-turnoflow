"use client";

import { ErrorScreen } from "../../error";

export default function SiteError(props: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return <ErrorScreen {...props} action="mostrar el sitio del negocio" message="No pudimos mostrar la página de este negocio. Probá de nuevo en un momento." />;
}
