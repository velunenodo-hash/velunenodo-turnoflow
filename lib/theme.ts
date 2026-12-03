// Modo claro u oscuro de las pantallas claras (sitios de negocios e ingreso).
// Sin elección guardada manda el sistema (prefers-color-scheme). La elección queda en este navegador.
export type Theme = "light" | "dark";

export const THEME_KEY = "tf-theme";
export const THEME_EVENT = "tf-theme-change";

// Corre antes del primer pintado: tiene que ser JavaScript simple y no fallar con el almacenamiento bloqueado.
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}
if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
document.documentElement.dataset.theme=t})()`;

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Sin almacenamiento la elección dura hasta cerrar la página.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

// Para useSyncExternalStore: avisa cambios del botón, de otra pestaña o del sistema.
export function subscribeTheme(onChange: () => void) {
  const system = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch {}
    if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
    else document.documentElement.dataset.theme = system.matches ? "dark" : "light";
    onChange();
  };
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener("storage", apply);
  system.addEventListener("change", apply);
  return () => {
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener("storage", apply);
    system.removeEventListener("change", apply);
  };
}
