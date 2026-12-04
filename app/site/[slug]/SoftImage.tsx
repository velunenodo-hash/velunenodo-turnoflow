"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

// Si la foto no carga (o no hay), no queda el ícono de imagen rota: se ve el color de fondo.
export default function SoftImage({ alt, ...props }: ImageProps) {
  const [failed, setFailed] = useState(false);
  if (!props.src || failed) return null;

  return (
    <Image
      {...props}
      alt={alt}
      // Puede haber fallado antes de que la página responda: se mira al montarla.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(true);
      }}
      onError={() => setFailed(true)}
    />
  );
}
