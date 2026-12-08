import { useEffect, useRef, useState, type FormEvent } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { useArrival } from "./arrival";
import { Container } from "@/components/ui/Container";
import { pageHref } from "@/config/site";
import {
  defaultAuthConfig,
  focusField,
  PROVIDERS,
  validateProfile,
  TERMS_MESSAGE,
  type AuthConfig,
  type Field,
  type FieldErrors,
} from "./auth";
import { isValidEmail } from "@/lib/early-access";
import {
  confirmEmail,
  finishSignUp,
  readPendingSignUp,
  requestReset,
  resetPassword,
  type FinishInput,
  type PendingSignUp,
  type StepResult,
} from "./continue-api";
import { PasswordField, TextField } from "./fields";
import { FAILED, type Notice } from "./modes";
import { ProfileFields, TermsField } from "./ProfileFields";
import {
  CardTitle,
  cardLink,
  NoticeBox,
  primaryButton,
  ResultCard,
  Spinner,
  WhiteCard,
} from "./ui";
import { isStrongEnough, PASSWORD_MESSAGE } from "@witness/shared";

const home = pageHref("home", { from: "continue" });
// A new account goes on to set up its learning; the page shows the plan if that's done already.
const setUp = pageHref("start", { from: "continue" });
const signUpPage = pageHref("auth", { from: "continue" });
const logInPage = pageHref("auth", { from: "continue", query: "?mode=login" });
const forgotPage = pageHref("continue", { from: "continue", query: "?step=forgot" });

/**
 * The page links from emails and providers lead to: confirming an email, choosing a new password,
 * asking for a reset link, and finishing a first sign-in with Google, Microsoft or GitHub. Its
 * prerendered HTML is a neutral "one moment", so no step's form flashes before the right one.
 */
export function ContinuePage({ config = defaultAuthConfig }: { config?: AuthConfig }) {
  const arrived = useArrival();
  const ready = arrived !== null;
  const step = arrived?.step ?? null;
  const token = arrived?.token ?? "";
  return (
    <PageShell page="continue">
      <main id="main" className="relative overflow-x-clip">
        <Container className="flex justify-center pt-8 pb-20 sm:pt-14">
          <div className="w-full max-w-md">
            <WhiteCard>
              {!ready && <Waiting />}
              {ready && step === "verify" && <VerifyStep config={config} token={token} />}
              {ready && step === "reset" && <ResetStep config={config} token={token} />}
              {ready && step === "forgot" && <ForgotStep config={config} />}
              {ready && step === "finish" && <FinishStep config={config} />}
              {ready && step === null && (
                <ResultCard
                  kind="problem"
                  title="Nothing to do here"
                  action={{ label: "Sign up or log in", href: signUpPage }}
                >
                  This page finishes steps that start from an email or a sign-in. Open the link
                  again, or start from the sign-up page.
                </ResultCard>
              )}
            </WhiteCard>
          </div>
        </Container>
      </main>
    </PageShell>
  );
}

function Waiting() {
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-3 py-8 text-[0.9375rem] text-muted"
    >
      <Spinner />
      One moment
      <noscript>
        <p className="mt-2 text-center text-ink">Turn on JavaScript in your browser to continue.</p>
      </noscript>
    </div>
  );
}

