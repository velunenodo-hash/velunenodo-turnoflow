// Marca que se cerró Explorar, para que la portada devuelva el foco al botón que lo abre.
let pending = false;

export const askExploreFocus = () => {
  pending = true;
};

export function takeExploreFocus() {
  const value = pending;
  pending = false;
  return value;
}
