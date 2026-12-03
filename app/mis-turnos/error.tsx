"use client";

import { ErrorScreen } from "../error";

export default function MyBookingsError(props: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return <ErrorScreen {...props} action="mostrar mis turnos" message="No pudimos mostrar tus turnos. Probá de nuevo en un momento." />;
}
