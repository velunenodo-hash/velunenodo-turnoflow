import { formatPrice } from "../../lib/format";

// Lo que todavía no cuenta, en gris y con trama: no depende solo del color.
export default function ClosingTotals({ expected, unclosed, testId }: { expected: number; unclosed: number; testId: string }) {
  return (
    <ul data-testid={testId} className="mt-2 space-y-1 text-sm text-[var(--ui-muted)]">
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="closing-swatch closing-swatch-expected" />
        Previsto: {formatPrice(expected)}
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="closing-swatch" />
        Falta cerrar: {formatPrice(unclosed)}
      </li>
    </ul>
  );
}
