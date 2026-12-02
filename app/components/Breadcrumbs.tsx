import Link from "next/link";
import DirectoryLink from "./DirectoryLink";

type Crumb = { label: string; href?: string };

// Migas de pan "Inicio › Negocio › Reserva". Solo en pantallas anchas: en el celular alcanza con el botón "Volver".
export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Ruta" data-testid="breadcrumbs" className="hidden text-sm text-[var(--ui-muted)] md:block">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <DirectoryLink className="underline-offset-4 hover:underline">Inicio</DirectoryLink>
        </li>
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span aria-hidden="true">›</span>
            {item.href ? (
              <Link href={item.href} className="underline-offset-4 hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-semibold text-[var(--ui-text)]">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
