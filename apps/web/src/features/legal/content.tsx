import type { ReactNode } from "react";

/**
 * The Terms of Use and the Privacy Notice, in plain English. The Privacy Notice follows Rule 3 of
 * India's DPDP Rules, 2025: an itemised list of the data and its purposes, how to withdraw
 * consent, how to use each right, and how to complain to the Data Protection Board.
 *
 * Changing either text means changing its version in @witness/shared (LEGAL_VERSIONS) in the same
 * commit, so new sign-ups record the version they actually read.
 */

export type LegalSection = { id: string; title: string; body: ReactNode };

export const terms = (contact: string): LegalSection[] => [
  {
    id: "terms-about",
    title: "About these terms",
    body: (
      <p>
        These terms are an agreement between you and Witness (“we”, “us”) about using the Witness
        website, apps and services. By creating an account you agree to them. If you don't agree,
        don't use Witness.
      </p>
    ),
  },
  {
    id: "terms-who",
    title: "Who can use Witness",
    body: (
      <ul>
        <li>You must be at least 13 years old.</li>
        <li>
          If you are under 18, a parent or lawful guardian must give their verifiable consent before
          your account is created, as India's Digital Personal Data Protection Act requires.
        </li>
        <li>Accounts for working professionals are for adults only.</li>
        <li>
          Students whose college runs Witness use the account their college gives them, and their
          college's agreement with us also applies.
        </li>
      </ul>
    ),
  },
  {
    id: "terms-account",
    title: "Your account",
    body: (
      <ul>
        <li>Give accurate details, including your real date of birth, and keep them up to date.</li>
        <li>One account is for one person. Don't share it or let anyone else use it.</li>
        <li>
          Keep your password secret. Tell us straight away if you think someone else used your
          account.
        </li>
        <li>
          You're responsible for what happens in your account, unless it happened because of our
          fault.
        </li>
      </ul>
    ),
  },
  {
    id: "terms-honest",
    title: "Learning honestly",
    body: (
      <p>
        Witness exists to help you learn to write code yourself. Don't use it to pass off someone
        else's work, or an AI's, as your own, and follow your institution's rules on assignments,
        practicals and exams. Witness doesn't decide whether you broke those rules; your institution
        does.
      </p>
    ),
  },
  {
    id: "terms-content",
    title: "Your code and content",
    body: (
      <p>
        You own the code and content you create. You let us store and process it only to run Witness
        for you: to show your work back to you, to explain errors, and to share it where you choose
        to. We don't sell it.
      </p>
    ),
  },
  {
    id: "terms-use",
    title: "What you mustn't do",
    body: (
      <ul>
        <li>Break the law, or help anyone else break it, using Witness.</li>
        <li>Upload anything harmful, abusive, or that you have no right to share.</li>
        <li>
          Try to get into accounts or data that aren't yours, or test our security without our
          written permission.
        </li>
        <li>Overload, scrape or disrupt Witness, or get around its limits.</li>
      </ul>
    ),
  },
  {
    id: "terms-ai",
    title: "AI help",
    body: (
      <p>
        Some features use AI to explain code and errors. AI can be wrong. Check what it says before
        relying on it, especially for anything graded.
      </p>
    ),
  },
  {
    id: "terms-changes",
    title: "Changes, suspension and ending your account",
    body: (
      <ul>
        <li>
          We may change or stop features. We'll tell you before a change that takes away something
          important.
        </li>
        <li>
          We may suspend or close an account that breaks these terms, and we'll tell you why unless
          the law stops us.
        </li>
        <li>You can stop using Witness and delete your account at any time.</li>
      </ul>
    ),
  },
  {
    id: "terms-liability",
    title: "Our responsibility to you",
    body: (
      <p>
        We work to keep Witness available and correct, but we can't promise it will always be
        either. As far as the law allows, we aren't responsible for losses we couldn't reasonably
        foresee. Nothing in these terms takes away your rights under Indian consumer law.
      </p>
    ),
  },
  {
    id: "terms-law",
    title: "Law and disputes",
    body: (
      <p>
        These terms are governed by the laws of India. If we disagree, write to us first at{" "}
        <a href={`mailto:${contact}`}>{contact}</a> and we'll try to sort it out. If we can't, the
        courts at Chandigarh will decide.
      </p>
    ),
  },
  {
    id: "terms-updates",
    title: "Changes to these terms",
    body: (
      <p>
        When we change these terms we'll update the date above and tell you before the change
        applies to you. If you don't agree with the new terms, you can delete your account.
      </p>
    ),
  },
];

