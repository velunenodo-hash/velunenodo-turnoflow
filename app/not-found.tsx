import StatusScreen from "./StatusScreen";

// Cualquier dirección que no existe en todo el sitio.
export default function NotFound() {
  return (
    <StatusScreen
      kind="missing"
      eyebrow="Error 404"
      title="No encontramos esa página"
      message="Puede que la dirección esté mal escrita o que la página ya no exista."
    />
  );
}
