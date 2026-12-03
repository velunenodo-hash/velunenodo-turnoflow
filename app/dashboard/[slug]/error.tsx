"use client";

import { ErrorScreen } from "../../error";

export default function PanelError(props: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return <ErrorScreen {...props} action="mostrar el panel" message="No pudimos mostrar tu panel. Tus turnos siguen guardados: probá de nuevo en un momento." />;
}
