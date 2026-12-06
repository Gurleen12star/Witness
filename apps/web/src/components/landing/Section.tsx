import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";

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
      className={`scroll-mt-20 py-20 sm:py-28 ${className}`}
    >
      <Container>
        <div className="max-w-2xl">
          <h2
            id={headingId}
            className="text-[1.875rem] leading-[1.15] font-semibold tracking-[-0.02em] text-ink sm:text-[2.375rem]"
          >
            {title}
          </h2>
          {lead && <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">{lead}</p>}
        </div>
        <div className="mt-12">{children}</div>
      </Container>
    </section>
  );
}
