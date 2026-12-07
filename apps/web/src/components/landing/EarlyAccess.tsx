import { useId, useState, type FormEvent } from "react";
import { Container } from "@/components/ui/Container";
import { isValidEmail, requestEarlyAccess } from "@/lib/early-access";
import { HoverHeading } from "@/components/effects/HoverHeading";

type Status = "idle" | "submitting" | "done" | "error";

export function EarlyAccess({
  endpoint = import.meta.env.VITE_EARLY_ACCESS_ENDPOINT,
}: {
  endpoint?: string | undefined;
}) {
  return (
    <section
      id="early-access"
      aria-labelledby="early-access-title"
      className="scroll-mt-16 border-t border-line py-20 sm:py-24 lg:py-28"
    >
      <Container>
        <div className="grid gap-10 rounded-2xl border border-line-strong/70 bg-canvas p-6 sm:p-10 md:grid-cols-2 md:items-end lg:p-14">
          <div className="max-w-xl">
            <HoverHeading
              id="early-access-title"
              className="text-[clamp(1.875rem,1.4rem+1.8vw,2.75rem)] leading-[1.1] font-[650] tracking-[-0.025em] text-ink"
            >
              Get early access
            </HoverHeading>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
              {endpoint
                ? "Witness is opening to students in batches. Leave your email and we'll invite you as places open."
                : "Witness is opening to students in batches. Public sign-ups open soon."}
            </p>
          </div>
          {endpoint ? (
            <SignupForm endpoint={endpoint} />
          ) : (
            <p className="text-muted md:text-right">Sign-ups open soon.</p>
          )}
        </div>
      </Container>
    </section>
  );
}

function SignupForm({ endpoint }: { endpoint: string }) {
  const inputId = useId();
  const messageId = useId();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [invalid, setInvalid] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidEmail(email)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setStatus("submitting");
    try {
      await requestEarlyAccess(endpoint, email);
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <p role="status" className="text-ink">
        You're on the list. We'll email {email.trim()} when your place opens.
      </p>
    );
  }

  const message = invalid
    ? "Enter an email address like name@college.edu."
    : status === "error"
      ? "Your email wasn't saved. Check your connection and request access again."
      : null;

  return (
    <form onSubmit={onSubmit} noValidate className="w-full">
      <label htmlFor={inputId} className="text-[0.9375rem] font-medium text-ink">
        Email address
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input
          id={inputId}
          type="email"
          name="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={254}
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={invalid || undefined}
          aria-describedby={message ? messageId : undefined}
          placeholder="name@college.edu"
          className="h-10 min-w-0 flex-1 rounded-md border border-line-strong bg-canvas px-3 text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === "submitting"}
          className="h-10 rounded-md bg-ink px-4 text-[0.9375rem] font-medium text-canvas transition-colors hover:bg-ink/85 disabled:opacity-60"
        >
          {status === "submitting" ? "Requesting access" : "Request access"}
        </button>
      </div>
      {message && (
        <p id={messageId} role="alert" className="mt-2 text-[0.875rem] text-signal">
          {message}
        </p>
      )}
    </form>
  );
}
