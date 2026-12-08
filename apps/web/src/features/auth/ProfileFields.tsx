import {
  ADULT_AGE,
  DEGREES,
  JOB_ROLES,
  ROLES,
  SCHOOL_CLASSES,
  todayInIndia,
  WORK_TRACKS,
} from "@witness/shared";
import { useSyncExternalStore } from "react";
import { pageHref, type PageId } from "@/config/site";
import { ageToday, type Field, type FieldErrors, type SignUpInput } from "./auth";
import { CheckboxField, DateField, SelectField } from "./fields";
import { cardLink } from "./ui";

export type ProfileValues = Pick<
  SignUpInput,
  "dateOfBirth" | "role" | "schoolClass" | "degree" | "track" | "jobRole"
>;

type Props = {
  values: ProfileValues;
  errors: FieldErrors;
  onChange: (field: Field, value: string) => void;
};

const noSubscription = () => () => {};
/** Today in India once the page runs; undefined in the prerendered HTML, which can't know it. */
const useToday = () =>
  useSyncExternalStore(
    noSubscription,
    () => todayInIndia(new Date()),
    () => undefined,
  );

/** What the date of birth gives, said back to the student so a typo is easy to spot. */
function ageHint(dateOfBirth: string): string | undefined {
  const age = ageToday(dateOfBirth);
  if (age === null) return undefined;
  if (age < ADULT_AGE) {
    return `You're ${age}. Students under 18 will need a parent's permission to join.`;
  }
  return `You're ${age}.`;
}

/**
 * Date of birth, then "I am a…" and the one follow-up question for that answer: what they study,
 * tech or non-tech and their role, or their class. Questions for other answers stay hidden
 * (and aren't sent), so the form stays short.
 */
export function ProfileFields({ values, errors, onChange }: Props) {
  const today = useToday();

  return (
    <>
      <DateField
        label="Date of birth"
        name="bday"
        autoComplete="bday"
        max={today}
        value={values.dateOfBirth}
        onChange={(event) => onChange("dateOfBirth", event.target.value)}
        hint={ageHint(values.dateOfBirth)}
        error={errors.dateOfBirth}
      />

      <SelectField
        label="I am a"
        name="role"
        placeholder="Choose one"
        options={ROLES}
        value={values.role}
        onChange={(event) => onChange("role", event.target.value)}
        error={errors.role}
      />

      {values.role === "school_student" && (
        // Alone on its row, so it takes the whole row where fields sit two to a row.
        <div className="@md:col-span-2">
          <SelectField
            label="Which class are you in?"
            name="schoolClass"
            placeholder="Choose your class"
            options={SCHOOL_CLASSES}
            value={values.schoolClass}
            onChange={(event) => onChange("schoolClass", event.target.value)}
            error={errors.schoolClass}
          />
        </div>
      )}

      {values.role === "college_student" && (
        <div className="@md:col-span-2">
          <SelectField
            label="What are you studying?"
            name="degree"
            placeholder="Choose your course"
            options={DEGREES}
            value={values.degree}
            onChange={(event) => onChange("degree", event.target.value)}
            error={errors.degree}
          />
        </div>
      )}

      {values.role === "professional" && (
        <>
          <SelectField
            label="Do you work in tech?"
            name="track"
            placeholder="Choose tech or non-tech"
            options={WORK_TRACKS}
            value={values.track}
            onChange={(event) => {
              onChange("track", event.target.value);
              // Roles differ between tech and non-tech, so the old choice no longer applies.
              onChange("jobRole", "");
            }}
            error={errors.track}
          />
          {(values.track === "tech" || values.track === "non_tech") && (
            <SelectField
              label="Your role"
              name="jobRole"
              placeholder="Choose your role"
              options={JOB_ROLES[values.track]}
              value={values.jobRole}
              onChange={(event) => onChange("jobRole", event.target.value)}
              error={errors.jobRole}
            />
          )}
        </>
      )}
    </>
  );
}

/** Accepting the Terms and the Privacy Notice. Both open in a new tab, so the form keeps its answers. */
export function TermsField({
  checked,
  onChange,
  error,
  from,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string | undefined;
  from: PageId;
}) {
  return (
    <CheckboxField
      name="acceptTerms"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
      error={error}
    >
      I agree to the{" "}
      <a
        href={pageHref("legal", { from, hash: "#terms" })}
        target="_blank"
        rel="noopener"
        className={cardLink}
      >
        Terms of Use
      </a>{" "}
      and the{" "}
      <a
        href={pageHref("legal", { from, hash: "#privacy" })}
        target="_blank"
        rel="noopener"
        className={cardLink}
      >
        Privacy Notice
      </a>
      .
    </CheckboxField>
  );
}
