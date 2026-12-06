import { modes, tracks, type ModeId, type TrackId } from "@/content/landing";
import { Tabs } from "@/components/ui/Tabs";
import { useSearchParam } from "@/hooks/useSearchParam";

const TRACK_IDS = tracks.map((track) => track.id);
const MODE_IDS = modes.map((mode) => mode.id);
const TRACK_TABS = tracks.map((track) => ({ id: track.id, label: track.shortName }));
const MODE_TABS = modes.map((mode) => ({ id: mode.id, label: mode.name }));
const PANEL_ID = "explorer-panel";

/**
 * The whole product in one panel: pick a track and a mode to see what you do, what Witness does
 * and what you leave with. The choice is kept in the URL so a link opens the same view.
 */
export function TrackExplorer() {
  const [trackId, setTrack] = useSearchParam<TrackId>("track", TRACK_IDS, "web");
  const [modeId, setMode] = useSearchParam<ModeId>("mode", MODE_IDS, "prepare");
  const track = tracks.find((item) => item.id === trackId) ?? tracks[0];
  const mode = modes.find((item) => item.id === modeId) ?? modes[0];
  if (!track || !mode) return null;
  const detail = track.modes[mode.id];
  const [command, result, insight] = detail.preview;
  const [insightLabel, ...insightRest] = insight.split(": ");

  return (
    <div
      id="tracks"
      className="scroll-mt-24 rounded-2xl border border-line-strong/70 bg-canvas/92 shadow-[0_24px_60px_-28px_rgb(0_0_0/0.45)]"
    >
      <div className="border-b border-line p-4 sm:p-5">
        <p id="explorer-track-label" className="text-[0.875rem] text-muted">
          Five tracks. Pick yours.
        </p>
        <Tabs
          items={TRACK_TABS}
          value={track.id}
          onChange={setTrack}
          label="Track"
          idPrefix="track"
          controls={PANEL_ID}
          className="mt-3"
        />
      </div>

      <div className="p-4 sm:p-5">
        <Tabs
          items={MODE_TABS}
          value={mode.id}
          onChange={setMode}
          label="Mode"
          idPrefix="mode"
          controls={PANEL_ID}
          variant="segment"
        />
        <p className="mt-3 text-[0.8125rem] text-muted">{mode.summary}</p>

        <div
          id={PANEL_ID}
          role="tabpanel"
          aria-labelledby={`track-${track.id} mode-${mode.id}`}
          className="mt-5"
        >
          <div key={`${track.id}-${mode.id}`} className="animate-panel-in">
            <h3 className="text-[1.0625rem] font-semibold text-ink">
              {track.name}, {mode.name.toLowerCase()}
            </h3>
            <p className="mt-1 text-[0.8125rem] text-muted">{track.stack}</p>

            <dl className="mt-4 grid gap-3 text-[0.9375rem]">
              <Row term="You">{detail.you}</Row>
              <Row term="Witness">{detail.witness}</Row>
              <Row term="You get">{detail.outcome}</Row>
            </dl>

            <figure className="mt-5">
              <figcaption className="sr-only">Example of what Witness shows</figcaption>
              <pre className="rounded-lg break-words whitespace-pre-wrap border border-line bg-surface px-4 py-3 font-mono text-[0.78rem] leading-relaxed sm:text-[0.8125rem]">
                <code>
                  <span className="text-muted">$ </span>
                  <span className="text-ink">{command}</span>
                  {"\n"}
                  <span className="text-muted">{result}</span>
                  {"\n"}
                  {insightRest.length > 0 ? (
                    <>
                      <span className="text-signal">{insightLabel}:</span>
                      <span className="text-ink"> {insightRest.join(": ")}</span>
                    </>
                  ) : (
                    <span className="text-ink">{insight}</span>
                  )}
                </code>
              </pre>
            </figure>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ term, children }: { term: string; children: string }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[5.5rem_1fr] sm:gap-4">
      <dt className="text-[0.8125rem] font-medium text-muted sm:pt-px">{term}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}
