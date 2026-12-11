"use client";

import { useState } from "react";
import type { Business } from "../../../data/businesses";
import { ExampleTag } from "../../components/ExampleNotice";
import StoryRing from "../../components/StoryRing";
import StoryViewer from "../../components/StoryViewer";
import { useSeenStories } from "../../../lib/seenStories";
import type { Story } from "../../../lib/stories";

// Historias ficticias de un negocio de muestra (lib/demo.ts), marcadas como "Ejemplo".
export default function DemoStories({ business, stories }: { business: Business; stories: Story[] }) {
  const [open, setOpen] = useState(false);
  const seen = useSeenStories();

  return (
    <section aria-label="Historias de ejemplo" data-testid="site-stories" className="ui-container flex justify-center pb-2 min-[900px]:justify-start">
      <button type="button" onClick={() => setOpen(true)} className="flex min-h-11 items-center gap-3 text-sm font-semibold">
        <StoryRing business={business} unseen={stories.some((story) => !seen.includes(story.id))} />
        Ver historias
        <ExampleTag />
      </button>
      {open && <StoryViewer businessName={`${business.name} (Ejemplo)`} stories={stories} onClose={() => setOpen(false)} />}
    </section>
  );
}
