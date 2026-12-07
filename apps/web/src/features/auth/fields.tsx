import { useId, useState, type InputHTMLAttributes, type Ref } from "react";
import { passwordChecks } from "./auth";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className"> & {
  label: string;
  error?: string | undefined;
  inputRef?: Ref<HTMLInputElement>;
};

const inputBase =
  "h-11 w-full rounded-lg border bg-canvas px-3.5 text-[0.9375rem] text-ink transition-[border-color,box-shadow] placeholder:text-muted focus:border-ink focus:shadow-[0_0_0_3px_rgb(0_0_0/0.08)] focus:outline-none";

const borderFor = (error?: string) => (error ? "border-signal" : "border-line-strong");

/** Longest values the fields accept: the email limit from RFC 5321, generous room for the rest. */
const MAX_LENGTH = { email: 254, password: 128, text: 100 } as const;

/**
 * Phone keyboards capitalise, autocorrect and spell-check by default. In an email or password
 * that turns "ravi@" into "Ravi@" or a password into a dictionary word, so it's switched off.
 */
const literal = {
  autoCapitalize: "none",
  autoCorrect: "off",
  spellCheck: false,
} as const;

function ErrorText({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} className="mt-1.5 flex gap-1.5 text-[0.8125rem] leading-snug text-signal">
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="mt-[0.15rem] size-3.5 shrink-0"
        fill="none"
      >
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
        <path
          d="M8 4.5v4.2M8 11.2v.3"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      {message}
    </p>
  );
}

/** A labelled text input with its error message tied to it for screen readers. */
export function TextField({ label, error, inputRef, ...input }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.875rem] font-medium text-ink">
        {label}
      </label>
      <input
        maxLength={input.type === "email" ? MAX_LENGTH.email : MAX_LENGTH.text}
        {...(input.type === "email" ? literal : {})}
        {...input}
        id={id}
        ref={inputRef}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${inputBase} ${borderFor(error)}`}
      />
      {error && <ErrorText id={errorId} message={error} />}
    </div>
  );
}

type PasswordProps = Omit<FieldProps, "type"> & {
  /** Lists the password rules under the field, ticking them off while the student types. */
  showRules?: boolean;
};

/** A password input the student can reveal to check what they typed. */
export function PasswordField({
  label,
  error,
  inputRef,
  showRules = false,
  value,
  ...input
}: PasswordProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const rulesId = `${id}-rules`;
  const [visible, setVisible] = useState(false);
  const password = typeof value === "string" ? value : "";
  const describedBy = [showRules ? rulesId : "", error ? errorId : ""].filter(Boolean).join(" ");

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.875rem] font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          maxLength={MAX_LENGTH.password}
          {...literal}
          {...input}
          id={id}
          ref={inputRef}
          value={value}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`${inputBase} ${borderFor(error)} pr-[4.5rem]`}
        />
        <button
          type="button"
          onClick={() => setVisible((shown) => !shown)}
          aria-controls={id}
          // Starts with the visible word, so voice control users can say what they see.
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-1.5 right-1.5 rounded-md px-2.5 text-[0.8125rem] font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {showRules && (
        <ul id={rulesId} className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {passwordChecks(password).map((check) => (
            <li
              key={check.id}
              className={`flex items-center gap-1.5 text-[0.8125rem] transition-colors ${
                check.met ? "text-success" : "text-muted"
              }`}
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none">
                {check.met ? (
                  <path
                    d="m3.5 8.5 3 3 6-7"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : (
                  <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.4" />
                )}
              </svg>
              {check.label}
              <span className="sr-only">{check.met ? ": done" : ": not yet"}</span>
            </li>
          ))}
        </ul>
      )}
      {error && <ErrorText id={errorId} message={error} />}
    </div>
  );
}
