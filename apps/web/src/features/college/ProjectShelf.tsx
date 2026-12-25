import { projectLine } from "@witness/shared/viva";
import { useEffect, useState } from "react";
import { quietButton } from "@/features/desk/styles";
import { ViewHead } from "@/features/desk/parts";
import { readZip, ZipError } from "@/features/hiring/zip";
import type { CollegeDesk } from "./CollegeTab";
import { Drop } from "./Drop";
import { ProjectRoom } from "./ProjectRoom";
import { SAMPLE_PROJECT } from "./sample-project";
import { dropProject, keepProject, loadProjects, slugOf, type Project } from "./store";

/** Reads a project's zip, or one file of code, into a project kept in this browser. */
export async function readProject(file: File): Promise<Project> {
  const name = file.name.replace(/\.\w+$/, "");
  const files = /\.zip$/i.test(file.name)
    ? await readZip(await file.arrayBuffer())
    : { [file.name]: await file.text() };
  if (Object.keys(files).length === 0) throw new ZipError("No code was found in that zip.");
  return { id: slugOf(name), name, at: new Date().toISOString(), files };
}
export const PROJECT_FILES =
  ".zip,.py,.java,.c,.cpp,.js,.jsx,.ts,.tsx,.html,.css,.sql,.php,.go,.cs,.ipynb";

/** The student's projects: opened from a zip, kept in this browser, explained line by line. */
export function ProjectShelf({ desk, item }: { desk: CollegeDesk; item: string | undefined }) {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void loadProjects().then((list) => live && setProjects(list));
    return () => {
      live = false;
    };
  }, []);
  const add = async (project: Project) => {
    await keepProject(project);
    setProjects(await loadProjects());
    desk.onOpen(`project_${project.id}`);
  };
  const upload = async (file: File) => {
    setProblem(null);
    setBusy("Opening your project…");
    try {
      await add(await readProject(file));
    } catch (error) {
      setProblem(error instanceof ZipError ? error.message : "That file couldn't be opened.");
    } finally {
      setBusy(null);
    }
  };
  const open = projects?.find((project) => project.id === item);
  if (open)
    return (
      <ProjectRoom
        key={open.id}
        project={open}
        desk={desk}
        onChange={(next) => {
          void keepProject(next);
          setProjects((all) => (all ?? []).map((one) => (one.id === next.id ? next : one)));
        }}
        onClose={() => desk.onOpen("project")}
      />
    );
  return (
    <div className="grid min-w-0 gap-10">
      <ViewHead
        title="My Project"
        lead="Open your project here and understand every line of it before anybody asks. What it does, why it's there, and what happens when it runs."
      />
      <div className="min-w-0">
        <Drop
          accept={PROJECT_FILES}
          title="Drop your project's zip here"
          note="It opens in this browser and is never uploaded. Leave out node_modules and build folders; pictures and other binary files are skipped."
          busy={busy}
          onFile={(file) => void upload(file)}
        >
          <button
            type="button"
            className="h-11 px-2 text-[0.875rem] font-medium underline underline-offset-4"
            onClick={() =>
              void add({
                id: slugOf("marks-app"),
                name: "Marks app (sample)",
                at: new Date().toISOString(),
                files: SAMPLE_PROJECT,
              })
            }
          >
            Try a sample
          </button>
        </Drop>
        {problem && (
          <p role="alert" className="mt-4 rounded-xl bg-signal-soft px-4 py-3 text-[0.9375rem]">
            {problem}
          </p>
        )}
        {item && projects && !open && (
          <p className="mt-4 rounded-xl border border-line px-4 py-3 text-[0.9375rem]">
            That project isn't in this browser. Choose its zip again.
          </p>
        )}
      </div>
      {projects && projects.length > 0 && (
        <section aria-labelledby="my-projects" className="min-w-0">
          <h2 id="my-projects" className="text-[1.25rem] font-semibold">
            Your projects
          </h2>
          <ul className="mt-3 grid min-w-0 gap-3">
            {projects.map((project) => (
              <li
                key={project.id}
                className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-line p-4 sm:p-5"
              >
                <span className="min-w-0 flex-1 basis-56">
                  <span className="block text-[1.0625rem] font-semibold break-words">
                    {project.name}
                  </span>
                  <span className="block text-[0.875rem] text-muted">
                    {projectLine(project.files)}
                  </span>
                </span>
                <span className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-semibold text-canvas"
                    onClick={() => desk.onOpen(`project_${project.id}`)}
                  >
                    Open it
                  </button>
                  <button
                    type="button"
                    className={quietButton}
                    onClick={() => desk.onOpen(`viva_${project.id}`)}
                  >
                    Viva
                  </button>
                  <button
                    type="button"
                    className="h-10 px-2 text-[0.875rem] text-muted hover:text-ink"
                    aria-label={`Remove ${project.name}`}
                    onClick={() =>
                      void dropProject(project.id).then(async () =>
                        setProjects(await loadProjects()),
                      )
                    }
                  >
                    Remove
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
