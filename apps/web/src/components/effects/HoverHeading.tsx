import { Spotlight } from "./Spotlight";

type Props = {
  as?: "h1" | "h2" | "h3";
  id?: string;
  /** -1 lets a script move focus to the heading, as the dashboard does on a new tab. */
  tabIndex?: number;
  className: string;
  children: string;
};

/**
 * A heading that turns orange under the pointer, like the hero title, with no growth and no
 * animation. The orange layer is a plain copy hidden from assistive technology, so the page
 * still has one heading.
 */
export function HoverHeading({ as: Tag = "h2", id, tabIndex, className, children }: Props) {
  return (
    <Spotlight instant copy={<p className={`m-0 ${className}`}>{children}</p>}>
      <Tag id={id} tabIndex={tabIndex} className={className}>
        {children}
      </Tag>
    </Spotlight>
  );
}
