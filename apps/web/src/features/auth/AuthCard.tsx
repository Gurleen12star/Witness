import { useRef, useState, type FormEvent } from "react";
import { Tabs } from "@/components/ui/Tabs";
import { links, type AuthMode } from "@/config/site";
import { useSearchParam } from "@/hooks/useSearchParam";
import {
  logIn,
  signUp,
  validateLogIn,
  validateSignUp,
  type AuthConfig,
  type AuthOutcome,
  type Field,
  type FieldErrors,
} from "./auth";
import { PasswordField, TextField } from "./fields";
import { HoverHeading } from "@/components/effects/HoverHeading";

const MODES = [
  { id: "signup", label: "Sign up" },
  { id: "login", label: "Log in" },
] as const satisfies readonly { id: AuthMode; label: string }[];

const MODE_IDS = MODES.map((mode) => mode.id);

const COPY: Record<AuthMode, { title: string; lead: string; submit: string; busy: string }> = {
  signup: {
    title: "Create your account",
    lead: "Learn to code, not to prompt. It takes a minute.",
    submit: "Create account",
    busy: "Creating your account",
  },
  login: {
    title: "Welcome back",
    lead: "Log in to pick up where you left off.",
    submit: "Log in",
    busy: "Logging you in",
  },
};

/** Field order, so the first field with a problem gets focus. */
const FIELD_ORDER: readonly Field[] = ["name", "email", "password"];

type Notice = { tone: "error" | "info"; message: string; demo?: boolean };

const NOT_OPEN: Record<AuthMode, Notice> = {
  signup: {
    tone: "info",
    message: "Witness accounts open soon, so nothing was sent yet.",
    demo: true,
  },
  login: {
    tone: "info",
    message: "Witness accounts open soon, so there's nothing to log in to yet.",
    demo: true,
  },
};

const FAILED: Notice = {
  tone: "error",
  message: "We couldn't reach Witness. Check your connection and try again.",
};

const defaultConfig: AuthConfig = {
  authEndpoint: import.meta.env.VITE_AUTH_ENDPOINT,
  earlyAccessEndpoint: import.meta.env.VITE_EARLY_ACCESS_ENDPOINT,
};

/**
 * The white account card: sign up or log in, chosen with tabs and kept in the address bar
 * (`?mode=login`) so each can be linked to directly.
 */