export const privacy = (contact: string): LegalSection[] => [
  {
    id: "privacy-who",
    title: "Who we are",
    body: (
      <p>
        Witness is the Data Fiduciary for your personal data: we decide why and how it's used. For
        anything in this notice, or to use any of your rights, write to our grievance officer at{" "}
        <a href={`mailto:${contact}`}>{contact}</a>.
      </p>
    ),
  },
  {
    id: "privacy-what",
    title: "What we collect, and why",
    body: (
      <>
        <p>We collect only what Witness needs. For each item, here is why:</p>
        <ul>
          <li>
            <strong>Your name and email:</strong> to create your account, sign you in, and send you
            account emails such as confirmation and password-reset links.
          </li>
          <li>
            <strong>Your password:</strong> to sign you in. We store only a one-way scrambled form
            (an Argon2id hash) that can't be turned back into your password.
          </li>
          <li>
            <strong>Your date of birth:</strong> to check you are old enough, and whether a parent's
            consent is needed. It's never shown to anyone.
          </li>
          <li>
            <strong>
              Whether you're a school student, a college student or a working professional, and your
              class, course or role:
            </strong>{" "}
            to fit what Witness shows you to where you are.
          </li>
          <li>
            <strong>
              Your answers to the questions after sign-up (what you want to learn, your experience,
              goals, target companies, learning style, daily time, deadline and stack):
            </strong>{" "}
            to build your learning plan and set up your workspace.
          </li>
          <li>
            <strong>If you sign in with Google, Microsoft or GitHub:</strong> that service's id for
            you, and the name and verified email it shares, to sign you in. We never see your
            password there.
          </li>
          <li>
            <strong>Security records:</strong> your IP address, browser and sign-in times, to keep
            your account safe and to look into misuse.
          </li>
          <li>
            <strong>The code you write and run in Witness:</strong> to show your work back to you
            and explain it.
          </li>
        </ul>
        <p>
          We also measure how fast pages load and record errors, without anything that identifies
          you, to keep Witness working well.
        </p>
      </>
    ),
  },
  {
    id: "privacy-consent",
    title: "Your consent",
    body: (
      <p>
        We use your data on the basis of the consent you give when you create your account, for the
        purposes above and nothing else. You can withdraw it at any time, as easily as you gave it,
        by deleting your account or writing to us. Withdrawing doesn't affect what we did before,
        but without it we can't keep running your account.
      </p>
    ),
  },
  {
    id: "privacy-never",
    title: "What we never do",
    body: (
      <ul>
        <li>We never sell your personal data.</li>
        <li>We don't show ads, and we don't use your data to target ads.</li>
        <li>
          We don't track, profile or monitor the behaviour of anyone under 18 beyond what Witness
          needs to work.
        </li>
      </ul>
    ),
  },
  {
    id: "privacy-cookies",
    title: "Cookies",
    body: (
      <p>
        We use one cookie to keep you signed in, and short-lived cookies while you sign in with
        another service. Your light or dark theme choice is saved in your own browser. We don't use
        advertising or tracking cookies.
      </p>
    ),
  },
  {
    id: "privacy-sharing",
    title: "Who handles your data for us",
    body: (
      <>
        <p>
          A few companies process data on our behalf, under contracts that let them use it only to
          provide their service to us:
        </p>
        <ul>
          <li>Microsoft Azure, which hosts Witness and its database in India.</li>
          <li>
            Azure's email service, which delivers account emails, and Azure's AI services: a
            question you ask Witty goes there to be answered, and isn't used to train their models.
          </li>
          <li>Google, Microsoft or GitHub, only if you choose to sign in with them.</li>
        </ul>
        <p>
          If you join your college's placement batch with its code, the person who made the batch
          sees your name, the roll number you typed, how many lessons, tasks and tests you finished,
          your test marks, the days you learned on, and the modules where you got stuck. They never
          see your code, chats, notes, resume, mock interviews or email address. You choose to join,
          and it stops the moment you leave the batch.
        </p>
        <p>We share data with authorities only when Indian law requires it.</p>
      </>
    ),
  },
  {
    id: "privacy-keep",
    title: "How long we keep it",
    body: (
      <ul>
        <li>Your account data: while your account is open. When you delete it, we erase it.</li>
        <li>A sign-up that isn't confirmed: deleted within a day.</li>
        <li>A sign-in with another service that isn't finished: deleted within 30 minutes.</li>
        <li>Security records: one year, then deleted.</li>
      </ul>
    ),
  },
  {
    id: "privacy-safe",
    title: "Keeping it safe",
    body: (
      <p>
        Data travels encrypted, passwords and sign-in links are stored only in scrambled form, and
        access is limited to the people who need it. If a breach affects your data, we'll tell you
        and the Data Protection Board of India, as the law requires.
      </p>
    ),
  },
  {
    id: "privacy-rights",
    title: "Your rights",
    body: (
      <>
        <p>Under the Digital Personal Data Protection Act, 2023, you can:</p>
        <ul>
          <li>ask for a summary of the personal data we hold about you and what we do with it;</li>
          <li>have it corrected, completed or updated;</li>
          <li>have it erased, by deleting your account or asking us;</li>
          <li>withdraw your consent;</li>
          <li>nominate someone to use these rights for you if you die or can't;</li>
          <li>
            complain to us, and if we don't resolve it, to the Data Protection Board of India.
          </li>
        </ul>
        <p>
          Write to <a href={`mailto:${contact}`}>{contact}</a> to use any of them. We'll answer
          within the time the law sets, and usually much sooner.
        </p>
      </>
    ),
  },
  {
    id: "privacy-children",
    title: "Children",
    body: (
      <p>
        Anyone under 18 needs a parent's or lawful guardian's verifiable consent before we create
        their account, and we don't keep anything about them until that consent is given.
      </p>
    ),
  },
  {
    id: "privacy-updates",
    title: "Changes to this notice",
    body: (
      <p>
        When we change this notice we'll update the date above and tell you. If a change needs your
        consent again, we'll ask for it.
      </p>
    ),
  },
];
