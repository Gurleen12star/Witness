import { useEffect, useState } from "react";
import { Panel } from "@/features/dashboard/parts";
import { quietButton } from "@/features/desk/styles";
import { forgetSaved, useOfflineReady, useSavedCourses } from "@/lib/offline";
import { setSaverChoice, useSaverChoice, type SaverChoice } from "@/lib/saver";

/** Chrome's offer to install a site as an app. */
type InstallEvent = Event & { prompt: () => Promise<unknown> };

const CHOICES: { id: SaverChoice; label: string }[] = [
  { id: "auto", label: "Automatic" },
  { id: "on", label: "On" },
  { id: "off", label: "Off" },
];

/** For slow or costly internet: using less data, and what's kept on this device. */
export function DataPanel() {
  const choice = useSaverChoice();
  const ready = useOfflineReady();
  const saved = Object.entries(useSavedCourses());
  const [install, setInstall] = useState<InstallEvent | null>(null);
  useEffect(() => {
    const offer = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", offer);
    return () => window.removeEventListener("beforeinstallprompt", offer);
  }, []);
  return (
    <Panel className="grid min-w-0 gap-5 p-5 sm:p-6" delay={4} label="Slow internet">
      <div>
        <h2 className="text-[1.0625rem] font-semibold">Slow internet</h2>
        <p className="mt-1 text-[0.875rem] text-muted">
          Data saver leaves out the moving background and opens the light code editor. Automatic
          turns it on when your phone saves data or is on 2G.
        </p>
      </div>
      <fieldset className="flex min-w-0 flex-wrap gap-2">
        <legend className="mb-2 text-[0.875rem] font-medium">Data saver</legend>
        {CHOICES.map((option) => (
          <label
            key={option.id}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-line-strong px-3.5 text-[0.875rem] font-medium has-checked:border-ink has-checked:bg-surface"
          >
            <input
              type="radio"
              name="data-saver"
              value={option.id}
              checked={choice === option.id}
              onChange={() => setSaverChoice(option.id)}
              className="accent-[var(--signal)]"
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      {ready && (
        <div className="min-w-0 border-t border-line pt-4">
          <h3 className="text-[0.875rem] font-medium">Saved on this device</h3>
          {saved.length ? (
            <>
              <ul className="mt-2 grid gap-1.5 text-[0.875rem]">
                {saved.map(([id, course]) => (
                  <li key={id} className="min-w-0 break-words">
                    {course.title}{" "}
                    <span className="text-muted">
                      {course.lessons} {course.lessons === 1 ? "lesson" : "lessons"}
                    </span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className={`${quietButton} mt-3`}
                onClick={() => void forgetSaved()}
              >
                Remove them
              </button>
            </>
          ) : (
            <p className="mt-1 text-[0.875rem] text-muted">
              Nothing yet. Open a course and choose “Save for offline”. Lessons you finish without
              internet are sent when you are back.
            </p>
          )}
        </div>
      )}
      {install && (
        <button
          type="button"
          className={`${quietButton} w-fit`}
          onClick={() => void install.prompt().finally(() => setInstall(null))}
        >
          Install Witness as an app
        </button>
      )}
    </Panel>
  );
}
