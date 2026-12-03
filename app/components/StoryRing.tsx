/* eslint-disable @next/next/no-img-element -- avatar chico: la portada del negocio */
import type { Business } from "../../data/businesses";

// Avatar del negocio con anillo: de color si hay algo sin ver, gris si ya se vio todo.
export default function StoryRing({ business, unseen }: { business: Business; unseen: boolean }) {
  return (
    <span
      data-testid="story-ring"
      data-unseen={unseen}
      className={`block h-14 w-14 shrink-0 rounded-full p-[3px] ${unseen ? "bg-[conic-gradient(from_200deg,#f59e0b,#ec4899,#8b5cf6,#f59e0b)]" : "bg-slate-500"}`}
    >
      <img src={business.heroImage} alt="" className="h-full w-full rounded-full border-2 border-black object-cover" />
    </span>
  );
}
