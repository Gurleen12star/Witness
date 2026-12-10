# Company interview research (December 2026)

What candidates publicly report being asked, by company, for the six practice courses. This is the
raw material for the Learn "Interview questions" cards. Rules for turning it into content:

- Every question is written fresh, in Witness's own words, with hidden tests. No wording is copied.
- A company badge is shown only where a public source below names that company for that topic.
  Everything else is tagged "commonly asked".
- Each badge links to its source. Reports are anonymous and unverified; say so on the card.

## Sources worth mining (public)

| Source                                               | Good for                                       | Notes                                                 |
| ---------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------- |
| Glassdoor interview pages per company and role       | Amazon, Flipkart, Wipro, Razorpay, Infosys     | Anonymous; link the company page, not a single review |
| LeetCode Discuss interview experiences               | Flipkart UI Engineer 1 and 2, Paytm, Microsoft | Full round-by-round write-ups                         |
| GeeksforGeeks interview experiences                  | Flipkart (SDE and UI), Zomato, Amazon          | Candidate-written                                     |
| Naukri Code360 interview experiences                 | Amazon, Razorpay, Paytm                        | Round, topic list, problems                           |
| explainthis.io, Medium, dev.to personal write-ups    | Amazon FEE                                     | Single candidates                                     |
| GreatFrontEnd company guides (Google, Microsoft)     | Frontend topics by company                     | Partly paid; use as a topic index only                |
| NamasteDev "JavaScript questions by company"         | Amazon, Flipkart, Walmart, Ola, Oyo            | Third-party list; verify against a second source      |
| careerforfreshers.com, beginnersly.com, teknowell.in | TCS, Infosys, Wipro fresher rounds             | SQL, React, JS, projects                              |

## By company: topics reported

### Amazon (frontend engineer, SDE, full stack)

- Build a small UI component or a like button with plain HTML, CSS and JS, or in a framework.
- JavaScript: event loop (macrotask versus microtask), curried sum, debounce, Promise.all polyfill.
- DSA: Blind-75 style, hash maps, trees (same tree, reverse a linked list), implement a stack.
- Design: a flashcard system; frontend system design for senior roles.
- SQL: second-highest salary without LIMIT, customers active every month, manager team sizes,
  joins and window functions.
- Behavioural (Leadership Principles) in every round.

### Flipkart (UI Engineer I, II)

- Machine coding, 90 to 180 minutes, vanilla JS, no framework, then a review.
- Flat list to tree; async concurrency control and worker pool; custom Promise.
- JS depth: event delegation, closures, currying, hoisting, var versus let, deep clone,
  debounce, event loop, TypeScript versus JavaScript.
- React: how reconciliation and the virtual DOM work.
- PS/DS round: water between poles; n-ary tree follow-ups. A product design round.

### Microsoft (frontend)

- Event emitter with unsubscribe.
- System design from Teams: chat, meeting layouts, reconnect; choose a frontend or backend deep dive.

### Google (frontend)

- JavaScript without an IDE; DOM querying and mutation, event propagation, event delegation.
- CSS layout; closures; prototypal inheritance; fetch and XHR; HTTP headers.
- Browser security (XSS, XSRF); frontend latency. System design for senior loops.

### TCS, Infosys, Wipro (freshers and early career)

- SQL in almost every technical round: second-highest salary, duplicates, DELETE versus DROP versus
  TRUNCATE, WHERE versus HAVING, joins, normalisation, SQL injection.
- React: props versus state, hooks, lifecycle. Closures, media queries, flexbox.
- REST: walk through a POST from a React page. Projects on the resume.
- Infosys coding: an array problem on the largest index difference under a divisibility rule.

### Razorpay

- Machine coding is the hardest round. Senior loops are reported to skip algorithm questions in favour of
  real-world design (a parking lot). Node.js, REST, OOP, DBMS. Their own prep doc says questions are
  kept confidential, so expect few public lists.

### Paytm, Swiggy, Zomato

- Resume-based rounds plus system design (Paytm). JS, React, Next, Node, Express.
- Backend design for a new service (Swiggy). SQL versus NoSQL; design an order table; asynchronous
  work in Node (Zomato).

### Node and Express, across companies

- Event loop phases, streams, middleware, error handling, authentication and authorisation,
  dependency management, CPU-heavy work.

## Cross-company JavaScript list (third party, unverified)

One aggregator tags these with companies: debounce (Meta, Google, Flipkart, IBM, MakeMyTrip),
throttle (Google, Meta, Tekion), auto-retry promises (Amazon, Flipkart, Adobe, PayPal, Swiggy),
Promise.all (several Indian product companies), allSettled (Tekion, Adobe), any (Zepto),
pipe (Adobe). Use as "commonly asked" unless a second source agrees.

## What this means for "top 50 per company per course"

Verified, company-named items per company and course are mostly 5 to 25, not 50. Flipkart and Amazon
frontend/JavaScript, and the TCS, Infosys, Wipro SQL set, come closest. To avoid padding with
invented tags, each company card will show the verified count and a "commonly asked" shelf under it.
