import type { DeskTrackId } from "@witness/shared";
import { createContext } from "react";

/**
 * Opens another desk's track without loading a page: every desk is the same program. Null on pages
 * that aren't a desk, where the link just works as a link.
 */
export const OpenTrack = createContext<((track: DeskTrackId, href: string) => void) | null>(null);
