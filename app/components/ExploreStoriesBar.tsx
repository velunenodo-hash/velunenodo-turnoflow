"use client";

import type { Business } from "../../data/businesses";
import { useSeenStories } from "../../lib/seenStories";
import type { Stories } from "../../lib/stories";
import { ExampleTag } from "./ExampleNotice";
import ExploreStoryRing from "./ExploreStoryRing";

// La fila de historias de ejemplo (lib/demo.ts), arriba del Explorar. Se desliza de costado.
export default function ExploreStoriesBar({ businesses, stories, onPick, className = "" }: { businesses: Business[]; stories: Stories; onPick: (business: Business) => void; className?: string }) {
  const seen = useSeenStories();

  return (
    <div className={`absolute left-3 z-10 flex flex-col items-start gap-1 [@media(max-height:600px)]:hidden ${className}`}>
      <ul aria-label="Historias de ejemplo" data-testid="explore-stories" className="flex w-full gap-2 overflow-x-auto overscroll-contain [scrollbar-width:none]">
        {businesses.map((business) => (
          <li key={business.slug} className="shrink-0">
            <button type="button" aria-label={`Historias de ejemplo de ${business.name}`} onClick={() => onPick(business)} className="block rounded-full">
              <ExploreStoryRing business={business} unseen={stories[business.slug].some((story) => !seen.includes(story.id))} />
            </button>
          </li>
        ))}
      </ul>
      <ExampleTag className="bg-black/60" />
    </div>
  );
}
