import { modes } from "@/content/landing";
import { Section } from "./Section";

export function Modes() {
  return (
    <Section
      id="modes"
      title="Learn, prepare or build"
      lead="Every track opens in the same three modes, so you always know where to go."
      className="border-t border-line bg-surface"
    >
      <div className="grid gap-10 md:grid-cols-3">
        {modes.map((mode) => (
          <div key={mode.name}>
            <h3 className="text-[1.25rem] font-semibold text-ink">{mode.name}</h3>
            <p className="mt-3 text-muted">{mode.detail}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
