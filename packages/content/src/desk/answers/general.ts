/**
 * What a good answer holds, for the questions Witty asks as an interviewer: a line for each idea,
 * the words that show it, and a short answer to compare with. Our own, like the questions.
 *
 * `? question` (a `*` stands for anything), `- idea: phrase | phrase*`, `> a good answer`.
 */
export const GENERAL = String.raw`
? You're given an array of numbers and a target. Talk me through *
- the simplest idea, every pair: every pair|two loops|nested loop*|brute force|each pair|all pairs
- a map or set of what you have seen: hash*|map|set|dictionary|seen|two pointer*
- the cost of each idea: o(n|n2|n^2|quadratic|linear|n squared|complexity
> Start with two loops that try every pair: right, but n² steps. Then walk once and keep the numbers seen in a map; for each number look up target minus it. One pass, extra memory for the map.
? Your first idea works. What is its time complexity*
- the cost of the first idea: n2|n^2|o(n2|n squared|quadratic|nested loop*
- what gets repeated: again|repeat*|same work|search* every|look* for
- the faster way and its cost: hash*|map|set|sort*|two pointer*|linear|o(n)
> Two nested loops are O(n²). The inner loop searches again and again, so a hash map replaces it with one lookup: O(n) time for O(n) memory. Sorting and two pointers gives O(n log n) with little memory.
? How would you test your solution? Name the inputs*
- a normal case: normal|usual|simple case|typical|small example
- empty or a single item: empty|one item|single|one element|zero length
- repeats and negatives: duplicate*|repeat*|negative*|same number|equal
- a big input: large|big|huge|million|long|limit*
> A small normal case first, then an empty list and one item, repeated values and negatives, no answer at all, and a very long list to feel the time.
? Explain the difference between a hash map and an array*
- the array finds things by position: position|index|number|order|seat*|shelf
- the map finds things by a key or name: key|name|label|word|lookup|look up
- when each is the better choice: when|use|better|choose|if you
> An array is a row of numbered boxes: great when you know the position or need order. A hash map is a row of labelled drawers: you ask by name and open the right one at once, but there's no order.
? When would you choose recursion over a loop*
- a shape that repeats inside itself: tree*|nested|folder*|smaller|itself|divide|subproblem*
- the base case: base case|stop*|end condition
- the risk, a stack that overflows: stack|overflow|depth|deep|memory|infinite
> When the data repeats inside itself, like folders in folders or a tree, recursion says it plainly. Every call takes stack space, so a very deep input or a missing base case overflows the stack.
? Design a URL shortener for a college fest*
- what it must do: shorten|redirect*|create|open|click*
- how the code maps to the address: map*|table|database|key|code|store*
- the main parts: api|server|database|service|frontend|page
- what may go wrong or grow: cache|traffic|collision*|expire*|limit*|abuse|many
> Two jobs: make a short code for a long address, and send whoever opens the code there. A small API, a table with code and address, and a redirect. Reads are far more than writes, so cache the popular codes.
? How would you generate the short codes*
- a counter or a random code: counter|increment*|random|hash*|base62|base 62|sequence
- a check for clashes: unique|collision*|exist*|check*|constraint|retry|try again
- the length of the code: length|characters|six|seven|short|62
> Take a number that only goes up and write it in base 62, so no two are the same; or draw seven random characters and let a unique index refuse a clash, then try again.
? The fest goes viral and traffic grows a hundred times*
- what breaks first, the database reads: database|read*|db|queries|connection*
- a cache in front: cache|redis|cdn|memory
- more servers behind a load balancer: load balanc*|more servers|scale out|horizontal*|replica*
> Reads on the one database break first. Put a cache in front for the popular links, add read replicas, and run several copies of the server behind a load balancer. Count clicks in the background.
? What would you store in a cache*
- things read often that change rarely: often|popular|frequent*|rarely|hot|read many
- old data being shown: stale|old|out of date|wrong|outdated
- a time limit or clearing on change: ttl|expire*|invalidat*|clear*|delete*|update*|refresh*
> What is read often and changes rarely: the popular links. The risk is a stale answer after a change, so entries expire after a short time and are removed when the link is edited.
? Tell me about a time you disagreed with a teammate*
- the situation: when|project|team*|we were|semester|college
- listening to the other side: listen*|understand*|their|asked|view|point
- what you did, with facts: i showed|i suggest*|i built|i test*|data|compare*|small test|i ask*
- how it ended: result|finally|decided|agreed|in the end|learn*
> Name the project and the two views in one line each. Say what you asked and what you tried to compare them, then what was decided and what you'd keep from it. Never make the other person the villain.
? Tell me about a mistake you made in a project*
- the mistake, plainly: i|mistake|forgot|broke|wrong|deleted|missed
- how it was found: found|notice*|user*|test*|log*|saw|report*
- the fix: fix*|changed|rolled back|revert*|repair*|correct*
- what you changed so it can't happen again: now|since then|test*|review*|checklist|learn*
> One clear mistake that was yours, how you noticed, how you fixed it, and the habit it left: a test, a checklist, a backup before every change.
? Give an example of learning something new quickly*
- why it was needed: need*|project|deadline|had to|because
- how you learnt it: docs|documentation|read*|small|tutorial|built|practice*|asked
- what you made with it: built|shipped|made|used|finished|worked
> Say what the project needed and by when, how you learnt only that part (docs, one small example, one question to somebody who knows), and what worked at the end.
? Describe a deadline you nearly missed*
- the deadline and why it slipped: because|late|underestimat*|deadline|days|week*
- what you did when you saw it: told|cut|priorit*|helped|split|asked|inform*
- the change afterwards: now|since|earlier|plan*|buffer|start*|learn*
> Say what slipped and why, that you told people early, what you cut to deliver the important part, and what you do differently now, such as a first working version in the first week.
? Why this company*
- something true about the company's work: product*|user*|work on|build*|scale|team*|problem*
- a link to what you have done: i have|i built|my project|i learn*|i worked|i enjoy*
- why this role: role|this job|contribut*|grow|learn
> Name one thing they build that you've used or read about, link it to something you made, and say what you want to do in this role. No praise that fits any company.
? Why this team*
- something true about the team's work: product*|user*|work on|build*|scale|problem*
- a link to what you have done: i have|i built|my project|i learn*|i worked|i led
- why this role: role|contribut*|grow|learn|own*
> One real thing about the work, one thing you've done that fits it, and what you'd like to own.
? Why an internship here*
- something true about the work here: product*|user*|work on|build*|scale|problem*|team*
- a link to what you have done: i have|i built|my project|i learn*|course*
- what you want to learn: learn*|grow|mentor*|real|production
> One thing they build that interests you, a project of yours that comes near it, and what you hope to learn from people who do it every day.
? Why *, and why this role?
- something true about the company's work: product*|user*|work on|build*|scale|team*|problem*|customer*|data
- a link to what you have done: i have|i built|my project|i learn*|i worked|i enjoy*|i used
- why this role: role|contribut*|grow|learn|own*
> Name one thing they build that you've used or read about, link it to something you made, and say what you want to do in this role. No praise that fits any company.
? Why *?
- something true about the company's work: product*|client*|user*|work on|build*|project*|train*
- a link to what you have done: i have|i built|my project|i learn*|i worked|i enjoy*
> One true thing about the company, and how it fits what you've done and want to learn next.
? Where do you want to be in two years?
- a direction, not a title: learn*|better at|engineer|backend|data|lead*|own*
- steps towards it: by|project*|first|start*|practice*|ship*|build*
> A direction and the steps: good at one area, trusted with a feature from start to end, and helping whoever joins after you.
? Where do you see yourself in two years?
- a direction, not a title: learn*|better at|engineer|backend|data|lead*|own*
- steps towards it: by|project*|first|start*|practice*|ship*|build*
> A direction and the steps: good at one area, trusted with a feature from start to end, and helping whoever joins after you.
? Are you comfortable *
- a clear answer: yes|comfortable|open|happy|prefer|no|flexible
- a reason or an honest limit: because|need|notice|family|if|as long as|week*
> Say yes or no plainly. If there's a limit, say it now and what would make it work, such as two weeks' notice.
? What questions do you have for us?
- a question about the work: what|how|team*|project*|day|first month*
- a question about learning or how success is judged: learn*|feedback|success|review*|mentor*|good|improve*
> Ask two real ones: what would you want me to have done in three months, and how do people here learn from a mistake?
? Tell me about yourself in one minute.
- who you are now: i am|i'm|student|year|studying|graduate|my name
- one thing you made: built|project|made|developed|intern*
- what you want next: looking|want|interested|hope|like to|goal
> Now, before, next: what you study, one thing you built and what it does, and what you want to work on. A minute, no reading of the CV.
? Build a search box that filters a list*
- the parts: component*|input|list|item|row
- where the text is kept: state|usestate|parent|query|lift*
- the filtered list is worked out, not kept: filter*|derive*|comput*|calculat*|not stored
> An input and a list under one parent that keeps the text in state. The filtered list is worked out from the text and the items on every render; keeping it in state too would let the two disagree.
? The list has 10,000 items and typing feels slow*
- finding the slow part first: measure*|profil*|devtools|find out|check
- drawing only what is seen: virtual*|window*|visible|only the|page*|pagination
- filtering less often: debounce*|delay|wait|memo*|defer*|usememo
> Measure first. Usually drawing 10,000 rows is the slow part, so draw only what's visible; wait a moment after the last key before filtering, and keep the result while the text stays the same.
? How would you make the search box usable by keyboard*
- a label: label*|aria|name
- keys and focus: keyboard|tab|arrow*|focus|enter|escape
- telling a screen reader what changed: live|announce*|status|results|screen reader
> A real label, a visible focus ring, arrow keys and Escape for the list, and a polite live region that says how many results there are.
? Where would you put the code that fetches the list*
- a place apart from the drawing: hook|function|service|separate|api|usequery|effect
- loading and error states: loading|error|spinner|skeleton|retry
- late answers that arrive after newer ones: abort*|cancel*|race|old request|stale|cleanup
> In a hook or a data layer, not in the component that draws. It gives back data, loading and error. Cancel or ignore a request when a newer one has started.
? Pick the project you're proudest of*
- the problem and for whom: problem|user*|people|student*|help*|who
- what you did yourself: i built|i wrote|i made|i designed|my part|i did
- what came of it: used|result*|users|worked|faster|saved|learn*
> One line on the problem and who has it, then your part, then what changed for them, with a number if you have one.
? What was the hardest bug in it*
- what was seen: when|sometimes|error|wrong|crash*|slow|failed
- how you narrowed it down: log*|print*|debug*|reproduc*|half|isolat*|breakpoint|removed
- the real cause: because|cause|root|turned out|reason
- the fix and a guard: fix*|test*|now|check*|prevent*
> The symptom, how you made it happen again, how you cut the search in half until one line was left, the real cause, and the test that keeps it away.
? Tell me about the hardest bug you ever found*
- what was seen: when|sometimes|error|wrong|crash*|slow|failed
- how you narrowed it down: log*|print*|debug*|reproduc*|half|isolat*|breakpoint|removed
- the real cause: because|cause|root|turned out|reason
> The symptom, how you made it happen again, how you cut the search in half until one line was left, the real cause, and the test that keeps it away.
? If you rebuilt it today*
- one clear change: would|instead|use|change*|split|start
- the reason: because|since|so that|reason|was hard|slow
- what you would keep: keep|same|still|worked
> One change with its reason and its cost, and one thing you'd keep because it worked.
? Which part would break first with a thousand users*
- the weak part: database|server|query|memory|api|upload*|image*|one
- how you would know: measure*|log*|monitor*|load test|metric*|alert*
- what you would do: cache|index|queue|replica*|limit*|scale|split
> Name the weakest part, usually a query without an index or one server doing everything, how a load test or a graph would show it, and the first change.
? Tell me about a time you were wrong about something technical*
- what you believed: thought|believed|assumed|sure|expected
- what showed you: test*|measure*|found|saw|colleague|friend|log*|result*
- what you do differently: now|since|check*|measure*|ask*|learn*
> What you were sure of, the measurement or person that showed otherwise, and how you check such things now.
? Tell me about a bet, of any kind*
- the bet and the odds you saw: chance|odds|probab*|percent|thought|expected|bet
- decision apart from result: decision|luck|outcome|result|process
- what you would do again or not: again|next time|would|smaller|size|learn*
> Say the odds you believed, what happened, and judge the decision by what you knew then, not by how it ended. Often the size of the bet was the real mistake.
? Tell me about a model or an analysis that didn't work*
- what was tried: model|analysis|predict*|tried|built
- how you found out: test*|validation|metric*|check*|compare*|production|found
- what you did next: then|changed|simpler|baseline|data|stopped|told|learn*
> What it should have done, the check that showed it didn't, and what you did: a simpler baseline, better data, or stopping, said openly.
? Describe a time you explained a number*
- the number and who heard it: number|percent|manager|team|client|boss|professor
- plain words or a picture: simple|plain|chart|picture|example|compared
- their worry taken seriously: listen*|asked|worr*|concern*|understand*|question*
- what happened: decided|result|changed|agreed|in the end
> The number in one plain sentence, what it meant for them, the question you asked about their worry, and what was decided.
? Tell me about something you learned quickly*
- why it was needed: need*|project|deadline|had to|because
- how you learnt it: docs|documentation|read*|small|tutorial|built|practice*|asked
- what you made with it: built|shipped|made|used|finished|worked
> What the project needed, the small part you learnt first, and what worked at the end.
? Tell me about a time your analysis changed*
- the question: question|asked|why|problem|wanted
- what you found: found|show*|data|number*|percent
- what somebody did because of it: decided|changed|stopped|started|did|action
- what would have happened without it: otherwise|without|if|would have|not
> The question somebody had, the one finding that mattered, what they did next, and how you'd know if it had been the wrong call.
? Which subject did you find hardest*
- the subject and what was hard: hard*|difficult|subject|because|didn't understand
- what you did: practice*|asked|small|example*|drew|built|again|daily
- where you are now: now|today|can|marks|better|finally
> Name it honestly, what exactly was hard, the one habit that got you through, and something you can do now that shows it.
? Tell me about something you built that nobody asked*
- why you wanted it: because|wanted|problem|annoy*|curious|fun
- what it does: it|app|tool|script|site|bot
- what you learnt: learn*|hard|first time|now|would
> The itch, the small thing you made, who used it even if it was only you, and what it taught you.
? What would you want to be true about our technology in three years?
- one clear picture: would|able|every|any team|ship*|deploy*
- how you would measure it: measure*|time|number|minutes|hours|incident*|cost
- the first step: first|start*|quarter|next|begin
> One picture a user or a team would notice, such as any team shipping in a day without asking another, the number that shows it, and the first step this quarter.
? Tell me about an incident you caused or fixed*
- what users saw: user*|customer*|down|slow|error*|payment*
- how it was stopped: rolled back|revert*|switch*|restart*|turned off|fix*
- the cause without blame: cause|because|root|why
- what changed after it: after|now|alert*|test*|review*|checklist|limit*
> What users saw and for how long, how you stopped the harm first, the cause found later without blame, and the change that makes it unlikely to return.
? Tell me about a technical decision you lost*
- both sides: they|i wanted|other|option*|versus
- how you worked with it: support*|helped|committed|anyway|did my
- what came of it: turned out|result|later|right|wrong|learn*
> Both options in fairness, that you said your worry once and clearly, then worked for the choice made, and what time showed.
? Two teams both need the same database change*
- who owns the data: own*|team|responsib*
- the way it is decided: priority|together|meeting|proposal|review*|impact
- a safe path for the change: migration|backward*|compatible|step*|expand|version*
> The owner of the table decides, after a short written proposal both teams can answer. One change that serves both, made in steps that don't break either.
? How do you find out that a team is unhappy*
- talking one to one: one on one|one-on-one|1:1|talk*|ask*|listen*
- signs in the work: late|quiet*|sick|slow*|quality|review*|attrition|leave*|overtime
- acting on what you hear: act*|change*|fix*|follow*|did
> Regular one-to-ones with real questions, and signs such as quiet meetings, late nights and slow reviews. Then change one thing they named, or people stop telling you.
? Your best engineer wants to rewrite everything*
- the problem behind the wish: why|problem|pain|what hurts|reason
- the cost and risk: price|cost|risk|months|hire|maintain*|users
- a small trial: small|one service|trial|experiment|pilot|measure*
> Ask what hurts today, put a price on a rewrite, and offer one small service as a trial with a number that decides.
? Describe how your company learns from an outage.
- a review without blame: blame*|review|post*mortem|postmortem|together|write*
- the causes, more than one: cause*|why|contribut*|root|timeline
- actions with an owner and a date: owner|action*|date|follow*|tracked
> A blameless review within days: a timeline, several causes, a few actions with an owner and a date, and a check a month later that they were done.
`;
