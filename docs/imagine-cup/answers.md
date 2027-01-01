# Written answers, first draft

Put into your own words what you can: judges read hundreds. Everything in [square brackets] needs a real
fact from you. Nothing here claims users, income or results, because there are none to claim yet.

## The product, in one sentence

Witness teaches students to code in a world where AI writes code: it records what they really do, shows
them from their own runs why something broke, and trains them to work with AI without depending on it.

## The problem

Students can now hand in code they can't explain. It shows in the viva, in the coding round and in the
first month at work. Course sites teach the syntax; AI assistants finish the task; neither builds the
skill in between. In India it's harder still: much of the teaching is in English that students half
follow, the internet drops, and placement cells learn who is ready only when companies arrive.
[One sentence from a student or a teacher you talked to, with permission.]

## What we built

- **Evidence, not answers.** Every run is recorded and replayed. Witty, the mentor, explains from that run
  and will not write a graded answer.
- **Six tracks**: full stack, AI and ML, data, DSA, CS fundamentals, and high-frequency trading, with 651
  modules, labs, timed tests and the hiring rounds of each job.
- **AI coding rounds**: the assistant is sometimes wrong on purpose, and the score is what the student
  caught. Employers have begun to test this skill, and few courses train it.
- **For India**: every module's main idea in Hindi, whole chapters by translation, and courses that open
  without internet.
- **For placement cells**: a batch report with each student's consent, showing who has stopped and which
  topic to teach again.

## Azure and Microsoft technology

The website runs on Static Web Apps and passes `/api` to a Node.js API on Container Apps. Data is in
Database for PostgreSQL, on a private address. Students' programs in six languages run in a second
Container Apps environment whose network lets nothing out. Azure OpenAI is Witty's model for typed
questions, mock interviews and voice. Content Safety's Prompt Shields check each typed question over a
private endpoint. AI Translator and AI Speech make the Hindi once and store it, so the thousandth
student costs nothing. Key Vault holds every secret, and the apps read them with a managed identity.
Monitor checks the site from outside. One Bicep file makes it all, and GitHub Actions deploys it without
stored keys.

## Security, reliability and scale

- Passwords are hashed with Argon2id; sign-in links are kept only as hashes; cookies are host-only.
- Student code is the biggest risk, so it gets the strictest place: no keys, no database, no internet, a
  user without rights, limits on time and memory, and a folder that is deleted after the run.
- The API keeps nothing in memory between requests, so copies are added by load. Most runs of JavaScript,
  SQL and Python happen on the student's own device and cost the server nothing.
- A daily limit for each student and for everybody caps what AI can cost. If a model is down, Witty's
  built-in brain answers, so lessons never stop.
- More than [number, from your last run of `pnpm test`] automated tests run on every change, including
  accessibility checks on each page type.
- Honest limits today: one region, and [not yet load-tested with real students / results of your load test].

## What makes it hard to copy

Anyone can put a chat box next to an editor. Our part is the record: which runs failed, what the student
tried, and where they got stuck, and teaching built on it. The content is our own, in the same form
everywhere, so a new mode works on every track at once.

## Market and business model

Start with engineering colleges in [Punjab, Haryana and Delhi], through placement cells, because one yes
brings a whole batch. Students begin free. Then [your price for a college, per student and year], and a
student plan for more AI use. [Your count of colleges and students in the first region, with its source.]

## Going to market

1. One department, one semester, free, with a written goal: [such as 60% still active after eight weeks].
2. Its report and two teachers' words open the next five colleges.
3. Students bring it to other colleges themselves, through contests and public profiles.

## Traction

[Students who signed up, who came back in week four, tasks solved, a letter from your placement cell.
If it is a pilot with 20 students, say 20. A small true number beats a large vague one.]

## Team

[Names, roles, what each built. Say plainly how you used AI to build it: this is a product about
working well with AI, and the answer is part of the pitch.]
