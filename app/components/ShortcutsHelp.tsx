const SHORTCUTS = [
  ["N", "Cargar un turno nuevo"],
  ["← →", "Día anterior o siguiente"],
  ["/", "Buscar una clienta"],
  ["?", "Mostrar u ocultar esta ayuda"],
];

export default function ShortcutsHelp() {
  return (
    <dl data-testid="shortcuts-help" className="panel-item ui-appear mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 p-3 text-sm">
      {SHORTCUTS.map(([key, text]) => (
        <div key={key} className="contents">
          <dt>
            <kbd className="font-bold">{key}</kbd>
          </dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
