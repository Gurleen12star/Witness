import { CAMPUS_LIMITS, type CampusBatch } from "@witness/shared";
import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { Container } from "@/components/ui/Container";
import { defaultAuthConfig, type AuthConfig } from "@/features/auth/auth";
import { homeHref } from "@/features/desk/desk-home";
import { ViewHead } from "@/features/desk/parts";
import { primaryButton, quietButton } from "@/features/desk/styles";
import { localCampus, remoteCampus, type CampusSource } from "./api";
import { BatchReport } from "./BatchReport";
import { JoinBatch } from "./JoinBatch";
import { Failure, Loading, Notice } from "./parts";
import { field, problemText, type Go } from "./shared";

type Place = { batch: string | null; join: string | null };
const readPlace = (): Place => {
  const query = new URLSearchParams(window.location.search);
  return { batch: query.get("batch"), join: query.get("join") };
};
/**
 * Placement batches. A placement cell makes a batch, hands out its code, and reads how it's going;
 * a student opens the same page with a code, reads what they share, and joins.
 */
export function CampusPage({ config = defaultAuthConfig }: { config?: AuthConfig }) {
  // Nothing in the prerendered page depends on the address, so both begin the same.
  const [place, setPlace] = useState<Place | null>(null);
  const [source, setSource] = useState<CampusSource | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    const read = () => setPlace(readPlace());
    read();
    window.addEventListener("popstate", read);
    void (config.authEndpoint ? Promise.resolve(remoteCampus(config)) : localCampus()).then(
      (ready) => {
        if (live) setSource(ready);
      },
      () => {
        if (live) setFailed(true);
      },
    );
    return () => {
      live = false;
      window.removeEventListener("popstate", read);
    };
  }, [config]);

  const open = useCallback((query: string) => {
    window.history.pushState(null, "", query || window.location.pathname);
    setPlace(readPlace());
    window.scrollTo({ top: 0 });
  }, []);
  const go: Go = (query) => ({
    href: query || "./",
    onClick: (event) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(query);
    },
  });

  return (
    <PageShell page="campus" quiet>
      <main id="main" className="relative">
        <Container className="grid min-w-0 gap-8 pt-6 pb-20 sm:pt-10">
          {failed ? (
            <Notice>
              This page couldn't be downloaded. Check your connection and load it again.
            </Notice>
          ) : !place || !source ? (
            <Loading />
          ) : place.join !== null ? (
            <JoinBatch key={place.join} source={source} code={place.join} />
          ) : place.batch ? (
            <BatchReport key={place.batch} source={source} id={place.batch} go={go} onOpen={open} />
          ) : (
            <Batches source={source} go={go} onOpen={open} />
          )}
          <p data-noprint className="text-[0.875rem] text-muted">
            <a href={homeHref("campus", null)} className="font-medium text-ink underline">
              Back to your dashboard
            </a>
          </p>
        </Container>
      </main>
    </PageShell>
  );
}

const DATE = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

function Batches({
  source,
  go,
  onOpen,
}: {
  source: CampusSource;
  go: Go;
  onOpen: (query: string) => void;
}) {
  const [batches, setBatches] = useState<CampusBatch[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const load = useCallback(() => {
    source.batches().then(setBatches, setError);
  }, [source]);
  useEffect(load, [load]);

  if (error)
    return (
      <Failure
        error={error}
        onAgain={() => {
          setError(null);
          load();
        }}
      />
    );
  if (!batches) return <Loading />;
  return (
    <>
      <ViewHead
        title="Placement Batches"
        lead="For placement cells. Make a batch, give its code to your students, and see who is preparing, who has stopped, and which topics most of them find hard."
        action={
          <a {...go("?join=")} className={quietButton}>
            I'm a student with a code
          </a>
        }
      />
      <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="campus-list" className="min-w-0">
          <h2 id="campus-list" className="text-[1.125rem] font-semibold">
            Your batches
          </h2>
          {batches.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-line-strong px-5 py-8 text-[0.9375rem] text-muted">
              No batch yet. Make the first one, such as “CSE 2027”. You get a code to read out in
              class or send to the group.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-canvas">
              {batches.map((batch) => (
                <li key={batch.id} className="min-w-0">
                  <a
                    {...go(`?batch=${encodeURIComponent(batch.id)}`)}
                    className="group flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-4 transition-colors hover:bg-surface sm:px-5"
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold break-words group-hover:underline">
                        {batch.name}
                      </span>
                      <span className="block text-[0.8125rem] break-words text-muted">
                        {batch.college}, since {DATE.format(new Date(batch.createdAt))}
                        {source.local && batch.id === "sample" ? ". Sample data" : ""}
                      </span>
                    </span>
                    <span className="text-[0.875rem] tabular-nums">
                      {batch.students} {batch.students === 1 ? "student" : "students"}
                      {!batch.open && <span className="text-muted">, closed</span>}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
        <NewBatch source={source} onMade={(id) => onOpen(`?batch=${encodeURIComponent(id)}`)} />
      </div>
    </>
  );
}

function NewBatch({ source, onMade }: { source: CampusSource; onMade: (id: string) => void }) {
  const ids = useId();
  const [name, setName] = useState("");
  const [college, setCollege] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !college.trim())
      return setProblem("Write the batch's name and your college.");
    setBusy(true);
    setProblem(null);
    source.make({ name: name.trim(), college: college.trim() }).then(
      (batch) => onMade(batch.id),
      (error: unknown) => {
        setProblem(problemText(error));
        setBusy(false);
      },
    );
  };
  return (
    <form
      onSubmit={submit}
      noValidate
      className="min-w-0 rounded-2xl border border-line bg-canvas p-5"
    >
      <h2 className="text-[1.125rem] font-semibold">New batch</h2>
      <label htmlFor={`${ids}-name`} className="mt-4 block text-[0.875rem] font-medium">
        Batch name
      </label>
      <input
        id={`${ids}-name`}
        value={name}
        maxLength={CAMPUS_LIMITS.name}
        placeholder="CSE 2027"
        autoComplete="off"
        onChange={(event) => setName(event.currentTarget.value)}
        className={field}
      />
      <label htmlFor={`${ids}-college`} className="mt-4 block text-[0.875rem] font-medium">
        College
      </label>
      <input
        id={`${ids}-college`}
        value={college}
        maxLength={CAMPUS_LIMITS.college}
        autoComplete="organization"
        onChange={(event) => setCollege(event.currentTarget.value)}
        className={field}
      />
      {problem && (
        <p role="alert" className="mt-3 text-[0.875rem] text-signal">
          {problem}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${primaryButton} mt-5 w-full`}>
        {busy ? "Making it…" : "Make batch"}
      </button>
      <p className="mt-3 text-[0.8125rem] text-muted">
        Students join by themselves and can leave at any time. You see their progress, never their
        code, chats or mock interviews.
      </p>
    </form>
  );
}
