import StatusScreen from "../../StatusScreen";

export default function BusinessNotFound() {
  return (
    <StatusScreen
      kind="missing"
      eyebrow="Error 404"
      title="Negocio no encontrado"
      message="No encontramos un negocio con esa dirección. En Explorar podés ver los que están."
    />
  );
}
