"use client";

import { useEffect } from "react";
import { logError } from "../lib/log";
import StatusScreen from "./StatusScreen";

type Props = { error: Error & { digest?: string }; unstable_retry: () => void };

// Aviso amable para cuando una pantalla se rompe, en lugar de dejarla en blanco. Lo usan este archivo
// y los error.tsx de cada parte del sitio, cada uno con su mensaje.
export function ErrorScreen({ error, unstable_retry, action, message }: Props & { action: string; message: string }) {
  useEffect(() => {
    logError(action, error);
  }, [action, error]);

  return (
    <StatusScreen
      kind="broken"
      eyebrow="Ups"
      title="Algo salió mal"
      message={message}
      action={
        <button type="button" onClick={() => unstable_retry()} className="ui-btn ui-btn-primary w-full">
          Reintentar
        </button>
      }
    />
  );
}

export default function ErrorPage(props: Props) {
  return <ErrorScreen {...props} action="mostrar la pantalla" message="No pudimos mostrar esta pantalla. Probá de nuevo en un momento." />;
}
