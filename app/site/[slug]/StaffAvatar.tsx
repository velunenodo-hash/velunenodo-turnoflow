import Image from "next/image";

// "María José Ruiz" → "MJ"; "Sofía" → "S".
function initialsOf(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toLocaleUpperCase("es-AR");
}

// Las ilustraciones .svg de ejemplo no son una foto de la persona.
function isPhoto(image?: string) {
  return Boolean(image) && !image!.toLowerCase().endsWith(".svg");
}

// Círculo con la foto del profesional o, si no tiene, con sus iniciales sobre el color del negocio.
// Las iniciales van siempre debajo: mientras la foto carga (o si falla) no queda un hueco vacío.
export default function StaffAvatar({ name, image }: { name: string; image?: string }) {
  return (
    <div data-testid="staff-avatar" className="ui-avatar">
      {/* El nombre está escrito al lado: el círculo es decorativo para un lector de pantalla. */}
      <span aria-hidden="true">{initialsOf(name)}</span>

      {isPhoto(image) && <Image src={image!} alt="" fill sizes="64px" className="object-cover" />}
    </div>
  );
}
