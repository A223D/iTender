"use client";

import { useState } from "react";

import { useAudienceSelection } from "@/components/home/use-audience-selection";
import { type Audience } from "@/lib/audience";

type HomeAudienceSwitcherProps = {
  initialAudience: Audience | null;
};

const options: Audience[] = ["creator", "business"];

export function HomeAudienceSwitcher({ initialAudience }: HomeAudienceSwitcherProps) {
  const [selectedAudience, setSelectedAudience] = useState<Audience | null>(initialAudience);
  const selectAudience = useAudienceSelection();

  function handleSelect(audience: Audience) {
    setSelectedAudience(audience);
    selectAudience(audience);
  }

  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-fg-subtle md:inline">
        View as
      </span>
      <div className="inline-flex rounded-full border border-line bg-surface p-1">
        {options.map((option) => {
          const isActive = selectedAudience === option;

          return (
            <button
              key={option}
              type="button"
              onClick={() => handleSelect(option)}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold capitalize transition ${
                isActive ? "bg-fg text-on-fg" : "text-fg-muted hover:text-fg"
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
