import { LoopDemo } from "@/features/loop/LoopDemo";
import { Section } from "./Section";

export function HowItWorks() {
  return (
    <Section
      id="how-it-works"
      title="One loop in every track"
      lead="Run it. Ask why. Understand it. Defend it. The same four steps work for a React page, a SQL query, a system design or a C++ order book. Try the whole loop on a real bug, right here."
    >
      <LoopDemo />
    </Section>
  );
}
