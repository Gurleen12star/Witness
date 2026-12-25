/** Answers for fundamentals, system design, DSA and trading. See general.ts for the notation. */
export const CORE = String.raw`
? What are the four pillars of OOP*
- all four named: encapsulation|abstraction|inheritance|polymorphism
- one explained: means|hide*|share*|same|inside|many forms|only
- an example from daily life: cash machine|machine|like|car|remote|bank|phone|example|atm|animal
> Encapsulation, abstraction, inheritance and polymorphism. Encapsulation: a cash machine keeps the money and its rules inside; you can only ask through its buttons, so nobody sets the balance directly.
? Overloading or overriding*
- overriding is decided while running: overriding|run time|runtime|running|dynamic
- overloading by the compiler, from the arguments: overloading|compile*|argument*|parameter*|same name
- why: object|actual type|virtual|child|subclass
> Overriding. Which child's method runs depends on the object that's really there. Overloading is settled by the compiler from the types and number of arguments.
? Why do we normalise tables*
- the same fact is kept once: once|repeat*|redundan*|duplicate*|copies
- what goes wrong otherwise: contradict*|update|anomal*|inconsistent|disagree|delete*|insert*
- an example table: student*|order*|teacher*|address|customer*|example
> So that each fact lives in one place. If every enrolment repeats the teacher's phone, one change must be made in a hundred rows, and one missed row makes the table contradict itself. Split it into teachers, courses and enrolments.
? Primary key and unique key*
- one primary key, several unique keys: one primary|only one|several|many unique|multiple
- NULL: null|empty
- what the primary key is for: identif*|foreign|refer*|each row|cluster*
> Both forbid repeats. A table has one primary key, never NULL, which other tables refer to. Unique keys can be several, such as email, and usually allow NULL.
? Write, in words, a query for students who have no marks*
- start from all students: all students|students table|left|from students
- look for a mark: marks|join|exists
- keep those without: null|not exists|not in|no match|missing
> From students, left join marks on the student's id, and keep rows where the mark's id is NULL. Or: students for whom NOT EXISTS a row in marks.
? Design the tables for a college library*
- books, copies and members: book*|cop*|member*|student*
- a loan as its own table: loan*|issue*|borrow*|own table|separate
- dates in the loan: due|date|return*|issued
- a loan points to a copy: copy|copy_id|foreign|refer*
> Books, copies of books, members and loans. A loan belongs in a table of its own with the copy, the member, the day taken, due and returned. It points to the copy, not the title, since two copies can be out at once.
? Which normal form does your loan table reach*
- third normal form and why: third|3nf|bcnf|every column|depend*
- what would break it: member name|title|phone|repeat*|address|fine
> Third normal form: every column depends on the loan's key and nothing else. Putting the member's phone into the loan would break it, because the phone depends on the member.
? What do the letters of ACID promise*
- atomic: all or nothing: atomic*|all or nothing|both or|neither
- consistent: consisten*|rules|valid|total
- isolated: isolat*|at the same time|other transaction*|see
- durable: durab*|power|crash|permanent|survive*|saved
> Moving ₹500: both the debit and the credit happen or neither (atomic), no rule such as a balance below zero is broken (consistent), others never see the money halfway (isolated), and once confirmed it survives a power cut (durable).
? An index makes reads faster*
- slower writes: write*|insert*|update*|slower
- space: space|disk|memory|storage
- when it doesn't help: hardly|nobody uses|few|small|unused|most rows|low|not used
> Every insert and update must change the index too, and it takes disk and memory. An index nobody uses is only a cost, and one on a column with two values hardly helps.
? Show me where you'd use an interface*
- an interface: a promise by unrelated classes: interface|unrelated|promise|contract|can do|several
- an abstract class: shared code and state: abstract|shared|common|code|state|field*
- an example of each: payment*|shape*|comparable|animal|employee|example|vehicle
> Interface for something unrelated classes can do: Payable for an invoice and an employee. Abstract class when relatives share code: Vehicle keeps the number plate and leaves startEngine to each child.
? Design a rate limiter as a class*
- the methods: allow|method|request|check|boolean|try
- what it keeps for each user: count*|timestamp*|token*|window|bucket|map
- the rule in use: tokens|token bucket|sliding|fixed window|per minute|limit
> allow(userId) says yes or no. It keeps a small bucket for each user: tokens left and the last time it was filled. On each call add tokens for the time passed, then take one if there is one.
? Add a second rule: per user and per IP*
- a rule as its own thing: rule*|strategy|interface|key|policy|list
- both must agree: both|all|every|and|each rule
- taking from one only if all allow: before|roll|atomic|not take|check first|only if
> The key becomes part of a rule: Rule has a key function and a limit, and the limiter holds a list. A request passes if all rules allow it; check them all before taking a token from any.
? Which design pattern did you just use*
- the pattern: strategy|decorator|factory|composite|observer|policy
- what it bought you: add*|change|without|new rule|swap
- when it's too much: only one|two|simple|never change|over*|yagni
> Strategy: each rule is an object with the same method, so a new rule needs no change in the limiter. With one rule that will never change, an if is better.
? Is your class safe with ten threads*
- read and write aren't one step: race|read* and write*|check then|two threads|same time|between
- a lock or an atomic step: lock*|synchron*|atomic*|mutex|concurrent
- a lock for each user, not one for all: that user's|per user|per key|each user|granular|striped
> Not at the check and the take: two threads can both see one token left. Do both in one step, under a lock for that user's bucket, so that others don't wait.
? How do you test it without waiting a minute?
- the clock is handed in: clock|time*|inject*|pass*|parameter
- a fake one in the test: fake|mock|stub|advance|move*|set the time
> Give the class a clock instead of letting it ask the system. The test hands in a fake clock and moves it forward 60 seconds in no time.
? Here's a service with one class of 3,000 lines*
- tests first, so nothing breaks: test*|safety|before|characteri*
- where it changes for different reasons: responsib*|reason*|change*|group*|together|cohes*
- one small piece at a time: small|one|step*|extract|piece
> Write tests around what it does now. Then find methods that change together and use the same fields, and take out one such group, usually the edges first: sending mail, reading files. Small steps, each one released.
? How do you change its database without stopping it?
- add the new beside the old: add|new column|beside|expand|both
- write to both, copy the old data: both|double|backfill|copy|dual
- switch reading, then remove the old: switch|read*|remove|drop|contract|later
> In steps that each work with the old and new program: add the new column, write to both, copy old rows in small batches, read from the new, and only then remove the old one.
? What do you look for first in a code review?
- does it do the right thing: correct*|right|requirement*|problem|goal|does it
- edge cases and errors: edge|error*|null|empty|fail*
- tests: test*|covered
- whether others can read it: read*|name*|simple|clear|understand*
> First whether it solves the right problem, then edge cases, errors and safety, then tests, then whether the next person will understand it. Spacing is the tool's job.
? When is a queue between two services*
- when the answer is needed now: now|immediately|wait*|synchron*|answer|response
- the extra things to run and to go wrong: repeats|disorder|complex*|duplicate*|order*|retry|dead letter|monitor*
- small, rare work: small|simple|rare|low|direct
> When the user waits for the answer, or the work is small and rare. A queue brings repeats, disorder, and one more thing to watch; a plain call with a time limit is easier to understand.
? Process and thread*
- threads share memory: share*|heap|memory|global|code|files
- each has its own stack: stack|register*|own|program counter
- what a crash or a mistake means: bring down|crash*|isolat*|separate|race|safe
> Threads of one process share the heap, global data, code and open files. Each has its own stack and registers. That makes sharing easy and mistakes easy too: one bad thread can bring down the process.
? What is a deadlock*
- each waits for the other: wait*|each other|forever|circular|cycle
- the traffic example: car*|road|junction|crossing|traffic|bridge
- two locks in a different order: lock*|order|thread*|resource*
- how to avoid it: same order|avoid*|timeout|prevent*|one lock
> Four cars at a crossing, each waiting for the one on its right: nobody moves. In programs, one thread holds lock A and wants B, the other holds B and wants A. Always take locks in the same order.
? What happens between typing a web address*
- the name becomes a number: dns|ip|name
- the connection: tcp|handshake|tls|https|connect*
- request and answer: http|request|get|response|server
- drawing the page: html|css|render*|draw*|javascript|browser
> DNS turns the name into an IP address. The browser opens a TCP connection, agrees on keys with TLS, and sends an HTTP request. The server answers with HTML; the browser reads it, asks for CSS, scripts and images, and draws.
? TCP or UDP for a cricket live stream*
- a late picture is worthless: late|delay|old|live|real time|wait*
- UDP doesn't wait for lost parts: udp|lost|loss|retransmi*|resend*
- the practical side, chunks over HTTP: http*|buffer|cdn|chunk*|hls|seconds|both
> For a call or true live play UDP: a lost picture is better than a frozen one. But a stream to millions may lag a few seconds, so in practice it's sent in chunks over HTTP, which means TCP or QUIC, from servers nearby.
? What's virtual memory good for?
- each program has its own space: own|isolat*|protect*|separate|each process
- more than the RAM: more than|larger|disk|swap|ram
- pages: page*|frame*|map*|table
> Every program sees its own large, private memory. The system maps pages to real memory, so programs can't touch each other, memory needn't be in one piece, and pages not in use can wait on the disk.
? Three jobs of 5, 3 and 8 ms arrive together*
- FCFS waits 0, 5 and 8: 0|5|8|13
- its average, 4.33: 4.33|4.3|13/3
- SJF waits 0, 3 and 8: 3|shortest|first
- its average, 3.67: 3.67|3.6|3.7|11/3
> FCFS in the order 5, 3, 8: waits 0, 5 and 8, average 13/3 = 4.33 ms. SJF runs 3, 5, 8: waits 0, 3 and 8, average 11/3 = 3.67 ms.
? How does a page table work*
- page number to frame number: frame*|page number|map*|translat*
- the offset stays: offset|same|rest
- the TLB remembers recent ones: tlb|cache|recent|remember*
- the memory access it saves: extra|access|memory|save*|twice
> The address splits into page number and offset. The table gives the frame for that page; the offset stays the same. Since the table is in memory, each access would need another; the TLB keeps recent answers inside the processor.
? Two threads add 1 to the same counter*
- anything from low up to 2000: 2000|less|between|not always|any
- add is read, add, write: read|write|three step*|not atomic|load|store
- lost updates and the cure: lost|lock|atomic|mutex|race
> At most 2000, usually less. Adding is three steps: read, add, write. If both read 7, both write 8 and one is lost. An atomic add or a lock makes it 2000.
? Explain the TCP handshake*
- SYN, SYN-ACK, ACK: syn|ack|syn-ack
- both sides' numbers are confirmed: sequence|number*|both|confirm*|each side
- with two steps the server wouldn't know: old|server|not know|half|receive*|two
> SYN with my number, SYN-ACK with yours and a receipt for mine, ACK as a receipt for yours. With two steps the server never learns that its number arrived, and an old, late SYN would open a connection nobody wants.
? How does HTTPS keep somebody*
- the text is encrypted with a shared key: encrypt*|key|cipher|scrambl*
- the key is agreed without sending it: exchange|agree*|public|diffie|handshake
- the certificate says who is there: certificate|identity|authority|ca|real site
> Both sides agree on a secret key without ever sending it, and everything after is encrypted with it. The certificate, signed by an authority the browser trusts, shows it's the real site and not the person in the middle.
? A query is fast in testing and slow in production*
- more or different data: more data|rows|size|distribution|small
- the plan in production: explain|plan|statistics|index
- others at the same time: lock*|load|concurren*|wait*|cache|busy
> Testing has a few thousand rows; production has millions, spread differently. Take the plan from production with EXPLAIN ANALYZE, compare indexes and statistics, then look for locks and load at that hour.
? Two users buy the last ticket at the same moment*
- both read "one left": both|read|see|one left|race
- one waits or fails: lock*|wait*|for update|constraint|version|atomic
- the loser gets a clear answer: sold out|message|roll*|error|retry|fail*
> Without care both read "one left" and both sell it. With UPDATE … SET left = left - 1 WHERE left > 0, or a row lock, the second waits, then finds none and changes no row; that user sees "sold out".
? When does an index on (city, date) not help?
- a filter on date alone: only date|date alone|without city|leftmost|first column
- a function around the column: function|lower|year(|cast|wrapped
- most rows match: most|many rows|half|large share|low
> When I filter by date alone: it's sorted by city first, like a phone book by surname. Nor when a function wraps the column, or when most rows match and reading the table is cheaper.
? Repeatable read or serializable*
- two that each look right alone: write skew|skew|two|both|each
- an example: doctor*|on call|balance|meeting|example|room
- phantoms, in some databases: new one|new meeting|phantom*|new row*|insert*
- the cost of serializable: retry|slower|abort*|serialization
> Write skew. Two doctors on call each see that the other is there and both sign off; each step is right alone, together nobody is left. Some databases also let new rows appear between two reads. Serializable would make one fail and retry.
? How do you add a column to a table with 200 million rows*
- an empty column first: null*|empty|without default|nullable|add column
- fill in small batches: batch*|small|chunk*|backfill
- no long lock: lock*|online|concurrent*|block*
- the constraint at the end: not null|constraint|valid*|then|index
> Add it as nullable, which only changes the description. Let the new program write it, fill old rows in batches of a few thousand with pauses, then add the constraint without a long lock.
? Design payments for a ticket site*
- never charge twice or lose one: twice|double|lost|idempoten*|never
- the states of a payment: pending|state*|status|paid|failed
- the seat is held for a time: hold|reserve*|minutes|expire*
- the bank's message is checked: signed|trust only|webhook|callback|verify*|signature|reconcil*
> Never: charged twice, paid without a ticket, ticket without payment. Hold the seat for some minutes, create a payment with its own key in state pending, send them to the bank, and trust only the bank's signed message. Compare all with the bank daily.
? The bank answers after 30 seconds*
- pending, neither yes nor no: pending|unknown|state|waiting
- ask again later: poll*|ask*|check* status|retry|webhook|later
- the seat stays held, the user is told: hold|keep|tell|message|user
> A payment in state "pending" with its id, the amount and the time. Never guess. Ask the bank for the status with the same id until it says yes or no, keep the seat meanwhile, and tell the user what's happening.
? How do you make a retry safe?
- a key for each wish: idempoten*|key|id|unique|token
- the first answer is kept: store*|same answer|saved|return*|remember*
- waiting longer each time: backoff|wait*|longer|jitter|limit*
> The client sends a unique key with the request and the same key when it tries again. The server keeps the key with its result and returns that instead of doing it twice. Wait longer between tries, with some chance in it.
? How do you prove at the end of the day*
- compare with the bank's list: compare*|bank|statement|file|reconcil*
- both directions: both|missing|extra|either
- what happens to a difference: difference*|refund*|alert*|investigat*|person|fix*
> Reconciliation: take the bank's file, match each payment by id and amount, and look both ways: theirs that we lack and ours that they lack. Every difference opens a case with an owner; the sum must close.
? Strong or eventual consistency for the seat map*
- strong where a seat is sold: strong|sell*|seat|book*|lock
- a seat map that's a little old is fine to look at: view|look|stale|eventual|second*|display
- the refund list may lag: refund*|eventual|later|minutes
> Selling a seat needs strong consistency: one winner. The map people look at may be a second old, as long as the sale checks again. The refund list may lag by minutes; the refund itself may not be lost.
? Search, payments, login, chat*
- build what sets you apart, buy the rest: differ*|core|buy|build|unique
- the way out: data|export*|standard*|adapter|switch|contract|notice
- the risk: price|lock-in|depend*|outage|privacy
> Buy payments and login: they're risky and the same for everyone. Search and chat too until they become the reason people come. Put each behind our own interface, own the data and check that it can be exported, and agree on notice and price.
? A vendor offers an AI feature that needs customer data*
- what data, and why so much: why each|which fields|which data|minimum|need*|less|purpose
- where it goes and how long: where|store*|india|country|how long|delete*|retention
- whether it trains their model: train*|model|other customers
- consent and law: consent|law|dpdp|gdpr|legal|contract|agreement
> Which fields and why each, where they're kept and for how long, whether they train on it, who else sees it, what customers agreed to, and what the law asks. Then a trial with invented data first.
? How do you decide between a rewrite*
- what the old one costs now: cost|slow*|bug*|time|today|hurt*
- the risk and length of a rewrite: doubled|guess|risk|months|year|twice|unknown
- a way in parts: part*|step*|strangler|gradual*|module|piece
> Put numbers on both: what the old system costs in weeks and incidents, and an honest guess for the rewrite, doubled. Usually the answer is neither: replace it part by part behind the same doors, starting where it hurts most.
? Which three numbers about engineering*
- how quickly and safely you deliver: idea to customer|time from|deploy*|lead time|deliver*|release*|frequency
- how reliable it is: trouble|uptime|incident*|outage*|availab*|recover*
- cost or something the business feels: cost|per customer|cloud|revenue|hiring|retention
> Time from idea to customer, hours of trouble customers felt, and cost per customer. Each with its trend and one sentence on what we do about it. No lines of code.
? Design a parking system for a mall*
- the classes: spot|floor|vehicle|ticket|lot|gate|payment
- kinds of vehicles and places: car|bike|truck|type|size|kind
- finding a free place: free|find*|assign*|nearest|available
> ParkingLot with Floors, Floors with Spots of a size, a Vehicle with a type, a Ticket with spot and time of entry, and a Price rule of its own. The lot finds a free spot that fits and gives a ticket.
? Two cars reach the last free place at once*
- taking the place is one step: atomic*|one step|lock*|synchron*|transaction
- one wins, the other is told: full|other|next|told|reject*|second
> Finding and taking the place happen in one step under a lock, or one UPDATE that only works while the place is free. The first gets the ticket; the second gets another place or "full".
? Now there are 200 malls*
- what moves out: database|payment*|report*|service*
- each mall works by itself: offline|local|own|each mall|region
- one place for the overview: central|report*|dashboard|aggregate*|sync
> Each mall must work when its line is down, so entry and exit stay local with their own small database. Payments and reporting move to central services that collect what the malls send.
? Which data must never be lost*
- payments and open tickets: payment*|ticket*|money|loan|order*
- kept twice, in different places: replica*|backup*|two|copy|another
- a restore that was tried: restore*|tested|tried|practice*
> Payments and open tickets. In a database that confirms after writing to disk and to a second machine, with daily backups elsewhere. A backup counts only once a restore was tried.
? Design a URL shortener. What do you ask*
- how many links and visits: how many|per day|visits|scale|traffic|users
- how long links live, own names: expire*|how long|custom|own name|forever
- what else: count*|analytics|statistics|private|abuse
> How many new links and visits a day, how long must a link live, may people choose the name, do we need statistics, and what about harmful addresses? The visits decide the design: far more reads than writes.
? Estimate writes and reads a second*
- links a day to links a second: per day|86,400|86400|second|divide*
- reads as many times the writes: times|100|reads|ratio
- storage: bytes|gb|tb|years|per link
> Say 10 million links a day: about 120 writes a second, and 100 times that in reads, 12,000 a second, with peaks of three times. In five years 18 billion links at 500 bytes: 9 TB.
? Reads are a hundred times the writes*
- a cache: cache|redis|memory
- near the user: cdn|edge|near|region
- replicas: replica*|copies|read only
- the wrong or old answer: stale|old|expire*|ttl|wrong
> A cache for the popular links in memory, answers at the edge near the user, and read replicas behind. An answer may be old for the time it is allowed to live; for a link that never changes that's fine.
? One link goes viral*
- the one cache server that holds it: one server|hot|same|shard|key
- copies of the hot key: copy|copies|replicat*|local|every server
- one request to refill, not thousands: one request|stampede|single|lock|coalesc*
> The one cache machine with that key gets hot. Keep hot keys in each server's own memory for some seconds, or copy the key. When it expires, let one request fetch it while the others wait or get the old one.
? How do you know the system is healthy at 3 a.m.?
- what users feel: user*|error rate|latency|slow|success
- an alert that wakes someone, with a limit: alert*|page|threshold|on call
- a test from outside: outside|synthetic|probe|ping|health check
> Watch what users feel: share of failed requests, the 99th percentile of time, and traffic against the usual. An outside check opens a real link every minute. Alerts only for what needs a person now, with a note on what to do.
? Design the home feed of a social app*
- what the feed needs, first: what|require*|follow*|post*|read*|numbers
- numbers: million|per second|reads|writes|estimate
- the main pieces: feed|cache|service|database|queue|fan*
> Start with needs and numbers: who follows whom, posts and reads a day, how fresh. 50 million users opening it ten times a day is about 6,000 reads a second, 20,000 at peak. Then posts, the graph, a ready-made feed in a cache, and ranking on top.
? Build the feed when somebody posts*
- on posting, fast to read: write|push|fan-out|fast read*|ready
- on reading, cheap to post: read|pull|on demand|merge
- the star's account is handled apart: star|celebrity|million*|both|hybrid|mix
> Push into followers' feeds for normal accounts, so opening is quick. A film star with 20 million followers would mean 20 million writes a post, so those are fetched when the feed is read and mixed in.
? Your cache holds yesterday's feed after a delete*
- how bad: a deleted post is worse than an old one: privacy|bad|legal|depends|serious|trust
- check on reading: look the posts|looked up|check*|filter*|on read|exist*|when shown
- remove on the event: invalidat*|event|remove*|delete*
> An old like count is harmless; a deleted post still shown breaks trust and sometimes the law. Keep only ids in the feed and look the posts up on reading, so a deleted one disappears at once; clear the caches behind.
? The region in Mumbai goes down*
- traffic moves to another region: hyderabad|turns to|another region|failover|redirect*|dns|switch
- what is missing or old: old*|lag|last|seconds|read only|missing
- what still works: read*|still|works|degrad*|post*
> Traffic turns to Hyderabad within a minute or two. A user in Delhi sees the feed, perhaps missing the last seconds, and posting may pause while the new main database takes over. Better limited than gone.
? Which part would you build last*
- a part that isn't needed to start: recommend*|ranking|analytics|search|notifi*|last
- the reason: because|need*|first|users|learn*|until
> Ranking: a feed in order of time works from the first day. Without users there's no data to rank by, and the simple version tells us whether people come back.
? You're the first engineer of a health records startup*
- a small thing that works for one clinic: one clinic|small|simple|first|upload|record*
- safety from the first day: encrypt*|access|login|audit|log*|backup*
- what you refuse: microservice*|not build|refuse|ai|blockchain|app for every|later
> One clinic, one flow: register a patient, add a record, find it again. From the first day login by role, encryption, a log of who read what, and backups. I'd refuse several services, our own login system, and any AI.
? At what point do you split the one service*
- a pain that's real: when|team*|deploy*|wait*|slow*|scale different*
- along a business line with its own data: own data|business|boundary|domain|billing|line
- what it costs: network|complex*|monitor*|cost
> When teams wait for each other to release, or one part needs far more machines. Along a business line that owns its data, such as billing. Not by layers, and not before it hurts: each split adds a network in between.
? Where does patient data live*
- where, and encrypted: india|region|encrypt*|database|stored
- who: role*|need to know|doctor*|least|permission*|access
- proof: audit|log*|who read|record|report*|cannot be changed
> In a database in India, encrypted on disk and on the way. Access by role and by treatment: a doctor sees own patients. Every reading is written to a log nobody can change, and that log is what the auditor gets.
? Your cloud bill doubled in a month*
- split the bill: service|tag*|split|by team|which|breakdown
- what changed when: when|day|release|change*|traffic|compare*
- quick fixes: unused|size|storage|delete*|reserve*|log*|turn off
- a guard: alert*|budget|limit*|owner
> Cut the bill by service, team and day, and find the day it turned; then what was released then. Usual suspects: logs, traffic between regions, forgotten machines, a missing cache. Fix the largest, then a budget alert with an owner.
? What's your plan for the day the main database is lost?
- a copy that takes over: replica|standby|failover|second
- backups elsewhere: backup*|another region|copy
- how much time and data may be lost: rto|rpo|minutes|how much|how long
- it was practised: practise*|practice*|drill|tested|tried
> A standby that takes over within minutes, backups in another region with every change of the last days, and a written page of who does what. We've agreed how much may be lost, and we practise it twice a year.
? You're given prices for each day*
- every pair first: every pair|two loops|all pairs|brute|nested
- its cost: n2|n2|n^2|quadratic|o(n2|n squared
- the lowest so far, in one pass: lowest|minimum|min|so far|one pass|smallest
> Try every pair of days: n² steps. Better: walk once, remember the lowest price so far, and at each day ask what selling today would bring. One pass, two variables. If prices only fall, the answer is no trade.
? Print a binary tree level by level*
- a queue: queue|fifo|first in
- a level at a time: level|size|each round|count
- the widest level as the cost: widest|width|n/2|half|o(n)|leaves
> Put the root into a queue. While it isn't empty, take as many nodes as it holds now, that's one level, and add their children. At worst it holds the widest level, about half of all nodes.
? Courses need other courses first*
- a graph with arrows: graph|directed|edge*|arrow*|node*
- start from those with no needs: no open|open needs|in-degree|indegree|zero|no prerequisite*|none|topological
- a circle means no order: cycle|circle|left over|loop|not all
> A graph with an arrow from each course to those that need it. Take courses with no open needs, remove their arrows, repeat. If some are left at the end, they form a circle and no order exists. Time is nodes plus arrows.
? What's the time and the space of your solution*
- the time and why: o(|linear|n log|time|each
- the space: space|memory|extra|constant
> Say both with a reason: "each item is looked at once, so O(n); the map can hold all of them, so O(n) memory too".
? Can you do it in one pass?
- what you remember while walking: remember*|keep|so far|variable*|map|seen
- why that is enough: enough|because|only need|never|before
> Usually yes, if you can say what must be remembered from the part already seen. Name it, show that the rest is never needed again, and give its size.
? Tell whether a linked list has a loop*
- a slow and a fast pointer: slow|fast|two pointer*|tortoise|twice
- the gap closes by one each step: one step|gap|distance|closes|closer|catch*
- the end means no loop: null|end|none|no loop
> One pointer moves one step, the other two. Without a loop the fast one reaches the end. Inside a loop the gap between them shrinks by one each step, so it reaches zero: they must meet.
? In how many ways can you climb n stairs*
- the last step splits it: last step|n-1|previous two|n - 1|sum of
- Fibonacci: fibonacci|1, 2, 3, 5|pattern
- without repeating work: memo*|dynamic|store*|two variables|bottom
> The last step was 1 or 2, so ways(n) = ways(n−1) + ways(n−2): the Fibonacci pattern. Keep only the last two numbers and it's n steps with no extra memory.
? Find the smallest window of a text*
- two ends that move: window|sliding|left|right|two pointer*
- a count of what's still needed: count*|need*|map|missing
- shrink while it still holds: shrink*|smaller|while|move left
- linear time: linear|o(n)|once|each letter
> Move the right end until the window holds everything, using a count of letters still missing. Then move the left end while it still does, noting the smallest. Each end passes over the text once: O(n).
? Count the islands in a grid*
- flood from each unseen piece of land: dfs|bfs|flood|visit*|neighbour*|neighbor*
- marking what was seen: mark*|visited|seen
- too big for memory: row by row|union|chunk*|part*|border|two rows
> Go over the cells; at each unseen land cell count one and flood its neighbours, marking them. If the grid doesn't fit, read it row by row, give labels, and join labels that touch with union-find; only two rows are needed at a time.
? Check whether brackets match*
- a stack: stack|last opened|push|pop
- why counting fails: order|([)]|mixed|kind*|crossed|count*
- something left at the end: empty|left|end
> Push every opening bracket; a closing one must match the last opened. At the end the stack must be empty. Counting says "([)]" is fine because the numbers agree; the order doesn't.
? What if the input is a hundred times larger?
- what the cost becomes: 100|times|10,000|quadratic|linear|slow*
- memory: memory|fit|disk|stream*|chunk*
- what you'd change: sort*|index|parallel*|split|better|sample
> A linear solution takes a hundred times longer, a quadratic one ten thousand times. Then ask whether it still fits in memory; if not, read it as a stream or in parts, or split the work by a key.
? Which inputs would you test first*
- empty and one: empty|one|single|zero
- repeats, sorted, reversed: duplicate*|same|sorted|reverse*|negative*
- the largest: large*|max*|limit*|big
- the reason: because|break*|boundary|usual|where
> Empty and one item, because loops start and end there; all the same; already sorted and reversed; negatives; and the largest allowed, for time and overflow.
? Find a number in a sorted list that was turned*
- one half is always sorted: half|sorted|one side
- how you see which one: compare*|left|middle|mid|first
- is the number inside that half: inside|between|range|target
- log time: log|binary|halv*
> Look at the middle. One half is always in order: the left one if its first item isn't larger than the middle. If the number lies between that half's ends, go there, else to the other. Still log n.
? Serialise a tree and build it again*
- an order of visiting: preorder|pre-order|level|dfs|bfs|order
- a mark for a missing child: null|mark*|#|none|missing|empty
- reading it back the same way: same order|recurs*|read*|rebuild|queue
> Write the nodes root first, and a mark such as # for every missing child. Reading back in the same order rebuilds it with one short recursion. Without the marks different trees would give the same text.
? Given coins, make an amount with as few as possible*
- the biggest first fails for some coins: 1, 3, 4|fail*|6|example|greedy
- build up from small amounts: dynamic|table|each amount|smaller|bottom|dp
- the cost: amount|times|o(
> With coins 1, 3 and 4, the amount 6 shows it: biggest first gives 4+1+1, but 3+3 is better. Work out the fewest coins for each amount from 1 up: 1 plus the best of amount − coin. Cost: amount times coins.
? Merge overlapping meeting times*
- sorted by start: sort*|start|order*
- compare with the last merged: last|previous|overlap*|end
- keep the later end: later of|max*|later end|larger|extend*
> Sort by start time. Then each meeting either starts before the last one ends, and the end becomes the later of the two, or it begins a new block. Sorting costs n log n, the walk n.
? Find the longest stretch of a text*
- a window: window|two pointer*|left|right|start
- where each letter was last seen: last seen|map|set|position|index
- jump past the repeat: jump|move|after|skip
> Keep a window without repeats and the last position of each letter. When a letter repeats inside the window, move the start just past its earlier place. Note the longest. One pass.
? Find the k largest numbers in a stream*
- a small heap of k: heap|size k|k items|priority
- a min-heap, the smallest on top: min-heap|min heap|smallest|top|root
- the cost for each number: log k|o(log|cheap*
> Keep a min-heap of size k: its top is the smallest of the best k. A new number only gets in if it beats the top, which then leaves. log k for each number, and only k in memory.
? Design a service that shortens links*
- how many links and visits: how many|per day|visits|scale|traffic|users
- how long links live, own names: expire*|how long|custom|own name|forever
- more reads than writes: read*|write*|ratio
> How many new links and visits a day, how long they live, custom names, statistics, abuse? Visits are far more than new links, so reading decides the design.
? Where does the data live, and how do you find it quickly?
- which database and why: database|sql|table|store*|key-value|because
- an index or a key: index|key|primary|hash*|lookup
- a cache for what's asked often: cache|memory|redis
> Say the table and its key, the one or two questions asked of it, and the index for each. Then a cache for what's asked most, and how it gets cleared.
? What breaks first when traffic grows ten times?
- the database or whatever everybody shares: database|shared|connection*|disk|single
- how you'd know: measure*|load test|monitor*|graph
- the first step: cache|replica*|index|queue|more servers
> Usually the database, because every server shares it. A load test shows where. First indexes and a cache, then read replicas, then splitting data; the servers themselves can simply be more.
? Which part would you cut to ship in two weeks?
- one thing named: cut|leave out|without|later|skip
- the user can still do the main thing: still|main|core|user*|works
- what you'd keep, safety: keep|not cut|secur*|test*|payment*|backup*
> Cut what the first users can live without, such as statistics or custom names. Keep the main path working, and never cut login, backups or money being right.
? Design the seat map of a cinema site*
- a hold with a time limit: hold|lock*|reserve*|minutes|expire*
- one winner by one step: atomic*|one|transaction|unique|first
- the other is told and the map updates: message|update*|taken|refresh|push
> A click makes a hold for some minutes with one database step that only works on a free seat, so one of the two wins. The other sees "just taken" and a fresh map. A hold that isn't paid ends by itself.
? Design notifications for an app with ten million users.
- a queue between event and sending: queue|kafka|worker*|async*|background
- kinds: push, mail, SMS: push|sms|email|channel*
- what the user wants, not too many: prefer*|limit*|quiet|opt|unsubscribe|settings
- failures and repeats: retry|duplicate*|fail*|once|idempoten*
> Events go into a queue; workers look at the user's settings and quiet hours, write the text, and send by push, mail or SMS. Failed ones are tried again with a key so nothing arrives twice. Big campaigns go behind urgent ones such as codes.
? Design a leaderboard that updates while a contest runs.
- a sorted set: sorted|zset|redis|heap|tree|rank
- the top and my own rank: top|my rank|own|around
- how fresh it must be: second*|refresh|push|poll|websocket|live
- ties and the final list: tie*|time|database|final|save*
> A sorted set of score and time keeps rank questions fast: top 50 and my neighbours. Refresh every few seconds, not at each change. The database keeps every submission, so the set can be built again and the final list checked.
? The system stops at 9:20 in the morning*
- who decides and who is told: who|call|tell|customers|contact*|team
- a way back or another system: roll back|backup|standby|switch|manual|failover
- a list of steps written before: runbook|checklist|steps|written|practis*|practice*
- knowing which orders are open: order*|position*|state|open|reconcil*
> Before the day: a written list of who decides, whom we call, how to switch to the standby or go back to yesterday's version, and how to find open orders and positions. And we've practised it, because at 9:20 nobody invents well.
? Check whether a number is prime*
- try divisors: divid*|remainder|modulo|%
- divisors come in pairs around the root: pair*|root|other factor|a times b|square root
- 1, 2 and even numbers: 1|2|even|less than 2
> Divide by 2, 3 and so on up to the square root. If n = a × b, one of them is at most the root, so a larger divisor would have shown its smaller partner already. 1 isn't prime, 2 is.
? Find the second largest number in a list*
- two values kept: two variables|largest|second|keep
- moving the largest down: becomes|move*|update*|old largest|shift
- repeats and short lists: duplicate*|same|equal|one element|less than two
> Keep the largest and the second. A larger number pushes the old largest to second; one in between replaces only the second. Say what equal numbers mean, and what a list with one number gives.
? Count the vowels in a sentence*
- a loop over letters: loop|each letter|each character|for
- a set of vowels: aeiou|vowel*|set|in
- capitals made the same: lower*|upper*|case|capital*
> Make the text lower case, go over each letter, and add one if it's in "aeiou". One pass.
? What's the difference between an array and a linked list*
- the array: reach any item at once: at once|index|random access|o(1)|direct*|contiguous
- the list: insert without moving others: insert*|delete*|pointer*|link*|shift*
- when each: most of the time|win|when|use|better|cache|often
> An array lies in one piece, so item 500 is reached at once, but inserting in front moves everything. A linked list inserts by changing two links, but must walk to item 500. Arrays win most of the time, also because the processor reads neighbours quickly.
? Print the first n Fibonacci numbers*
- a loop with two numbers: loop|two variables|previous|last two
- recursion repeats work: again|repeat*|same|recomput*|exponential|2^n
- the cure: remembering|memo*|store*|dynamic|iterat*
> A loop that keeps the last two. The simple recursion works out fib(3) again and again, so its calls nearly double with each n. Remembering results makes it n steps.
? Explain bubble sort*
- compare neighbours and swap: neighbour*|neighbor*|adjacent|swap*|compare
- the largest reaches the end each round: largest|end|round|pass|bubble*
- the cost: n2|n2|n^2|quadratic|o(n2|n squared|slow
- what's used instead: merge|quick|tim|built-in|library|n log n
> Compare neighbours and swap them if they're in the wrong order; after each round the largest is at the end. That's about n² steps, while merge sort or the built-in one needs n log n. It's good for learning, little else.
? Reverse a text without a built-in function*
- swap from both ends: both ends|swap*|first and last|two pointer*|start and end
- stop in the middle: middle|half|meet|cross
- odd length: odd|middle letter|alone|itself|stay*
> Swap the first and last letter and move inwards until the two positions meet. With an odd number of letters the middle one stays where it is, so the loop runs while left < right.
? You roll a die and may roll once more*
- the second roll is worth 3.5: 3.5|average|expect*
- keep 4, 5 and 6: 4|keep|5|6|above
- the answer, 4.25: 4.25|17/4
> A roll is worth 3.5, so keep 4, 5 or 6 and roll again otherwise. Half the time you keep 5 on average, half the time you get 3.5: 4.25.
? Two children, at least one is a girl*
- the equal cases: bg|gb|gg|cases|four|three
- the answer, 1/3: 1/3|one third|33
- how it was learnt matters: how|assum*|told|met|which|elder|depends
> Four equal cases; "at least one girl" leaves GG, GB and BG, so 1/3. That assumes we asked "is there a girl?". If we happened to meet one of them and she's a girl, it's 1/2.
? A stick is broken at two random points*
- no piece longer than half: half|longer|triangle inequality|each piece
- the area or the picture: area|square|region|integral|draw*
- the answer, 1/4: 1/4|one quarter|25%|0.25
> A triangle needs every piece shorter than half. Drawing the two points as a square, the good region is a quarter of it: 1/4.
? I draw cards from a shuffled pack*
- the four aces cut the pack into five parts: five|5 parts|gaps|equal|symmetr*
- 48 other cards shared: 48|others|9.6
- the answer, 10.6: 10.6|53/5
> The four aces cut the other 48 cards into five parts that are equal on average: 9.6 cards each. So the first ace is card 10.6 on average.
? Explain RAII*
- taken in the constructor, given back in the destructor: constructor|destructor|scope|lifetime
- the file: file|ifstream|close*
- the lock: lock_guard|lock|mutex|unlock*
- also when an error is thrown: exception|throw*|early return|error|always
> The object owns the thing: it opens in the constructor and closes in the destructor. A stream closes its file and a lock_guard frees its mutex when the scope ends, also after an exception or an early return.
? Two threads write to two different variables*
- the same cache line: cache line|64|same line|line
- the line moves between cores: other core|away from|invalidat*|bounce*|cores|ping|coheren*
- the cure: pad*|align*|separate|apart|alignas
> False sharing: both variables lie in one cache line of 64 bytes, so each write takes the line away from the other core. Put them on lines of their own with alignas(64).
? What's the difference between a reference and a pointer*
- a reference can't be null or moved to another: null|reseat|rebind|always|same object
- a pointer can: pointer|nullptr|change|arithmetic
- in the machine both are usually an address: address|same|machine|compile*|register
> A reference is another name: bound once, never null. A pointer is a value that can change or be null. In the machine both are usually an address, and often neither exists after optimisation.
? When does push_back move your data*
- when size reaches capacity: capacity|full|size|no room
- a new block, everything copied or moved: new block|realloc*|allocat*|copy|copied|move*
- pointers into it are dead: invalid*|dangling|dead|no longer
- reserve: reserve|known before
> When size equals capacity: it takes a larger block, moves all items and frees the old one. Every pointer, reference and iterator into it is then invalid. reserve() before, when the size is known.
? What is undefined behaviour*
- the standard promises nothing: anything|nothing|no guarantee|standard|allowed
- an example: past the end|harmless|overflow|out of bounds|use after|uninitiali*|data race|dangling|null
- why tests pass: works|by luck|optimi*|compiler|debug|today
- tools: sanitiz*|asan|ubsan|valgrind|warning*
> Something for which the language promises nothing, so the compiler may assume it never happens. Reading one past the end of an array often gives a harmless value and passes every test, until another optimisation level. Sanitizers find it.
? Three doors, one prize*
- the first choice is right 1 in 3: 1/3|one third|third
- the host knows where it is: know*|always|empty|host|you open
- switching wins 2 in 3: 2/3|two thirds|switch|yes
> Switch. The first door is right with 1/3, and that doesn't change when you open an empty one on purpose. The other 2/3 lie on the last door. If you'd opened one by chance, it would be 1/2.
? A drunk man stands one step from a cliff*
- an equation for the chance: p =|equation|p^2|recurs*|let p|quadratic
- with equal chances he falls for sure: 1|certain*|always|sure|half
- with a bias it can be less: 2/3|bias*|away|1/2|less
> Let p be the chance to ever go one step left. With equal steps p = 1/2 + p²/2, so p = 1: he falls sooner or later. If he steps away with 2/3, p = (1/3)/(2/3) = 1/2.
? A test is right 99% of the time, and one in a thousand*
- the base rate: 999|of 1,000|base rate|rare|one in a thousand|1 in 1000|prior
- false alarms outnumber the ill: false positive*|false alarm*|healthy|about ten|10
- the answer, about 9%: 9%|nine percent|1 in 11|about 10%|bayes*
> Of 1,000 people one is ill and found; about 10 healthy ones test positive too. So about 1 in 11, near 9%.
? What does a virtual call cost*
- finding the function through a table: vtable|table|pointer|indirect*|lookup
- the compiler can't inline: inlin*|optimi*|compiler
- when it matters: hot|loop|million*|tight|often|predict*
- what to do instead: template*|crtp|final|variant|avoid
> A look into the vtable and a jump the processor must predict: a few nanoseconds. The larger cost is that it can't be inlined. It matters in a loop that runs millions of times a second; there use templates or final.
? std::vector or std::list*
- a vector: vector|array
- neighbours in memory: contiguous|cache|prefetch*|neighbour*|neighbor*|side by side
- each list item is a jump: pointer*|jump*|miss*|node*|scattered|allocat*
> vector. Its items lie side by side, so the processor loads them ahead. In a list each step may be a cache miss of about 100 ns, plus two pointers of memory for each item.
? What does std::move do*
- it only casts: cast*|rvalue|nothing itself|permission|mark*
- the move happens in the constructor or assignment: constructor|assignment|take*|steal*
- the source stays valid but unknown: valid|unspecified|empty|moved-from|state
- const or no move constructor means a copy: const|copy|copies|no move
> It moves nothing: it's a cast that says "you may take from this". The move constructor does the work. The old object stays valid with an unknown value. On a const object it quietly copies.
? Make me a market on the number of petrol pumps*
- an estimate with its steps: people|cars|crore|lakh|per|estimate|about
- a bid and an ask: bid|ask|offer|at|buy|sell
- the width comes from how unsure you are: unsure|uncertain*|wide|confiden*|sure
> Two crore people, perhaps 40 lakh vehicles, each filling every ten days: 4 lakh a day, a pump serves about 1,500: some 270. I'd say 220 bid, 340 at. Wide, because my numbers could be wrong by a third.
? I buy from you at your price, twice*
- move up: up|higher|raise*|move
- you may know more than I do: know|information|informed|adverse|reason
- the width or the size too: wide*|size|smaller|spread
- I'm short now: short|position|inventory
> Up, and by more the second time: two buys tell me my price was too low, or you know something. I'm also short now, so I raise both sides, make the market wider and offer less.
? You're long 50 contracts at the close*
- the choice: flatten or hold: flat*|sell|close|hold|hedge
- the cost of getting out: spread|impact|slippage|cost|cross
- the risk overnight: overnight|gap|risk|limit*
> Usually get flat: sell part passively before the close, the rest across the spread. The cost is half the spread and the impact, against a night of risk. Holding needs a reason and room in the limit; or hedge with something that moves alike.
? I'm thinking of the sum of three dice*
- the average, 10.5: 10.5|3.5
- a width from the spread, about 3: 3|spread|deviation|wide|width
- with a 6, about 13: 13|6 +|6 plus|7
> The average is 10.5 with a spread of about 3: 10 at 11. Told that a particular die is a 6: 6 + 7 = 13, so 12.7 at 13.3. If you only said "at least one is a 6", it's a little less, about 12.7.
? How sure are you of your last number*
- a number in percent: 80%|90%|70%|60%|50%|%|percent|out of
- a range that goes with it: between|range|from|within
- a bet that fits it: bet|risk|size|odds|lose
> Give a range and its chance: "80% that it's between 220 and 340." Then bet as if it were true: at 80% I'd risk 4 to win 1, and not everything, because I'm often too sure.
? How do you measure a latency of 800 nanoseconds*
- a cheap clock: tsc|rdtsc|hardware|timestamp|cycle*|clock
- the measuring costs time as well: 20 ns|sums later|overhead|cost|disturb*|change
- outside the machine: tap|switch|card|nic|outside|wire
- percentiles, not the average: percentile|99|histogram|tail|distribution
> Read the processor's cycle counter, about 20 ns, into a buffer made beforehand, and do the sums later. To be sure, take time stamps on the wire with a tap. Look at the 99th and 99.9th percentile, not the average.
? Which part of the hot path may allocate memory*
- none: none|no|never|nothing
- everything is taken before: at the start|made at|before|pool|prealloc*|startup|reserve*|arena
- how you make sure: hook*|test*|count*|override|profil*|malloc
> None. Pools and buffers are taken at the start and their pages touched. A test replaces operator new with one that fails while the hot path runs, so an allocation can't slip in.
? Design an order book for one instrument*
- add, cancel and best price: add|cancel*|best|match*|modify
- a structure for levels and orders: level*|array|map|list|queue
- cancel by id in one step: id|hash*|o(1)|pointer|direct*
- most messages are far from being trades: cancel* most|often|most|top
> Add, cancel and best price must be quickest, since most messages are adds and cancels near the top. An array of price levels, each with a list of orders in time order, and a table from order id to its place so that a cancel takes one step.
? A packet arrives at the network card*
- the card writes it to memory: dma|memory|ring|buffer|card
- interrupt or polling: interrupt|poll*|kernel|bypass
- kernel, socket and copies: kernel|socket|copy|copies|stack
- the short way: bypass|dpdk|onload|user space|busy
> The card writes the packet into a ring in memory by DMA, then raises an interrupt; the kernel runs its network code and copies it to my socket. With kernel bypass my program watches the ring itself, with no interrupt or copy: a few microseconds become less than one.
? Your feed skips a sequence number*
- stop trusting the book: stop|stale|trust|mark*|pull|cancel*
- the other line: second line|other line|line b|a and b|second feed|redundan*|arbitrat*
- ask again or take a snapshot: retransmi*|request|snapshot|recover*|rebuild
- keep the later ones: buffer*|queue|keep|wait
> In the microsecond: look at the second line, which often has it, and keep later packets waiting. If it's really missing, the book can't be trusted: pull the quotes. Within the second ask for it again or load a snapshot and apply what waited.
? You tried 200 signals and one has p = 0.01*
- two of 200 look so by luck: two|2|200|luck|chance|expect*
- a stricter line: bonferroni|correct*|0.00025|divide*|stricter|multiple
- fresh data: nobody has touched|untouched|new data|out of sample|unseen|hold*out|later
> Nothing yet: with 200 tries, two look that good by luck. A corrected line would be 0.01/200. Test it once on data nobody has touched, and ask why it should work.
? Which assumptions of linear regression break for prices*
- errors that aren't independent: go together|together in time|autocorrel*|independent|correlat*|serial
- calm and wild times: volatil*|varian*|heterosked*|cluster*
- fat tails: fat|tail*|outlier*|normal
- what you do: returns|robust|newey|weight*|difference*
> Errors go together in time, their size changes between calm and wild days, and the tails are fat. Prices themselves also wander. Use returns instead of prices, robust errors such as Newey-West, and weight by volatility.
? How would you find out whether a signal is only a cost*
- take the full costs off: spread|fee*|cost*|slippage|impact|tax
- trade at the price you could have had: bid|ask|mid|fill*|realistic|price
- turnover: per trade|turnover|how often|trades|holding
> Trade it at the bid and ask, not the middle, take fees, taxes and impact off, and delay it by a realistic time. If the profit goes, it was the bounce between bid and ask. Compare gain per trade with cost per trade.
? Two signals work alone and not together*
- they say the same thing: correlat*|same|overlap*|redundan*
- weights that aren't steady: collinear*|unstable|weight*|noise|overfit*
- both trade at the same moment: cost*|crowd*|same trade*|size
> Probably they're the same idea twice, so together they add no information, only size and cost, and a regression gives them wild opposite weights. Look at their correlation and at what the second adds after the first.
? Your backtest makes money every month*
- looking into the future: tomorrow's|look*ahead|future|leak*|tomorrow
- costs and fills: cost*|fill*|slippage|spread|fee*
- only the survivors: vanish*|surviv*|delisted|bankrupt|universe
- too many tries: overfit*|tries|tuned|many
> A bug first: tomorrow's data in today's decision. Then fills at prices nobody would have given, missing costs, companies that vanished missing from the data, and too many versions tried. Real strategies have bad months.
? You sold a call. What are you afraid of*
- a price that rises: rise*|up|delta|unlimited
- moves that get bigger: gamma|volatil*|vega|jump*
- the hedge: buy|underlying|stock|delta|hedge
- it needs doing again and again: again|rebalanc*|adjust*|often
> The price jumping up, and volatility rising. Buy delta shares against small moves and adjust as it moves; that costs, because I buy high and sell low. Against jumps and volatility only another option helps.
? Volatility doubles overnight*
- options gain or lose by vega: vega|option*|short vol|long vol|value
- the risk of the whole book grows: risk|var|double*|limit*|margin
- what you do: reduce*|cut|smaller|hedge|wider
> Short options lose at once by vega, margins rise, and the same position now carries twice the risk. I'd cut sizes to about half, quote wider, and buy back the most dangerous options first.
? How much of your money do you bet on a coin*
- Kelly: 2p − 1: kelly|2p|edge
- the answer, 10%: 10%|ten percent|0.1
- less in practice: half|less|uncertain*|estimate|drawdown
> Kelly says 2 × 0.55 − 1 = 10% of what I have. In practice about half of that: the 55% is an estimate, and full Kelly means very deep losses on the way.
? Which position would you close first*
- the one that can hurt most: risk|largest|hurt|tail|concentrat*
- what is hardest to sell later: liquid*|illiquid|sell|exit
- for its reason: reason|edge|thesis|no longer|expected
> The one with the most risk for the least expected gain, and among those the one that gets hard to sell when things go wrong. Not the one that merely lost: what I paid doesn't matter now.
? Design a matching engine*
- orders in, trades and updates out: input|output|order*|trade*|ack*|event*
- price, then time: price|time|priority|first
- one thread, in order: single|one thread|sequence*|order*|sequential
> In: new, change and cancel, each with a sequence number. Out: receipts, trades and book changes. One thread takes them strictly in order and matches by price, then time. The rest, such as checks and sending, sits around it.
? How do you make its answer the same every time*
- one order of input: sequence|one order|single|numbered
- no clock or chance inside: clock|random|time|thread*|determinis*
- replay as proof: replay|log|compare*|same output
- no floating point for prices: integer*|tick*|float*
> One numbered list of input and one thread. Time comes in with the message, never from the clock; no chance, no order that depends on a hash table, prices in whole ticks. Replaying yesterday must give the same output byte by byte.
? It must restart in ten seconds without losing an order*
- every order is written down before the answer: log|journal|write* before|durable|disk
- a snapshot now and then: snapshot|checkpoint
- replay only the rest: replay|rest|since|after
- or a second machine that follows: standby|replica|second|follow*|hot
> Write each input to a log on two machines before confirming it. Save a snapshot every few minutes; on restart load it and replay what came after. Better still, a second engine follows the same log and takes over.
? What do you log, and how*
- inputs, decisions and times: input*|decision*|time*|order*|event*
- the hot thread only writes numbers to a ring: ring|buffer|queue|binary|lock-free
- another thread makes the text: another thread|other thread|background|async*|later|format*
> Every input, decision and time stamp. The hot thread only copies numbers into a ring buffer, some 20 ns; another thread on another core turns them into text and writes the file. If the ring is full, count what was dropped.
? Design a backtest for a signal that trades every minute*
- only what was known then: known|time|point in time|before|delay
- orders, fills and queues: fill*|queue|bid|ask|partial|order*
- costs and delay: cost*|fee*|latency|slippage|delay
- positions and limits: position*|limit*|risk|inventory
> Minute by minute with only what was known then: the signal, a delay, an order, a fill at the bid or ask or by the queue, fees and taxes, the position and its limits. The same code as in trading, only with recorded data.
? Where can tomorrow's data leak into today?
- numbers corrected later: revis*|correct*|restat*|adjusted
- a statistic over the whole time: whole|full sample|mean|normali*|scal*
- the list of companies: universe|index member*|surviv*|delisted
- a price at the same moment: same closing|closing price|close|same bar|same minute|time stamp*
> Prices adjusted for later splits, figures revised afterwards, scaling by the whole period's mean, today's index members used for the past, and trading at the same closing price that made the signal.
? How do you charge costs*
- fee, spread and impact: fee*|spread|impact|tax*|slippage
- impact grows with size: size|volume|square root|grow*|share
- try double: double|twice|sensitiv*|wrong|range|pessimis*
> Fees and taxes exactly, half the spread for each crossing, and impact growing with the share of volume, roughly by its square root. Check against real fills. Then double them: a strategy that dies at twice the cost is not one to trade.
? When do you stop researching*
- a line set before: before|criteri*|line|decide*|threshold|plan
- a small live trial: small|live|paper|pilot
- compare live with the backtest: compare*|expected|differ*|match
> When it passes a line set beforehand on untouched data, with costs doubled. Then trade it very small and compare fills and results with the backtest. More polishing on old data only fits it better to the past.
`;
