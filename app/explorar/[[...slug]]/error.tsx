"use client";

import { ErrorScreen } from "../../error";

export default function ExploreError(props: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return <ErrorScreen {...props} action="mostrar Explorar" message="No pudimos cargar los negocios. Revisá tu conexión y probá de nuevo." />;
}