/** Runs a request once, even under React's development double-mount, and tracks its state. */
function useOnce<T>(run: () => Promise<StepResult<T>>) {
  const [state, setState] = useState<
    | { status: "working" }
    | { status: "done"; value: T }
    | { status: "refused"; message: string; code: string }
    | { status: "failed" }
  >({ status: "working" });
  const started = useRef(false);
  const attempt = useRef(0);
  const [retries, setRetries] = useState(0);
  useEffect(() => {
    if (started.current && attempt.current === retries) return;
    started.current = true;
    attempt.current = retries;
    setState({ status: "working" });
    run()
      .then((result) =>
        setState(
          result.ok
            ? { status: "done", value: result.value }
            : { status: "refused", message: result.error.message, code: result.error.code },
        ),
      )
      .catch(() => setState({ status: "failed" }));
    // `run` is stable for the page's life; only an explicit retry runs it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retries]);
  return { state, retry: () => setRetries((n) => n + 1) };
}

function RetryCard({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="py-2 text-center">
      <ResultCard kind="problem" title="We couldn't reach Witness">
        {FAILED.message}
      </ResultCard>
      <button type="button" onClick={onRetry} className={`mt-6 ${primaryButton}`}>
        Try again
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------------ Confirming an email */

function VerifyStep({ config, token }: { config: AuthConfig; token: string }) {
  const { state, retry } = useOnce(() =>
    token
      ? confirmEmail(config, token)
      : Promise.resolve({
          ok: false as const,
          error: { code: "invalid_link", message: "", fields: {} },
        }),
  );
  if (state.status === "working") return <Waiting />;
  if (state.status === "failed") return <RetryCard onRetry={retry} />;
  if (state.status === "done") {
    return (
      <ResultCard
        kind="done"
        title={`Welcome to Witness${state.value ? `, ${state.value}` : ""}`}
        action={{ label: "Set up my learning", href: setUp }}
      >
        Your email is confirmed and your account is ready. You're signed in on this device.
      </ResultCard>
    );
  }
  if (state.code === "account_exists") {
    return (
      <ResultCard
        kind="problem"
        title="You already have an account"
        action={{ label: "Log in", href: logInPage }}
      >
        This email already has a Witness account. Log in to it instead.
      </ResultCard>
    );
  }
  return (
    <ResultCard
      kind="problem"
      title="This link doesn't work any more"
      action={{ label: "Sign up again", href: signUpPage }}
    >
      Confirmation links work once, for 24 hours. Sign up again to get a new one, or log in if you
      already confirmed.
    </ResultCard>
  );
}

/* ------------------------------------------------------------------- Asking for a reset link */

function ForgotStep({ config }: { config: AuthConfig }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setNotice(null);
    if (!isValidEmail(email)) {
      setError("Enter the email you signed up with.");
      input.current?.focus();
      return;
    }
    setBusy(true);
    try {
      const result = await requestReset(config, email);
      if (result.ok) setSent(true);
      else setNotice({ tone: "error", message: result.error.message });
    } catch {
      setNotice(FAILED);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <ResultCard
        kind="mail"
        title="Check your email"
        action={{ label: "Back to log in", href: logInPage }}
      >
        If an account uses <span className="font-medium break-all text-ink">{email.trim()}</span>,
        we sent it a link to choose a new password. The link works for one hour.
      </ResultCard>
    );
  }
  return (
    <>
      <CardTitle
        title="Forgot your password?"
        lead="Enter your email and we'll send you a link to choose a new one."
      />
      <form
        onSubmit={onSubmit}
        noValidate
        aria-labelledby="card-title"
        aria-busy={busy}
        className="mt-6 flex flex-col gap-4"
      >
        <TextField
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setError(undefined);
          }}
          error={error}
          inputRef={input}
        />
        {notice && <NoticeBox notice={notice} />}
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy && <Spinner />}
          {busy ? "Sending the link" : "Send the link"}
        </button>
      </form>
      <p className="mt-5 text-center text-[0.875rem] text-muted">
        Remembered it?{" "}
        <a href={logInPage} className={cardLink}>
          Log in
        </a>
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ Choosing a new password */

function ResetStep({ config, token }: { config: AuthConfig; token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [expired, setExpired] = useState(!token);
  const passwordInput = useRef<HTMLInputElement>(null);
  const confirmInput = useRef<HTMLInputElement>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setNotice(null);
    const problems: typeof errors = {};
    if (!isStrongEnough(password)) problems.password = PASSWORD_MESSAGE;
    if (!confirm) problems.confirm = "Type your new password again.";
    else if (confirm !== password) problems.confirm = "The passwords don't match.";
    setErrors(problems);
    if (problems.password) return passwordInput.current?.focus();
    if (problems.confirm) return confirmInput.current?.focus();
    setBusy(true);
    try {
      const result = await resetPassword(config, token, password);
      if (result.ok) setDone(result.value);
      else if (result.error.code === "invalid_link") setExpired(true);
      else if (result.error.fields.password) {
        setErrors({ password: result.error.fields.password });
        passwordInput.current?.focus();
      } else setNotice({ tone: "error", message: result.error.message });
    } catch {
      setNotice(FAILED);
    } finally {
      setBusy(false);
    }
  }

  if (expired) {
    return (
      <ResultCard
        kind="problem"
        title="This link doesn't work any more"
        action={{ label: "Ask for a new link", href: forgotPage }}
      >
        Reset links work once, for one hour, and only the newest one works.
      </ResultCard>
    );
  }
  if (done !== null) {
    return (
      <ResultCard
        kind="done"
        title="Your password is changed"
        action={{ label: "Continue to Witness", href: home }}
      >
        You're signed in on this device, and signed out everywhere else.
      </ResultCard>
    );
  }
  return (
    <>
      <CardTitle title="Choose a new password" lead="You'll be signed out on every other device." />
      <form
        onSubmit={onSubmit}
        noValidate
        aria-labelledby="card-title"
        aria-busy={busy}
        className="mt-6 flex flex-col gap-4"
      >
        <PasswordField
          label="New password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
          showRules
          inputRef={passwordInput}
        />
        <PasswordField
          label="Confirm new password"
          name="confirmPassword"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          error={errors.confirm}
          inputRef={confirmInput}
        />
        {notice && <NoticeBox notice={notice} />}
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy && <Spinner />}
          {busy ? "Saving your password" : "Save password"}
        </button>
      </form>
    </>
  );
}

/* ------------------------------------------------- Finishing a first sign-in with a provider */

const FINISH_ORDER: readonly Field[] = [
  "name",
  "dateOfBirth",
  "role",
  "schoolClass",
  "degree",
  "track",
  "jobRole",
  "acceptTerms",
];
const EMPTY_FINISH: FinishInput = {
  name: "",
  dateOfBirth: "",
  role: "",
  schoolClass: "",
  degree: "",
  track: "",
  jobRole: "",
  acceptTerms: false,
};

function FinishStep({ config }: { config: AuthConfig }) {
  const [pending, setPending] = useState<PendingSignUp | null | "loading" | "failed">("loading");
  const [values, setValues] = useState<FinishInput>(EMPTY_FINISH);
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    readPendingSignUp(config)
      .then((found) => {
        setPending(found);
        if (found) setValues((current) => ({ ...current, name: found.name }));
      })
      .catch(() => setPending("failed"));
  }, [config]);

  const validate = (input: FinishInput): FieldErrors => {
    const errors: FieldErrors = validateProfile(input);
    if (!input.name.trim()) errors.name = "Enter your name.";
    if (!input.acceptTerms) errors.acceptTerms = TERMS_MESSAGE;
    return errors;
  };
  const errors: FieldErrors = { ...(attempted ? validate(values) : {}), ...serverErrors };

  function edit<F extends keyof FinishInput>(field: F, value: FinishInput[F]) {
    setValues((current) => ({ ...current, [field]: value }));
    if (serverErrors[field]) setServerErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setAttempted(true);
    setServerErrors({});
    setNotice(null);
    const first = FINISH_ORDER.find((field) => validate(values)[field]);
    if (first) return focusField(form.current, first);
    setBusy(true);
    try {
      const result = await finishSignUp(config, values);
      if (result.ok) return setDone(result.value);
      if (result.error.code === "invalid_link") return setPending(null);
      const fields = result.error.fields;
      const firstServer = FINISH_ORDER.find((field) => fields[field]);
      if (firstServer) {
        setServerErrors(fields);
        focusField(form.current, firstServer);
      } else {
        setNotice({ tone: "error", message: result.error.message });
      }
    } catch {
      setNotice(FAILED);
    } finally {
      setBusy(false);
    }
  }

  if (pending === "loading") return <Waiting />;
  if (pending === "failed") return <RetryCard onRetry={() => window.location.reload()} />;
  if (done !== null) {
    return (
      <ResultCard
        kind="done"
        title={`Welcome to Witness${done ? `, ${done}` : ""}`}
        action={{ label: "Set up my learning", href: setUp }}
      >
        Your account is ready, and you're signed in on this device.
      </ResultCard>
    );
  }
  if (pending === null) {
    return (
      <ResultCard
        kind="problem"
        title="This sign-in has expired"
        action={{ label: "Sign up or log in", href: signUpPage }}
      >
        Finishing a new account works for 30 minutes after signing in. Sign in again to continue.
      </ResultCard>
    );
  }

  const provider = PROVIDERS.find((item) => item.id === pending.provider)?.name ?? "your provider";
  return (
    <>
      <CardTitle
        title="Finish creating your account"
        lead={
          <>
            Signed in with {provider} as{" "}
            <span className="font-medium break-all text-ink">{pending.email}</span>. A few questions
            so Witness fits you.
          </>
        }
      />
      <form
        ref={form}
        onSubmit={onSubmit}
        noValidate
        aria-labelledby="card-title"
        aria-busy={busy}
        className="mt-6 flex flex-col gap-4"
      >
        <TextField
          label="Full name"
          name="name"
          autoComplete="name"
          value={values.name}
          onChange={(event) => edit("name", event.target.value)}
          error={errors.name}
        />
        <ProfileFields
          values={values}
          errors={errors}
          onChange={(field, value) => edit(field as keyof FinishInput, value)}
        />
        <TermsField
          checked={values.acceptTerms}
          onChange={(checked) => edit("acceptTerms", checked)}
          error={errors.acceptTerms}
          from="continue"
        />
        {notice && <NoticeBox notice={notice} />}
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy && <Spinner />}
          {busy ? "Creating your account" : "Create account"}
        </button>
      </form>
    </>
  );
}
