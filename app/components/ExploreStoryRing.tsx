import Image from "next/image";
import type { Business } from "../../data/businesses";

// El mismo anillo de StoryRing, pero con la foto achicada al tamaño del círculo: en Explorar se ven
// todos juntos apenas se abre, y bajar las portadas enteras era casi todo el peso inicial.
export default function ExploreStoryRing({ business, unseen }: { business: Business; unseen: boolean }) {
  return (
    <span
      data-testid="story-ring"
      data-unseen={unseen}
      className={`block h-14 w-14 shrink-0 rounded-full p-[3px] ${unseen ? "bg-[conic-gradient(from_200deg,#f59e0b,#ec4899,#8b5cf6,#f59e0b)]" : "bg-slate-500"}`}
    >
      <Image src={business.heroImage} alt="" width={50} height={50} className="h-full w-full rounded-full border-2 border-black object-cover" />
    </span>
  );
}
