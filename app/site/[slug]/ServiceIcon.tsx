import Icon, { type IconName } from "../../components/Icon";

// Los servicios no tienen foto: se muestra un ícono según la categoría, sobre el color del negocio.
const RULES: [RegExp, IconName][] = [
  [/pestañ|ceja/i, "eye"],
  [/uña|mano|pie/i, "polish"],
  [/depil|cera/i, "feather"],
  [/masaje|corporal|relax|postura/i, "leaf"],
  [/color|tratamiento/i, "drop"],
  [/corte|barba|peinado/i, "scissors"],
];

export const serviceIconName = (category: string): IconName => RULES.find(([rule]) => rule.test(category))?.[1] ?? "sparkles";

export default function ServiceIcon({ category }: { category: string }) {
  const name = serviceIconName(category);

  return (
    <span data-testid="service-icon" data-icon={name} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12 bg-[var(--biz-accent)] text-white">
      <Icon name={name} />
    </span>
  );
}
