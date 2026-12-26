import { useEffect, useRef, useState, type FormEvent } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { Tabs } from "@/components/ui/Tabs";
import { links, pageHref, type AuthMode } from "@/config/site";
import { useSearchParam } from "@/hooks/useSearchParam";
import {
  defaultAuthConfig,
  focusField,
  homeWhenSignedIn,
  PROVIDERS,
  providerUrl,
  type AuthConfig,
  type AuthOutcome,
  type Field,
  type FieldErrors,
  type Provider,
} from "./auth";
import { PasswordField, TextField } from "./fields";
import {
  EMPTY,
  FAILED,
  MODES,
  SIGN_IN_ERROR_CODES,
  SIGN_IN_ERRORS,
  type Notice,
  type SignInError,
  type Values,
} from "./modes";
import { ProfileFields, TermsField } from "./ProfileFields";
import { ProviderButtons } from "./ProviderButtons";
import { cardLink, CheckEmail, NoticeBox, Spinner, Waitlisted } from "./ui";

const MODE_IDS: readonly AuthMode[] = ["signup", "login", "institution"];

type AccountType = "personal" | "college";
type PersonalMode = Exclude<AuthMode, "institution">;

const ACCOUNT_TYPES = [
  { id: "personal", label: "Personal" },
  { id: "college", label: "College" },
] as const satisfies readonly { id: AccountType; label: string }[];

const PERSONAL_MODES = [
  { id: "signup", label: "Sign up" },
  { id: "login", label: "Log in" },
] as const satisfies readonly { id: PersonalMode; label: string }[];

/** Field order on the page, so the first field with a problem gets focus. */
const FIELD_ORDER: readonly Field[] = [
  "name",
  "email",
  "dateOfBirth",
  "role",
  "schoolClass",
  "degree",
  "track",
  "jobRole",
  "password",
  "confirmPassword",
  "acceptTerms",
];

/**
 * The white account card. Students joining on their own sign up or log in with an email or
 * with Google, Microsoft or GitHub; students whose college runs Witness log in with the college
 * email and password the college gave them. The form shown lives in the address bar
 * (`?mode=login`, `?mode=institution`), so each can be linked to directly.
 */
