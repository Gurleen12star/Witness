import type { ReactNode } from "react";
import { placeForStep, plainClick, type DeskRoute } from "./model";

/**
 * A link to a lesson or task. Reading opens on this page; anything with code to write opens in
 * the workspace, where Witty, ghost writing, replay and the tests are.
 */
export function StepLink({
  step,
  onNavigate,
  className,
  children,
}: {
  step: { kind: "lesson" | "task"; id: string };
  onNavigate: (route: DeskRoute) => void;
  className?: string;
  children: ReactNode;
}) {
  const place = placeForStep(step);
  return (
    <a
      href={place.href}
      className={className}
      onClick={(event) => {
        if (!place.route || !plainClick(event)) return;
        event.preventDefault();
        onNavigate(place.route);
      }}
    >
      {children}
    </a>
  );
}
