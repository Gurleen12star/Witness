import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { HoverHeading } from "@/components/effects/HoverHeading";

type Props = {
  id: string;
  title: string;
  lead?: string;
  children: ReactNode;
  className?: string;
};

/** A landing page section with a consistent heading block. */
export function Section({ id, title, lead, children, className = "" }: Props) {
  const headingId = `${id}-title`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`scroll-mt-16 border-t border-line py-20 sm:py-24 lg:py-28 ${className}`}
    >
      <Container>
        <div className="max-w-2xl">
          <HoverHeading
            id={headingId}
            className="text-[clamp(1.875rem,1.4rem+1.8vw,2.75rem)] leading-[1.1] font-[650] tracking-[-0.025em] text-balance text-ink"
          >
            {title}
          </HoverHeading>
          {lead && (
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-pretty text-muted">{lead}</p>
          )}
        </div>
        <div className="mt-10 sm:mt-12">{children}</div>
      </Container>
    </section>
  );
}
