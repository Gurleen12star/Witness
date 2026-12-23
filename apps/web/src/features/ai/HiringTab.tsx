import type { AiTrackState } from "@witness/content";
import { InterviewTab } from "./InterviewTab";
import type { AiRoute } from "./model";

export function HiringTab({
  state,
  route,
  onNavigate,
}: {
  state: AiTrackState;
  route: AiRoute;
  onNavigate: (route: AiRoute) => void;
}) {
  return (
    <InterviewTab
      company={route.company}
      topic={route.topic}
      mine={state.answers.companies ?? []}
      onNavigate={onNavigate}
    />
  );
}