export function AuthCard({ config = defaultAuthConfig }: { config?: AuthConfig }) {
  const [mode, setMode] = useSearchParam<AuthMode>("mode", MODE_IDS, "signup");
  // Coming back from the college form returns to whichever personal form was open last.
  const [lastPersonal, setLastPersonal] = useState<PersonalMode>(
    mode === "login" ? "login" : "signup",
  );
  const [values, setValues] = useState<Values>(EMPTY);
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [waitlisted, setWaitlisted] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  // A sign-in with Google, Microsoft or GitHub that didn't work comes back with ?error=.
  const [signInError, setSignInError] = useSearchParam<SignInError>(
    "error",
    SIGN_IN_ERROR_CODES,
    "none",
  );

  // Coming back with the browser's Back button after leaving for a provider restores this page
  // from memory, still busy; make it usable again.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) setBusy(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  // A student who is signed in already goes on to their dashboard instead of logging in again.
  useEffect(() => {
    let live = true;
    void homeWhenSignedIn(config).then((home) => {
      if (live && home) window.location.replace(home);
    });
    return () => {
      live = false;
    };
  }, [config]);

  const spec = MODES[mode];
  const accountType: AccountType = mode === "institution" ? "college" : "personal";

  // Problems show once the student has tried to submit, then update as they type. The server's
  // reasons (a taken email, a wrong password) show until that field is edited.
  const errors: FieldErrors = attempted ? spec.validate(values) : {};
  for (const field of FIELD_ORDER) {
    const message = serverErrors[field];
    if (message) errors[field] = message;
  }

  function switchMode(next: AuthMode) {
    if (next === mode) return;
    setMode(next);
    if (next !== "institution") setLastPersonal(next);
    // The email carries over between forms; passwords never do.
    setValues((current) => ({ ...current, password: "", confirmPassword: "" }));
    setAttempted(false);
    setServerErrors({});
    setNotice(null);
    setSignInError("none");
  }

  function edit<F extends Field>(field: F, value: Values[F]) {
    setValues((current) => ({ ...current, [field]: value }));
    if (serverErrors[field]) setServerErrors((current) => ({ ...current, [field]: undefined }));
  }

  function focus(field: Field) {
    focusField(form.current, field);
  }

  // The provider's reason shows until the student does something else.
  const shown: Notice | null =
    notice ??
    (signInError === "none" ? null : { tone: "error", message: SIGN_IN_ERRORS[signInError] });

  function handle(outcome: AuthOutcome) {
    switch (outcome.kind) {
      case "signed-in":
        window.location.assign(outcome.redirect);
        return;
      case "check-email":
        setSentTo(values.email.trim());
        return;
      case "waitlisted":
        setWaitlisted(true);
        return;
      case "not-open":
        setNotice(spec.notOpen);
        return;
      case "rejected": {
        const first = FIELD_ORDER.find((field) => outcome.fields?.[field]);
        if (first && outcome.fields) {
          setServerErrors(outcome.fields);
          focus(first);
        } else {
          setNotice({ tone: "error", message: outcome.message ?? FAILED.message });
        }
      }
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setAttempted(true);
    setServerErrors({});
    setNotice(null);
    setSignInError("none");
    const problems = spec.validate(values);
    const first = FIELD_ORDER.find((field) => problems[field]);
    if (first) {
      focus(first);
      return;
    }
    setBusy(true);
    try {
      handle(await spec.send(values, config));
    } catch {
      setNotice(FAILED);
    } finally {
      setBusy(false);
    }
  }

  function withProvider(provider: Provider) {
    if (!spec.providers) return;
    const url = providerUrl(provider, spec.providers, config);
    if (!url) {
      const name = PROVIDERS.find((item) => item.id === provider)?.name ?? provider;
      setNotice({
        tone: "info",
        message: `Witness accounts open soon, so ${name} sign-in isn't connected yet.`,
        demo: true,
      });
      return;
    }
    // The accounts API takes over from here and sends the student back when done.
    setBusy(true);
    window.location.assign(url);
  }

  if (sentTo) {
    return (
      <Card footer={false}>
        <CheckEmail
          email={sentTo}
          onChangeEmail={() => {
            setSentTo(null);
            setValues((current) => ({ ...current, password: "", confirmPassword: "" }));
          }}
        />
      </Card>
    );
  }

  if (waitlisted) {
    return (
      <Card footer={false}>
        <Waitlisted name={values.name} email={values.email} />
      </Card>
    );
  }

  return (
    <Card>
      <Tabs
        items={ACCOUNT_TYPES}
        value={accountType}
        onChange={(type) => switchMode(type === "college" ? "institution" : lastPersonal)}
        label="How you're joining"
        idPrefix="auth-type"
        controls="auth-panel"
        variant="segment"
      />

      <div id="auth-panel" role="tabpanel" aria-labelledby={`auth-type-${accountType}`}>
        {accountType === "personal" && (
          <Tabs
            items={PERSONAL_MODES}
            value={mode as PersonalMode}
            onChange={switchMode}
            label="Your account"
            idPrefix="auth-mode"
            controls="auth-form"
            variant="underline"
            className="mt-5"
          />
        )}

        <div
          id="auth-form"
          role={accountType === "personal" ? "tabpanel" : undefined}
          aria-labelledby={accountType === "personal" ? `auth-mode-${mode}` : undefined}
          className="mt-6"
        >
          <HoverHeading
            as="h1"
            id="auth-title"
            className="text-[1.625rem] leading-tight font-[650] tracking-[-0.02em]"
          >
            {spec.title}
          </HoverHeading>
          <p className="mt-1.5 text-[0.9375rem] text-muted">{spec.lead}</p>

          {spec.providers && (
            <div className="mt-6">
              <ProviderButtons intent={spec.providers} disabled={busy} onChoose={withProvider} />
              <p className="mt-5 flex items-center gap-3 text-[0.8125rem] text-muted">
                <span aria-hidden="true" className="h-px flex-1 bg-line" />
                or with your email
                <span aria-hidden="true" className="h-px flex-1 bg-line" />
              </p>
            </div>
          )}

          <form
            ref={form}
            onSubmit={onSubmit}
            noValidate
            aria-labelledby="auth-title"
            aria-busy={busy}
            // Sign-up's fields sit two to a row when the card is wide enough; log-in stays one column.
            className={
              spec.signUp
                ? "mt-5 grid items-start gap-4 @md:grid-cols-2"
                : "mt-5 flex flex-col gap-4"
            }
          >
            {spec.signUp && (
              <TextField
                label="Full name"
                name="name"
                autoComplete="name"
                value={values.name}
                onChange={(event) => edit("name", event.target.value)}
                error={errors.name}
              />
            )}
            <TextField
              label={spec.emailLabel}
              name="email"
              type="email"
              inputMode="email"
              autoComplete={mode === "institution" ? "username" : "email"}
              autoCapitalize="none"
              spellCheck={false}
              placeholder={spec.emailPlaceholder}
              value={values.email}
              onChange={(event) => edit("email", event.target.value)}
              error={errors.email}
            />
            {spec.signUp && <ProfileFields values={values} errors={errors} onChange={edit} />}
            <div>
              <PasswordField
                // A fresh field per form, so a revealed password is hidden again after switching.
                key={mode}
                label={spec.passwordLabel}
                name="password"
                autoComplete={spec.passwordAutocomplete}
                value={values.password}
                onChange={(event) => edit("password", event.target.value)}
                error={errors.password}
                showRules={spec.passwordRules}
              />
              {mode === "login" && (
                <p className="mt-2 text-right text-[0.8125rem]">
                  <a
                    href={pageHref("continue", { from: "auth", query: "?step=forgot" })}
                    className={cardLink}
                  >
                    Forgot your password?
                  </a>
                </p>
              )}
            </div>
            {spec.signUp && (
              <>
                <PasswordField
                  label="Confirm password"
                  name="confirmPassword"
                  autoComplete="new-password"
                  value={values.confirmPassword}
                  onChange={(event) => edit("confirmPassword", event.target.value)}
                  error={errors.confirmPassword}
                />
                <div className="@md:col-span-2">
                  <TermsField
                    checked={values.acceptTerms}
                    onChange={(checked) => edit("acceptTerms", checked)}
                    error={errors.acceptTerms}
                    from="auth"
                  />
                </div>
              </>
            )}

            {shown && (
              <div className="@md:col-span-2">
                <NoticeBox notice={shown} />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="mt-1 inline-flex @md:col-span-2 h-11 items-center justify-center gap-2 rounded-lg bg-ink text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85 disabled:cursor-progress disabled:bg-ink/70"
            >
              {busy && <Spinner />}
              {busy ? spec.busy : spec.submit}
            </button>
          </form>

          {mode === "institution" && <CollegeHelp />}
        </div>
      </div>
    </Card>
  );
}

/** The white card. On wide screens it fills its column, and its last line sits at the bottom. */
function Card({ children, footer = true }: { children: React.ReactNode; footer?: boolean }) {
  return (
    // The form half of the account page's panel (the page draws its frame), always light. A
    // container, so fields sit two to a row only when the card itself is wide enough.
    <div className="theme-light @container flex flex-1 flex-col bg-canvas p-6 text-ink sm:p-10">
      {children}
      {footer && (
        <div className="mt-auto pt-7">
          <p className="border-t border-line pt-5 text-center text-[0.875rem] text-muted">
            Not ready yet?{" "}
            <a href={links.homeFromAccount("#tracks")} className={cardLink}>
              Try the demo without an account
            </a>
          </p>
        </div>
      )}
    </div>
  );
}

function CollegeHelp() {
  return (
    <div className="mt-6 rounded-xl border border-line bg-surface p-4 text-[0.875rem] leading-relaxed">
      <p className="font-medium text-ink">Don&apos;t have these details?</p>
      <p className="mt-1 text-muted">
        Ask your class coordinator or your college&apos;s Witness admin. Logging in for the first
        time? Use the temporary password they sent, and you&apos;ll choose your own next.
      </p>
      <p className="mt-3 border-t border-line pt-3 text-muted">
        College not on Witness yet?{" "}
        <a href={links.homeFromAccount("#colleges")} className={cardLink}>
          Bring it to your college
        </a>
      </p>
    </div>
  );
}
