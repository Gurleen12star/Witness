import {
  GITHUB_NAME,
  PROFILE_LIMITS,
  type ProfileChanges,
  type ProfileView,
} from "@witness/content";
import { useId, useRef, useState, type FormEvent } from "react";
import { initials } from "@/features/dashboard/model";
import { LearnError } from "@/features/workspace/source";
import { Cover } from "./Cover";
import { COVERS, LIMITS, linkOf, squarePhoto, type Portfolio } from "./portfolio";

type Values = {
  name: string;
  headline: string;
  college: string;
  city: string;
  github: string;
  linkedin: string;
  site: string;
  about: string;
};
type Errors = Partial<Record<keyof Values | "photo" | "form", string>>;
const RED = "text-[#b91c1c] dark:text-[#f87171]";

/** Everything at the top of the profile, in one form: who you are, your links, picture and cover. */
export function ProfileForm({
  profile,
  portfolio,
  onSave,
  onCancel,
}: {
  profile: ProfileView;
  portfolio: Portfolio;
  onSave: (changes: ProfileChanges, portfolio: Portfolio) => Promise<void>;
  onCancel: () => void;
}) {
  const id = useId();
  const [values, setValues] = useState<Values>({
    name: profile.name,
    headline: portfolio.headline,
    college: profile.details.college ?? "",
    city: profile.details.city ?? "",
    github: profile.details.github ?? "",
    linkedin: portfolio.linkedin,
    site: portfolio.site,
    about: profile.details.about ?? "",
  });
  const [photo, setPhoto] = useState(portfolio.photo);
  const [cover, setCover] = useState(portfolio.cover);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const set = (key: keyof Values) => (value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  function check(): Errors {
    const found: Errors = {};
    const most = (key: keyof Values, limit: number) => {
      if (values[key].trim().length > limit) found[key] = `At most ${String(limit)} characters.`;
    };
    most("name", PROFILE_LIMITS.name);
    if (!values.name.trim()) found.name = "Enter your name.";
    most("headline", LIMITS.headline);
    most("college", PROFILE_LIMITS.college);
    most("city", PROFILE_LIMITS.city);
    most("about", PROFILE_LIMITS.about);
    const github = values.github.trim().replace(/^@/, "");
    if (github && !GITHUB_NAME.test(github))
      found.github = "Letters, numbers and hyphens only, as on GitHub.";
    for (const key of ["linkedin", "site"] as const)
      if (values[key].trim() && !linkOf(values[key]))
        found[key] = "Enter a web address, such as asha.dev";
    return found;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = check();
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      await onSave(
        {
          name: values.name.trim(),
          college: values.college.trim(),
          city: values.city.trim(),
          github: values.github.trim().replace(/^@/, ""),
          about: values.about.trim(),
        },
        {
          ...portfolio,
          headline: values.headline.trim(),
          linkedin: values.linkedin.trim(),
          site: values.site.trim(),
          photo,
          cover,
        },
      );
    } catch (error) {
      setErrors({
        form: error instanceof LearnError ? error.message : "Your profile wasn't saved. Try again.",
      });
      setBusy(false);
    }
  }

  const field = (
    key: keyof Values,
    title: string,
    max: number,
    extra: { autoComplete?: string; placeholder?: string } = {},
  ) => (
    <div className="min-w-0">
      <label htmlFor={`${id}-${key}`} className="text-[0.875rem] font-medium">
        {title}
      </label>
      <input
        id={`${id}-${key}`}
        value={values[key]}
        onChange={(event) => set(key)(event.target.value)}
        maxLength={max + 20}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `${id}-${key}-error` : undefined}
        className="mt-1.5 h-11 w-full rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem] focus:border-ink focus:outline-none aria-invalid:border-[#b91c1c]"
        {...extra}
      />
      {errors[key] && (
        <p id={`${id}-${key}-error`} className={`mt-1 text-[0.8125rem] ${RED}`}>
          {errors[key]}
        </p>
      )}
    </div>
  );
  const quiet =
    "inline-flex h-10 items-center rounded-lg border border-line-strong bg-canvas px-4 text-[0.875rem] font-medium hover:border-ink disabled:opacity-60";

  return (
    <form
      onSubmit={(event) => void submit(event)}
      noValidate
      className="dash-rise grid min-w-0 gap-5 p-5 sm:p-7"
    >
      <h2 className="text-[1.25rem] font-semibold">Edit profile</h2>
      <div className="flex min-w-0 flex-wrap items-center gap-4">
        {photo ? (
          <img src={photo} alt="" className="size-20 rounded-2xl object-cover" />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-20 place-items-center rounded-2xl bg-ink font-mono text-[1.5rem] font-medium text-canvas"
          >
            {initials(values.name)}
          </span>
        )}
        <input
          ref={picker}
          id={`${id}-photo`}
          type="file"
          accept="image/*"
          aria-label="Your photo"
          className="sr-only"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            squarePhoto(file).then(
              (next) => {
                setPhoto(next);
                setErrors((all) => ({ ...all, photo: "" }));
              },
              (error: unknown) =>
                setErrors((all) => ({
                  ...all,
                  photo: error instanceof Error ? error.message : "That didn't work.",
                })),
            );
          }}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={quiet} onClick={() => picker.current?.click()}>
            {photo ? "Another photo" : "Add a photo"}
          </button>
          {photo && (
            <button type="button" className={quiet} onClick={() => setPhoto("")}>
              Remove it
            </button>
          )}
        </div>
        {errors.photo && <p className={`text-[0.8125rem] ${RED}`}>{errors.photo}</p>}
      </div>
      <fieldset className="min-w-0">
        <legend className="text-[0.875rem] font-medium">Cover</legend>
        <div className="mt-2 flex flex-wrap gap-2.5">
          {COVERS.map((one) => (
            <label key={one} className="cursor-pointer">
              <input
                type="radio"
                name={`${id}-cover`}
                checked={cover === one}
                onChange={() => setCover(one)}
                className="peer sr-only"
              />
              <span className="block h-11 w-20 overflow-hidden rounded-lg border-2 border-transparent outline-offset-2 peer-checked:border-ink peer-focus-visible:outline-2 peer-focus-visible:outline-signal">
                <Cover cover={one} days={[]} />
              </span>
              <span className="mt-1 block text-center text-[0.75rem] text-muted capitalize">
                {one}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        {field("name", "Name", PROFILE_LIMITS.name, { autoComplete: "name" })}
        {field("headline", "Headline", LIMITS.headline, {
          placeholder: "Backend engineer in the making",
          autoComplete: "off",
        })}
        {field("college", "College", PROFILE_LIMITS.college, { autoComplete: "organization" })}
        {field("city", "City", PROFILE_LIMITS.city, { autoComplete: "address-level2" })}
        {field("github", "GitHub username", 39, {
          placeholder: "your-username",
          autoComplete: "off",
        })}
        {field("linkedin", "LinkedIn", 200, {
          placeholder: "linkedin.com/in/your-name",
          autoComplete: "off",
        })}
        {field("site", "Website", 200, { placeholder: "your-name.dev", autoComplete: "url" })}
      </div>
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={`${id}-about`} className="text-[0.875rem] font-medium">
            About you
          </label>
          <span
            className={`font-mono text-[0.75rem] tabular-nums ${values.about.length > PROFILE_LIMITS.about ? RED : "text-muted"}`}
          >
            {values.about.length}/{PROFILE_LIMITS.about}
          </span>
        </div>
        <textarea
          id={`${id}-about`}
          value={values.about}
          onChange={(event) => set("about")(event.target.value)}
          rows={3}
          placeholder="What you're learning, what you've built, and what you're looking for."
          aria-invalid={Boolean(errors.about)}
          className="mt-1.5 w-full resize-y rounded-lg border border-line-strong bg-canvas px-3 py-2 text-[0.9375rem] focus:border-ink focus:outline-none aria-invalid:border-[#b91c1c]"
        />
        {errors.about && <p className={`mt-1 text-[0.8125rem] ${RED}`}>{errors.about}</p>}
      </div>
      {errors.form && (
        <p role="alert" className={`text-[0.8125rem] ${RED}`}>
          {errors.form}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 items-center rounded-lg bg-ink px-5 text-[0.875rem] font-semibold text-canvas hover:bg-ink/85 disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save profile"}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className={quiet}>
          Cancel
        </button>
      </div>
    </form>
  );
}
