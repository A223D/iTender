"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Audience } from "@/lib/audience";
import { getStartedHref, waitlistAudiences } from "@/lib/launch";
import {
  Nav,
  Footer,
  WaitlistSection,
  getWaitlistRole,
  scrollToElement,
  WAITLIST_FORM_ID,
  type WaitlistRole,
} from "@/components/home/landing-shared";
import { storeAudience, useStoredAudience } from "@/components/home/use-stored-audience";

export function WaitlistPageContent({ initialAudience }: { initialAudience?: Audience }) {
  const router = useRouter();
  // Only roles that are still closed are collected here.
  const open = waitlistAudiences();
  const onlyRole: WaitlistRole | null = open.length === 1 ? getWaitlistRole(open[0]) : null;
  // A ?role= in the URL wins; otherwise use the visitor's saved audience.
  const storedAudience = useStoredAudience("creator");
  const [chosenAudience, setChosenAudience] = useState<Audience | null>(initialAudience ?? null);
  const aud = chosenAudience ?? storedAudience;

  // The form's role follows the audience until the visitor picks one in the form.
  const [roleOverride, setRoleOverride] = useState<WaitlistRole | null>(null);
  const waitlistRole = roleOverride ?? getWaitlistRole(aud);

  function onGetStarted(which: Audience) {
    const destination = getStartedHref(which);
    if (!destination.startsWith("/waitlist")) {
      storeAudience(which);
      router.push(destination);
      return;
    }
    setChosenAudience(which);
    setRoleOverride(null);
    storeAudience(which);
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollToElement(WAITLIST_FORM_ID)));
  }

  return (
    <>
      <Nav aud={aud} onGetStarted={onGetStarted} homeHref="/" sectionPrefix="/" />
      <main>
        <WaitlistSection selectedRole={waitlistRole} onRoleChange={setRoleOverride} onlyRole={onlyRole} />
      </main>
      <Footer
        onGetStarted={onGetStarted}
        onShowHowItWorks={(which) => {
          storeAudience(which);
          window.location.href = "/#showcase";
        }}
        homeHref="/"
      />
    </>
  );
}
