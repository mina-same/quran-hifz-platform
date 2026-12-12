import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { TourIntro } from "./tour/TourIntro";
import { TourSpotlight } from "./tour/TourSpotlight";
import { tourSteps } from "./tour/steps";
import { markWhatsNewSeen } from "./tour/seen";

/**
 * «ما الجديد»: branded intro, then a spotlight walk over the real dashboard
 * and sidebar. Opens once per user (see tour/seen.ts) and from the topbar.
 * `onReveal` fires as the intro's curtain opens, so the page can animate in.
 */
export function WhatsNewTour({
  userId,
  readOnly,
  open,
  onOpenChange,
  onReveal,
}: {
  userId: string;
  readOnly: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReveal?: () => void;
}) {
  const [phase, setPhase] = useState<"intro" | "walk">("intro");
  const steps = useMemo(() => tourSteps(readOnly), [readOnly]);

  useEffect(() => {
    if (open) setPhase("intro");
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const close = () => {
    markWhatsNewSeen(userId);
    onOpenChange(false);
  };

  return createPortal(
    phase === "intro" ? (
      <TourIntro
        onSkip={close}
        onLeave={onReveal}
        onStart={() => setPhase("walk")}
      />
    ) : (
      <TourSpotlight steps={steps} onDone={close} />
    ),
    document.body,
  );
}