export function AuthCard({ config = defaultConfig }: { config?: AuthConfig }) {
  const [mode, setMode] = useSearchParam<AuthMode>("mode", MODE_IDS, "signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [waitlisted, setWaitlisted] = useState(false);
  const fields = useRef<Partial<Record<Field, HTMLInputElement | null>>>({});

  const copy = COPY[mode];
  // Problems show once the student has tried to submit, then update as they type.
  const errors: FieldErrors = attempted
    ? mode === "signup"
      ? validateSignUp({ name, email, password })
      : validateLogIn({ email, password })
    : {};
  // The server's reasons (a taken email, a wrong password) show until that field is edited.
  for (const field of FIELD_ORDER) {
    const message = serverErrors[field];
    if (message) errors[field] = message;
  }

  function switchMode(next: AuthMode) {
    setMode(next);
    // The email carries over between the two forms; the password never does.
    setPassword("");
    setAttempted(false);
    setServerErrors({});
    setNotice(null);
  }

  function focusFirst(problems: FieldErrors) {
    const first = FIELD_ORDER.find((field) => problems[field]);
    if (first) fields.current[first]?.focus();
  }

  function handle(outcome: AuthOutcome) {
    switch (outcome.kind) {
      case "signed-in":
        window.location.assign(outcome.redirect);
        return;
      case "waitlisted":
        setWaitlisted(true);
        return;
      case "not-open":
        setNotice(NOT_OPEN[mode]);
        return;
      case "rejected":
        if (outcome.field) {
          setServerErrors({ [outcome.field]: outcome.message });
          fields.current[outcome.field]?.focus();
        } else {
          setNotice({ tone: "error", message: outcome.message });
        }
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setAttempted(true);
    setServerErrors({});
    setNotice(null);
    const problems =
      mode === "signup"
        ? validateSignUp({ name, email, password })
        : validateLogIn({ email, password });
    if (Object.keys(problems).length > 0) {
      focusFirst(problems);
      return;
    }
    setBusy(true);
    try {
      handle(
        mode === "signup"
          ? await signUp({ name, email, password }, config)
          : await logIn({ email, password }, config),
      );
    } catch {
      setNotice(FAILED);
    } finally {
      setBusy(false);
    }
  }

  // Edits clear the server's complaint about that field.
  const edit = (field: Field, set: (value: string) => void) => (value: string) => {
    set(value);
    if (serverErrors[field]) {
      setServerErrors((current) => ({ ...current, [field]: undefined }));
    }
  };

  return (
    <div className="theme-light rounded-[1.25rem] bg-canvas p-6 text-ink shadow-[0_24px_60px_-30px_rgb(0_0_0/0.28),0_0_0_1px_rgb(0_0_0/0.08)] sm:p-9">
      {waitlisted ? (
        <Waitlisted name={name} email={email} />
      ) : (
        <>
          <Tabs
            items={MODES}
            value={mode}
            onChange={switchMode}
            label="Account"
            idPrefix="auth-mode"
            controls="auth-panel"
            variant="segment"
          />
          <div
            id="auth-panel"
            role="tabpanel"
            aria-labelledby={`auth-mode-${mode}`}
            className="mt-7"
          >
            <HoverHeading
              as="h1"
              id="auth-title"
              className="text-[1.625rem] leading-tight font-[650] tracking-[-0.02em]"
            >
              {copy.title}
            </HoverHeading>
            <p className="mt-1.5 text-[0.9375rem] text-muted">{copy.lead}</p>

            <form
              onSubmit={onSubmit}
              noValidate
              aria-labelledby="auth-title"
              aria-busy={busy}
              className="mt-6 flex flex-col gap-4"
            >
              {mode === "signup" && (
                <TextField
                  label="Full name"
                  name="name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => edit("name", setName)(event.target.value)}
                  error={errors.name}
                  inputRef={(element) => {
                    fields.current.name = element;
                  }}
                />
              )}
              <TextField
                label="Email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="name@college.edu"
                value={email}
                onChange={(event) => edit("email", setEmail)(event.target.value)}
                error={errors.email}
                inputRef={(element) => {
                  fields.current.email = element;
                }}
              />
              <PasswordField
                // A fresh field per mode, so a revealed password is hidden again after switching.
                key={mode}
                label="Password"
                name="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => edit("password", setPassword)(event.target.value)}
                error={errors.password}
                showRules={mode === "signup"}
                inputRef={(element) => {
                  fields.current.password = element;
                }}
              />

              {notice && <NoticeBox notice={notice} />}

              <button
                type="submit"
                disabled={busy}
                className="mt-2 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-ink text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85 disabled:cursor-progress disabled:bg-ink/70"
              >
                {busy && <Spinner />}
                {busy ? copy.busy : copy.submit}
              </button>
            </form>

            {mode === "signup" && (
              <p className="mt-4 text-[0.8125rem] leading-relaxed text-muted">
                Your code stays yours.{" "}
                <a
                  href={links.homeFromAccount("#privacy")}
                  className="font-medium text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink"
                >
                  See how Witness handles it
                </a>
                .
              </p>
            )}

            <p className="mt-6 border-t border-line pt-5 text-center text-[0.9375rem] text-muted">
              {mode === "signup" ? "Already have an account? " : "New to Witness? "}
              <button
                type="button"
                onClick={() => switchMode(mode === "signup" ? "login" : "signup")}
                className="font-medium text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink"
              >
                {mode === "signup" ? "Log in" : "Create an account"}
              </button>
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function NoticeBox({ notice }: { notice: Notice }) {
  return (
    <div
      role={notice.tone === "error" ? "alert" : "status"}
      className={`rounded-lg border px-3.5 py-3 text-[0.875rem] leading-relaxed ${
        notice.tone === "error"
          ? "border-signal/40 bg-signal-soft text-ink"
          : "border-line bg-surface text-ink"
      }`}
    >
      {notice.message}
      {notice.demo && (
        <>
          {" "}
          <a
            href={links.homeFromAccount("#tracks")}
            className="font-medium underline decoration-line-strong underline-offset-2 hover:decoration-ink"
          >
            Try the demo meanwhile
          </a>
          .
        </>
      )}
    </div>
  );
}

function Waitlisted({ name, email }: { name: string; email: string }) {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return (
    <div role="status" className="py-4 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-success-soft text-success">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none">
          <path
            d="m5 12.5 4.5 4.5L19 7.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <div className="mt-5">
        <HoverHeading as="h1" className="text-[1.5rem] leading-tight font-[650] tracking-[-0.02em]">
          {`You're on the list${first ? `, ${first}` : ""}.`}
        </HoverHeading>
      </div>
      <p className="mx-auto mt-2 max-w-xs text-[0.9375rem] text-muted">
        Witness accounts open in batches. We'll email {email.trim()} when yours is ready.
      </p>
      <a
        href={links.homeFromAccount("#tracks")}
        className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-ink px-5 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85"
      >
        Try the demo meanwhile
      </a>
    </div>
  );
}

function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 animate-spin" fill="none">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
