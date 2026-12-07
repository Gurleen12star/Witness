import { Component, type ReactNode } from "react";
import { reportError } from "@/lib/errors";

type Props = {
  /** Names the part of the page in error reports. */
  where: string;
  /** What to show instead of the part that failed. */
  fallback: ReactNode;
  children: ReactNode;
};

/**
 * Keeps one failing part of the page from taking the rest down with it: shows `fallback` in its
 * place and reports what happened.
 */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: Error): void {
    reportError(error, { where: this.props.where });
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
