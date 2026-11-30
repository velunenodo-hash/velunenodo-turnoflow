import Link from "next/link";
import type { ReactNode } from "react";

type ButtonLinkProps = {
  href: string;
  /** "primary": el botón con gradiente (uno por pantalla). "outline": el secundario, de contorno. */
  variant?: "primary" | "outline";
  size?: "md" | "sm";
  className?: string;
  children: ReactNode;
};

export default function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
}: ButtonLinkProps) {
  const classes = `ui-btn ui-btn-${variant} ${size === "sm" ? "ui-btn-sm" : ""} ${className}`.trim();

  // Los links a otros sitios (WhatsApp, por ejemplo) no pasan por el router de Next.
  if (/^https?:\/\//.test(href)) {
    return (
      <a href={href} className={classes}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
