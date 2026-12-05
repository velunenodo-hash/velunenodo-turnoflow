"use client";

import { ErrorScreen } from "../error";

export default function SavedError(props: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return <ErrorScreen {...props} action="mostrar Guardados" message="No pudimos cargar tus guardados. Revisá tu conexión y probá de nuevo." />;
}
