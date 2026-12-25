/** Answers for the AI and data tracks. See general.ts for the notation. */
export const DATA = String.raw`
? Why is a NumPy operation on a million numbers faster*
- one block of memory with one type: contiguous|block|same type|one type|dtype|packed|memory
- the loop runs in compiled code: compiled|c code|in c|native|fortran
- Python checks the type at every step: type check*|interpret*|object*|overhead|boxed
> NumPy keeps the numbers side by side with one type and runs the loop in compiled code, often several numbers at a time. A Python loop unpacks an object and checks its type a million times.
? A test is 99% accurate for a disease 1 in 1,000*
- the base rate: 999|base rate|rare|1 in 1000|1 in 1,000|prior|few people
- false alarms outnumber the ill: 999 healthy|false positive*|false alarm*|healthy people|about ten|10 people
- the answer, about 9%: 9%|nine percent|1 in 11|about 10%|bayes*|1 in 10
> Of 1,000 people one is ill and tests positive; about 10 of the 999 healthy do too. So a positive means about 1 in 11, near 9%. Worried enough for a second test.
? A function's default argument is a list*
- the default is made once: once|when the function is defined|definition|def runs|created one
- every call shares it: the same one|share*|same list|keeps|between calls|mutat*
- None as the default: none|inside the function|new list
> The list is made once, when def runs, and every call without the argument changes the same one. Use None as the default and make a new list inside.
? You roll two dice. What's the chance the sum is at least 10?
- all 36 outcomes: 36|thirty six|outcomes
- the count for 10, 11 and 12: 3|2|1|three ways|six ways|6
- the answer, 1/6: 1/6|one sixth|6/36|16.7%|0.167|one in six
> 36 equal outcomes. Ten comes in 3 ways, eleven in 2, twelve in 1: 6 of 36, one in six.
? How would you find the five most common words*
- reading line by line: line by line|stream*|chunk*|generator|iterate|not load
- counting in a dictionary: counter|dictionary|dict|count*|hash*
- the top five without sorting everything: heap|most_common|nlargest|top 5|top five|sort*
> Read line by line, tidy the words, count in a dictionary, then take the top five with a heap. If even the counts don't fit, split words into files by hash and count each.
? Explain the difference between a pandas view and a copy*
- a view shares the data, a copy doesn't: share*|same data|window|original|separate|own data
- chained selection makes it unclear: chain*|two steps|twice|slice of|bracket*
- loc or an explicit copy: loc|.copy|copy()
> A view looks at the same data, a copy has its own. After selecting twice pandas can't say which you changed, so it warns. Do it in one step with .loc, or call .copy() when you mean a copy.
? groupby then apply is slow on your data*
- built-in aggregations: agg|built-in|sum|mean|transform|vectori*
- why apply is slow: python function|each group|per group|loop*
- less data or another engine: category|categorical|columns|polars|duckdb|sql|parallel*|sample
> apply calls a Python function for each group. Use built-in agg or transform, keep only the columns needed, turn text keys into categories, and move to SQL or Polars if it's still slow.
? Find each customer's second most recent order.
- a number for each order within the customer: row_number|rank|dense_rank|window|partition
- newest first: order by|desc*|newest|recent first|latest first
- keep number two: = 2|2|two|second|where|filter*
> ROW_NUMBER() OVER (PARTITION BY customer ORDER BY date DESC), then keep the rows numbered 2. Decide what two orders at the same time mean, with an id to break the tie.
? What's the difference between WHERE and HAVING*
- WHERE works on rows before grouping: before|row*|where filter*
- HAVING works on groups after: after|group*|aggregate*|having filter*
- an example that needs it: count|sum|avg|example|more than|orders
> WHERE drops rows before they are grouped; HAVING drops groups afterwards. Customers with more than three orders in March: WHERE for March, HAVING COUNT(*) > 3.
? Compute a 7-day rolling average*
- a row for every day, also the empty ones: calendar|date table|every day|generate_series|missing day*|zero*
- a window of seven rows: window|over|preceding|rolling|6 preceding
- zero for days without sales: coalesce|zero|0|null
> Join a calendar to the daily sums so that empty days exist with 0, then AVG over the current row and the 6 before it, ordered by day. Without the calendar the window takes 7 rows, not 7 days.
? LEFT JOIN returns more rows than the left table*
- several matches on the right: duplicate*|many|several|more than one|multiple match*|one to many
- checking the key: unique|key|count|group by|distinct
- the fix, one row for each key first: one row before|aggregate*|dedup*|distinct|before the join|row_number
> The right table has several rows for one key, so each left row comes back once for each match. Check the key with a GROUP BY … HAVING COUNT(*) > 1, then reduce the right side to one row before joining.
? What's the expected number of coin flips to see two heads*
- states, by heads so far: state*|let e|after one head|expect*|equation
- the equations: e =|1/2|half|0.5|recurs*
- the answer, 6: 6|six
> Let E be the wait from the start and A after one head. E = 1 + E/2 + A/2 and A = 1 + E/2. That gives A = 4 and E = 6.
? You toss a coin until two heads come in a row*
- states, by heads so far: state*|let e|after one head|expect*|equation|start again
- the equations: e =|1/2|half|0.5|recurs*
- the answer, 6: 6|six
> Let E be the wait from the start and A after one head. E = 1 + E/2 + A/2 and A = 1 + E/2, so A = 4 and E = 6.
? Daily active users dropped 20% yesterday*
- is the number right: tracking|log*|pipeline|data|bug|missing|correct
- cut by platform, region, version: platform|android|ios|region|country|version|segment*|channel
- compare with usual days: last week|same day|holiday|season*|festival|usual|trend
- what changed that day: release|deploy*|outage|campaign|change*|launch
> First, is the counting right: did yesterday's logs all arrive? Then compare with the same weekday, and cut by platform, version, region and new against returning. A drop in one cut points to the cause: a release, an outage, a holiday.
? Explain the bias–variance trade-off*
- bias, too simple: too simple|underfit*|bias|misses|straight
- variance, too close to the sample: overfit*|variance|noise|memori*|too complex|different sample
- how you balance them: validation|regulari*|depth|more data|tune|cross
> A shallow tree misses the pattern (bias): bad on both sets. A very deep one learns the noise (variance): great in training, bad on new data. Choose the depth where the validation error is lowest.
? Why do we need a separate validation set*
- the validation set is for choosing: choos*|tun*|select*|hyperparameter*|decid*
- the test set is used once: once|final|untouched|never|end
- reuse makes the test too kind: too good|optimis*|leak*|bias*|fit to the test|overfit*
> You choose models and settings on the validation set. If you chose on the test set, you'd fit to it and its score would be too good. The test is opened once, at the end.
? Derive the gradient of mean squared error*
- the loss: mean|squared|1/n|loss|(y|error
- the chain rule: chain|derivative|differentiat*|partial|2
- the result with x times the error: x^t|x transpose|times x|error times|2/n|(xw - y)
> Loss = (1/n) Σ (xᵢ·w − yᵢ)². By the chain rule the gradient is (2/n) Xᵀ(Xw − y): every input weighted by its error. Setting it to zero gives the normal equations.
? L1 versus L2 regularisation*
- L1 makes weights exactly zero: zero*|sparse|select*|lasso
- L2 makes all weights small: small*|shrink*|ridge|spread|square*
- when to use each: correlated|features|few|many|when
> L1 pushes some weights to exactly zero, so it also picks features. L2 shrinks all of them and shares weight between inputs that go together. L1 for few useful features, L2 as the usual choice.
? Your model scores 99% on training data and 70%*
- the name, overfitting: overfit*|variance|memori*
- check for a leak or a different split: same place|leak*|split|distribution|duplicate*
- what you try: regulari*|more data|simpler|dropout|early stopping|augment*|depth
> It overfits. First check that both sets come from the same place, then try a simpler model, regularisation, early stopping or more data, and watch the validation score.
? Name three kinds of data leakage*
- something known only later: future|later|after the event|target|time
- the same person in both sets: same customer|same user|same person|duplicate*|group*|both sets
- fitting the preparation on all the data: scal*|normali*|before split*|preprocess*|whole data|encod*
> A column written after the event, the same customer in training and test, and a scaler or an encoder fitted before the split. Each makes the score good and the model useless.
? When is accuracy a bad metric?
- classes that aren't balanced: imbalance*|rare|99%|unbalanced|few positive*
- mistakes with different costs: cost*|worse|false negative*|false positive*
- what to use instead: precision|recall|f1|auc|confusion
> When one class is rare: saying "no fraud" every time is 99.9% right. Or when one mistake costs more. Look at precision and recall, and choose the threshold by cost.
? Explain precision and recall to a doctor*
- precision in plain words: of all it calls|of those|flagged|called ill|positive test*|how many are really
- recall in plain words: of all ill|sick|missed|found|catch*
- which matters for screening: screening|miss*|recall|second test|follow*
> Recall: of all who are ill, how many the test finds. Precision: of all it calls ill, how many really are. A screening test must miss few, so recall comes first and a second test sorts out the false alarms.
? What does ROC-AUC measure*
- the chance that a positive ranks above a negative: rank*|higher than|random positive|order*|above
- every threshold at once: threshold*|all cut*
- PR-AUC when positives are rare: rare|imbalance*|pr|precision
> The chance that a random positive gets a higher score than a random negative, over all thresholds. With rare positives it looks too good, because true negatives are so many; there PR-AUC tells more.
? Your offline metric improved but the A/B test*
- the metric isn't what users want: proxy|metric|user*|not the same|goal
- old data favours the old model: bias*|logged|history|past|position
- too small or too short a test: power|sample|short|small|noise|long enough
- a bug between training and serving: serving|skew|bug|latency|feature*
> The offline metric may be a poor stand-in, the logged data favours the old model, the test may lack power, or serving computes a feature differently or slower. Check them in that order: skew and latency are quick to see.
? Why do neural networks need non-linear activations?
- layers without them collapse into one: one layer|collapse|linear|same as|single matrix|matrix
- what they allow: curve*|xor|non-linear|complex|any function|boundar*
> Without them every stack of layers equals one matrix, so only straight boundaries. A ReLU between layers lets the network bend them.
? Walk through backpropagation*
- the forward pass: forward|output|predict*|store*
- the loss: loss|error
- the chain rule, back to front: chain|backward*|from the end|last layer|gradient*
- the update: update*|learning rate|step|subtract
> Forward: compute and keep each layer's output, then the loss. Backward: the loss's slope at the output, times each layer's local slope by the chain rule. Then move every weight a small step against its gradient.
? Your RAG app gives confident wrong answers*
- is the right passage found: retriev*|passage*|chunk*|search|found|context
- does the answer keep to the passage: ground*|faithful*|cite*|source*|hallucinat*|prompt
- a set of questions to measure on: eval*|test set|questions|measure*|label*
- permission to say it doesn't know: say not|don't know|refuse|not sure|threshold
> Split the problem: look at the passages for twenty wrong answers. If the right one is missing, fix chunking and search. If it's there, tighten the prompt, ask for citations and let it say "not in the documents". Measure both on a fixed set.
? Your training loss is stuck*
- fit one small batch first: ten examples|one batch|small batch|overfit a|few examples
- the learning rate: learning rate|lr
- the data and the labels: label*|data|input*|normali*|shuffle*
- gradients: gradient*|vanish*|explod*|zero|nan|activation*
> Can it learn ten examples by heart? If not there's a bug: labels, loss, or a layer that isn't updated. Then the learning rate, up and down by ten, then inputs' scale and the size of gradients in each layer.
? What is an agent, and what makes one unreliable?
- a model that chooses steps and tools in a loop: loop|tool*|decid*|step*|act*
- small errors that add up: 95%|add up|compound*|error*|each step|multiply|long
- limits and checks: limit*|check*|approve*|human|test*|budget|log*
> A model that picks its next step, uses a tool, reads the result and goes on until done. At 95% a step, ten steps succeed about 60% of the time. Keep tasks short, check results, cap the steps, and ask before what can't be undone.
? Explain self-attention in plain words.
- each word looks at the others: each word|every word|look* at|other words|token*
- weights that say how much: weight*|score*|how much|query|key|softmax
- a mix as the result: mix*|average|sum|combine*|value*|context
> Each word asks all the others "how much do you matter to me?", turns the answers into weights that add to 1, and takes a weighted mix of them. So "bank" reads differently near "river" and near "loan".
? Dropout: what does it do*
- training: random units are off: random*|turn* off|drop*|zero*|training
- test: everything is on: test|all units|on|inference|full
- why, no unit can lean on another: lean on|rely|co-adapt*|robust*|ensemble|overfit*
- the scaling: scale*|1/p|divide|expected
> In training it switches random units off, so none can lean on another; the rest are scaled up to keep the size. At test time everything is on. It works like an average of many smaller networks.
? You have 500 labelled images*
- a pretrained model: pretrain*|transfer|fine-tun*|imagenet|frozen
- more from the same images: augment*|flip*|crop*|rotat*
- an honest check: cross*|validation|split|test set|fold*
> Start from a pretrained network, train only the last layer, then unfreeze a little. Augment with crops and flips that make sense, and use cross-validation because 500 is few. Label more where it's unsure.
? Why do convolutional layers work well for images?
- the same filter everywhere: same filter|share*|weight shar*|everywhere|slide*
- nearby pixels belong together: near pixels|local|nearby|neighbour*|neighbor*|edge*
- few weights: fewer|parameter*|less weights|small
> A small filter slides over the image, so a cat in the corner is found with the same weights as one in the middle. It uses that near pixels belong together, and needs far fewer weights.
? How would you build a classifier for customer complaints*
- the labels and classes: label*|class*|categor*|annotat*
- a model that knows both languages, also mixed: multilingual|hinglish|mixed|both|transliterat*|indic*
- a simple baseline: baseline|tf-idf|logistic|simple
- a score by class and language: per class|each class|per language|recall|f1|language*
> Agree on classes with the team that answers them, label a few thousand, mixed Hindi-English included. Baseline: character n-grams with logistic regression. Then fine-tune a multilingual model. Report recall by class and by language.
? Explain word embeddings*
- a list of numbers for each word: vector*|numbers|list|point
- learnt from the company a word keeps: context|neighbour*|near*|company|around|surround*
- closeness is similarity: same place|nearly the same|close*|cosine|distance|similar
> Each word is a list of numbers, learnt by guessing the words around it. "Tea" and "coffee" have the same neighbours, so training pushes them to nearly the same place.
? Why do modern models use subword tokens*
- words never seen before: names and|typing errors|unknown|new word*|rare|never seen|out of vocabulary|oov
- a vocabulary of sensible size: vocabulary|size|smaller|million
- parts that repeat: part*|prefix|suffix|piece*|ending*|morph*
> A list of whole words is never complete and gets huge. Pieces cover every word: "unhappiness" from known parts, names and typing errors too, with a vocabulary of about 50,000 to 200,000.
? How would you evaluate an LLM feature before launch?
- real examples with the wanted result: example*|test set|golden|real|dataset
- clear rules for good: rubric|criteria|correct*|rules|score*
- people and automatic checks: human*|people|judge|automatic*|review*
- safety, cost and time: safety|cost|latency|harm*|jailbreak|toxic*
> A few hundred real inputs with what good looks like, a rubric people agree on, automatic checks where possible and people for a sample. Add hostile inputs, cost and waiting time, then a small rollout.
? Explain intersection over union*
- overlap divided by the total area: overlap|intersection|divide*|union|area*
- between 0 and 1: 0|1|between
- where it is used: detection|box*|segment*|threshold|0.5|map
> The area two boxes share divided by the area they cover together: 1 is perfect, 0 no overlap. Detection counts a box as right above a line such as 0.5.
? What problem does batch normalisation*
- values that drift or grow between layers: scale*|drift*|shift|distribution|explod*|stable
- what it does: mean|variance|standardi*|normali*|zero
- batch against layer: batch|layer|across|small batch*|each example|transformer*
> It keeps the values between layers at a steady scale, so training is stable with larger steps. Batch norm uses the batch's mean, layer norm each example's own, which is why language models use layer norm.
? Design a system for *
- the goal and who uses it: should get better|get better and|goal|user*|who|business|metric|success|why
- how fast and how many: latency|requests|scale|how many|qps|real time|users
- what data there is: data|label*|log*|history|feature*
- what a mistake costs: mistake*|wrong|cost|risk|safe*|bad
- a simple first version: baseline|simple|rule*|first version|start
> Ask before drawing: what should get better and for whom, how many requests and how fast, which data and labels exist, and what a wrong answer costs. Then a simple baseline, the data path, training, serving, and how you'd notice it getting worse.
? Think of *
- what exactly is predicted, for which row: predict*|target|label|each|row|probab*
- the inputs known at that time: feature*|input*|known|at the time|history
- a measure offline: precision|recall|error|mae|auc|rmse|ndcg|offline
- a measure the business feels: a/b|business|revenue|user*|online|click*|retention
> Say the row and the label, for example one user and one item, clicked or not. Use only what's known at that moment. Measure offline with a metric that fits the decision, and online with a test on what the business wants.
? Design a system that predicts food delivery time.
- the parts of the time: prepar*|kitchen|cook*|ride*|travel|pick*
- the inputs: distance|traffic|restaurant|time of day|weather|rider*
- the measure, and that late is worse than early: mae|error|late|quantile|percent*
- keeping it fresh: real time|update*|live|retrain*|monitor*
> Split it into kitchen, rider to restaurant, and ride. Features: the restaurant's recent times, distance, hour, rain, riders free. Since late hurts more than early, predict a high quantile. Update as the order moves, and watch the error by city and hour.
? Design a spam filter for a messaging app.
- the signals: text|sender|link*|report*|rate|new account|behaviour|behavior
- what a wrong block costs: false positive*|wrong* block*|precision|real message*|folder
- answer in time: before it arrives|milliseconds|latency|fast|real time|millisecond*
- spammers who change: adapt*|change*|retrain*|new pattern*|feedback
> Signals from the sender (age, rate, reports) as well as the text and links. A real message lost is worse than a spam seen, so ask for high precision and move doubtful ones to a folder. Answer within milliseconds, and retrain often from reports: spammers adapt.
? Two-stage ranking*
- the first stage is cheap and wide: cheap|fast|million*|candidate*|hundred*|retriev*
- the second is careful and narrow: rank*|heavy|accurate|few|complex|order*
- time as the reason: ms|100 ms|latency|time|millisecond*|cost
> A heavy model can't score millions of items in 100 ms. Retrieval takes a few hundred good candidates cheaply, with recall in mind; ranking orders those carefully, with precision at the top in mind.
? How do you know a deployed model is getting worse?
- the inputs change: drift|input*|distribution|feature*
- the score on late labels: label*|actual*|delayed|ground truth|accuracy
- the business number: business|click*|revenue|complaint*|user*
- an alert and a way back: alert*|monitor*|dashboard|roll* back|retrain*
> Watch the inputs' and predictions' distributions daily, the real score when labels arrive, and the business number beside them. Alert on a lasting change, and keep the old version ready.
? Should we build an ML model or a rule*
- is there a pattern, with data: data|label*|pattern|examples
- a rule is easy to explain and change: rule*|explain*|simple|quick|if
- what mistakes and upkeep cost: look after|upkeep|maintain*|cost|mistake*|monitor*|wrong
> Start with a rule when the logic fits in a few lines or there's no data. A model earns its place when there are many weak signals, labels, and somebody to look after it. The rule stays as the baseline to beat.
? Define a north-star metric for a learning app*
- learning, not time spent: learn*|solve*|finish*|complete*|skill|progress
- how it is counted: weekly|per week|number of|students who|percent*
- how it could be gamed, and a guard: game*|cheat*|guard*|easy|quality|also watch
> Students who solved a new problem without a hint this week. It counts learning, not minutes. Easy problems could inflate it, so watch difficulty and whether they return next month.
? Orders fell *% this week*
- is the number right: counting|tracking|data|log*|pipeline|correct|definition
- where it fell: city|platform|region|segment*|new|returning|category|cut*
- which part of the path: funnel|visits|search|cart|payment|conversion|step*
- what happened outside or was changed: holiday|festival|competitor|release|price|campaign|weather|outage
> Check the counting and compare with the same week last year. Then cut by city, platform, new and returning, and walk the funnel from visit to payment. The cut where it's concentrated names the suspects: a release, a payment failure, a holiday, a competitor's offer.
? Which metrics would you track for a feed ranking change?
- the main one: engage*|time|session*|return*|retention|main|primary
- guards: guard*|report*|hide*|latency|complaint*|unfollow*|quality
- creators and new users: creator*|divers*|new user*|segment*|small
> One main metric such as people who return next week, guards for hides, reports and speed, and cuts for creators and new users. Clicks alone reward bait.
? Batch versus online prediction*
- batch: worked out before: night*|before|ahead|precompute*|store*|cheap*
- online: worked out at the request: request|real time|live|fresh|latency
- what decides: hours old|change*|fresh|cost|how fast|context|all users
> Batch if the answer may be hours old and the list of users is known: cheap and simple. Online when it depends on what the user is doing now. Many systems do both: candidates by night, ranking at the request.
? Design recommendations for a new user with no history.
- what's popular: popular*|trending|top
- asking or using context: ask*|onboard*|location|device|context|language|age
- learning quickly: explor*|first click*|bandit|session|quick*
- items' own content: content|similar item*|attributes
> Popular items for the place, language and hour, one light question at sign-up, then react within the session: similar items to the first clicks. Keep some room to explore.
? Collaborative filtering versus content-based*
- collaborative: people with similar taste: what people did|similar users|other people|behaviour|behavior|ratings|people who
- content: features of the item: features|attributes|description|genre|item itself
- cold start: cold|new item*|new user*|no history
- surprise against sameness: surprise|same|bubble|divers*|similar only
> Collaborative uses what people did, so it can surprise, but knows nothing about a new item. Content-based uses the item itself, so it can place new items but shows more of the same. Most systems mix them.
? What is training–serving skew*
- the same feature worked out in two ways: computed one|another in production|differ*|two code|pipeline*|not the same|mismatch
- an example: example|time zone|average|null|default|library
- one shared path and a check: feature store|same code|shared|log*|compare*|monitor*
> A feature is computed one way in training and another in production, such as a 7-day average that includes today. Use the same code for both, log what serving really used, and compare the two regularly.
? What would you version in an ML project besides code?
- the data: data|dataset|snapshot
- the model and its settings: model|weights|hyperparameter*|config*|parameters
- the environment: environment|librar*|docker|package*|seed
- the scores: metric*|result*|experiment*
> The data used, or a pointer to an unchangeable copy, the model file, its settings and seed, the library versions, and the scores, so that any result can be made again.
? When would you report the median*
- a few very large values: outlier*|skew*|large values|extreme|few very
- an example: salar*|income|delivery|price*|time*|house*
- what each hides: hide*|total|typical|middle|sum
> When a few large values pull the mean, as with salaries or delivery times. The median is the typical case; it hides the bad tail, so give the 90th percentile too. Use the mean when the total matters.
? What does a 95% confidence interval mean?
- the method catches the truth 95 times in 100: 95 of 100|95 out of|repeat*|many samples|method|if we
- not a 95% chance for this one interval: it isn't|not|this interval|probability that|fixed
- what makes it narrower: sample|larger|narrow*|more data|n
> If we repeated the study many times, about 95 of 100 such intervals would hold the true value. It isn't a 95% chance for this one. More data makes it narrower.
? What does a 95% confidence interval mean, said to a shopkeeper?
- a range, not one number: range|between|from|to
- how often such a range is right: 95|out of 100|most|usually|times
- in the shop's own words: cups|customer*|day|sales|rupee*|shop
> "From these days I'd say you sell between 80 and 100 cups. If I worked this way in a hundred shops, about 95 of my ranges would be right."
? Explain Simpson's paradox*
- a trend that turns when groups are joined: revers*|turn*|opposite|overall|combined|together
- groups of different size or kind: group*|size*|unequal|mix*|hidden|third
- an example: example|hospital|department|city|college|treatment
- what to do: split|segment*|look at each|cause
> Hospital A is better for mild cases and for serious ones, yet worse overall, because it takes most of the serious ones. The mix hides it. Look at the groups, and ask which split makes sense for the question.
? Explain a p-value to a product manager*
- if there were no effect: no effect|no difference|if nothing|null|assum*
- how often we would see this much by chance: by chance|luck|this big|as large|or more
- what it isn't: not the probability|isn't|doesn't mean|not that
> "If the change did nothing, we'd still see a difference this big about 4 times in 100, just by luck." It isn't the chance that the change works, and it doesn't say how big the effect is.
? Your A/B test shows a 2% lift with p = 0.04*
- looking every day raises false alarms: daily|checking|peek*|every day|false positive*|multiple|inflat*
- a plan before the test: sample size|fixed|before|sequential|plan*|length
- is the size worth it: worth|practical|size|cost|confidence interval|small
> Not yet. Checking daily and stopping when it looks good makes far more than 5% false alarms. Let it run to the size planned before, or use a sequential method, and ask whether 2% is worth the cost.
? An A/B test gives p = 0.04 after two days*
- two days is too short: short|week*|weekend|two days|full
- looking early raises false alarms: peek*|early|false|sample size|stop*
- the size and the cost of it: size|worth|cost|confidence|effect
> No. Two days miss the weekend and new users' curiosity, and stopping early gives false alarms. Run the planned one or two full weeks, then look at the size of the effect too.
? You have a table of orders with a customer and a date*
- the customers of March: march|month|3|between
- without those of April: not exists|not in|left join|except|null|april
- each customer once: distinct|group by|once|unique
> Take the distinct customers of March and keep those for whom NOT EXISTS an order in April. NOT IN would fail if a customer id were NULL.
? A join doubled your revenue*
- several rows on the other side: duplicate*|many|one to many|several|fan*|multiple
- the proof by counting: count|rows before|row count|sum before|compare*|distinct
- the fix, sum before joining: aggregate*|before join*|distinct|sum first|dedup*
> Each order met several rows, such as its items or payments, and its amount was counted for each. Compare the row count and the sum before and after the join; then add up the many side first and join one row to one.
? Write, in words, a query for the share of new customers*
- each customer's first order: first order|min|earliest
- a second within 30 days: second|again|30|between|within
- share is count over count: divide*|share|percent*|count|over
- customers too new to judge: aren't over|leave out those|too new|less than 30|last 30|exclude*|enough time
> Find each customer's first order date, join orders after it and up to 30 days later, and divide customers with one by all new customers. Leave out those whose 30 days aren't over yet.
? A manager gives you a sheet with 40,000 rows*
- a copy, the original untouched: copy|original|save as|backup
- unmerge and one header row: unmerge|merged|header*|fill down|table
- types, blanks and repeats: type*|date*|blank*|duplicate*|text|trim
- the question behind it: what|question|need*|ask*|why
> Ask what they want to know. Work on a copy: unmerge and fill down, one header row, make it a table, then check types, blanks, spaces and duplicates, and note each change.
? What's a star schema*
- one table of events: fact*|event*|sales|transactions|numbers
- tables that describe: dimension*|describe*|customer*|product*|date
- why, simple filters and right totals: filter*|simple*|fast*|one direction|total*|slic*
> One fact table with the events, such as sales, and tables around it that describe them: date, product, shop. Filters run one way, from the describing tables to the facts, so totals are right and the report is fast.
? How would you find the second highest salary in each department*
- a rank within the department: dense_rank|rank|partition|window|over
- ties: same|tie*|two people|dense*|both
- a department with only one salary: gives no|one salary|only one|no second|null|empty
> DENSE_RANK() over each department by salary, highest first, and keep rank 2. DENSE_RANK gives two people with the top salary rank 1, so rank 2 is the next amount. A department with one salary gives no row; say so.
? When would you use a window function*
- the rows are kept: side by side|keep* rows|every row|each row|without collaps*|not collaps*
- GROUP BY gives one row for each group: one row|collapse*|group
- an example: running|rank|previous|lag|share|moving|example
> When I need the detail and the group's number side by side: each sale with its share of the month, a running total, the change from the row before. GROUP BY leaves one row for each group.
? Your query takes four minutes*
- the plan: explain|plan|execution
- a scan where an index should be: index|scan|seq
- too much data read: filter*|columns|select *|earlier|rows|partition
- a join that grows: join*|duplicate*|explod*
> Look at the plan with EXPLAIN: which step takes the time and rows. Usual causes: a full scan without an index, a function around a filtered column, a join that multiplies rows, or reading columns nobody needs.
? Your report's total isn't the sum of its rows*
- a measure is worked out again for the total: again|context|recalculat*|total row|measure
- when that's right: average|distinct|ratio|percent*|unique
- how to check or change it: sumx|check*|hasonevalue|explain|note
> Often it's right: a distinct count or an average is worked out again over everything, and a customer who bought in two shops counts once in the total. If a sum is wanted, use SUMX over the rows, and say which one it is.
? How would you automate a report*
- where the data comes from: source|connect*|query|power query|database|sql
- a refresh on a schedule: schedule*|refresh*|every monday|cron|automatic*
- a check that it's right, and an alert: check*|alert*|fail*|compare*|empty
> Connect to the source instead of pasting, keep the cleaning as steps in Power Query or SQL, refresh on a schedule, and add checks: rows arrived, total close to last week. Tell me when it fails, not the manager.
? COUNT(*), COUNT(column) and COUNT(DISTINCT*
- COUNT(*) counts rows: all rows|every row|rows
- COUNT(column) leaves out NULL: null|empty|not null|missing
- DISTINCT counts different values: different|unique|distinct|once
> COUNT(*) counts rows. COUNT(column) counts rows where it isn't NULL. COUNT(DISTINCT column) counts the different values. Ten orders, two without a phone, by three customers: 10, 8 and 3.
? How do you make a dashboard that a busy manager*
- one question: question|decision|one thing|what for
- the main number big, at the top: top|big|first|main|kpi
- compared with something: compare*|target|last week|last month|trend|change
- less on the page: second page|remove*|few*|less|simple|no more
> Ask which decision it serves. The one number large at the top, beside its target and last week, one chart for the trend, and one that shows where. Everything else goes to a second page.
? Calculated column or measure in Power BI*
- a measure for margin: measure|dax
- a ratio must be worked out after summing: sum* first|divide|total profit|ratio|aggregat*|average of
- a column is fixed for each row: row|stored|refresh|slicer|fixed|memory
> A measure: total profit divided by total sales, worked out for whatever is filtered. A column would give a margin for each row, and averaging those is wrong. Columns are for something to slice by.
? XLOOKUP gives #N/A*
- spaces around the text: space*|trim|hidden
- a number stored as text: text|number|type|format
- the range or the match mode: range|absolute|$|lock*|exact|match mode
> Usually a trailing space or a number stored as text. Compare both with LEN and TYPE, clean with TRIM or VALUE, then check that the lookup range is the right one and locked.
? What does CALCULATE do*
- it works out a measure with changed filters: filter*|context|change*
- like SUMIFS: sumifs|like|if
- it can also remove a filter: remove*|all|replace*|override*|ignore*
> Like SUMIFS for any measure: work this out, but with these filters. CALCULATE([Sales], Region = "North") replaces the report's region filter; with ALL it takes a filter away, to get a share of the total.
? Mean or median for delivery times*
- the median for the typical order: median|typical|middle|half
- the mean is pulled by late ones: pulled|outlier*|late|skew*|few very
- the bad tail as well: 90|percentile|worst|tail|late orders
> The median says what a usual customer waits. The mean is pulled up by a few very late orders, and the median hides them, so show the 90th percentile next to it.
? Orders and complaints rise together*
- more orders make more complaints: more orders|natural*|rate|per order|share
- something else raises both: third|festival|rain|both|sale|campaign
- complaints from the growth itself: overload*|late|capacity|quality|rider*
> More orders simply bring more complaints: look at complaints per order. A festival or sale may raise both. Or the growth itself makes deliveries late. Only the rate tells them apart.
? Your sample is everyone who answered a survey*
- who didn't answer: who don't|didn't answer|non-response|not answer*|silent|missing
- they may differ: differ*|bias*|angry|happy|unlike|represent*
- what you do: compare*|weight*|remind*|random|known|all customers
> People who answer aren't like those who don't: often the very happy and the very angry. Compare them with all customers on what you know, weight or remind, and say whom the result speaks for.
? How would you choose how long an experiment must run?
- the smallest effect that matters: smallest|minimum|effect|worth
- how much it varies and the usual rate: varia*|baseline|current rate|noise|spread
- power and significance: power|80|5%|alpha|significan*
- full weeks: week*|weekend|full
> Choose the smallest change worth acting on, take today's rate and its spread, and work out people needed for 80% power. Divide by daily visitors, then round up to full weeks.
? Which three numbers would you put on the home screen*
- orders delivered or demand: orders|demand|deliver*
- whether they arrive in time: time|late|on time|percentile|minutes
- riders or restaurants, what can be acted on: rider*|supply|restaurant*|cancel*
- why these, what the manager can do: act*|decide|because|can change
> Orders per hour against the usual, the share delivered on time, and riders free against needed. Each can be acted on within the hour; revenue can't.
? Estimate how many cups of tea*
- people at the station: passenger*|people|lakh|a day|footfall
- the share that buys and how many cups: share|percent*|one in|cups each|per person
- a check from the other side: stall*|check|other way|per stall|compare
> Perhaps 1.5 lakh people pass on a Monday. One in five buys, some twice: about 35,000 cups. Check from the stalls: 60 stalls at 500 cups each is 30,000. The same size, so I'd say about 30,000.
? A discount doubled orders*
- profit, not orders: left after|full price|profit|margin|cost|money|revenue
- who would have bought anyway: anyway|without|regular*|incremental|control
- what happens after: after|later|return*|again|repeat|stock* up|long term
> Not necessarily. What is left after the discount, how many would have bought anyway, and do they come back at full price? A group that didn't get it gives the honest answer.
? A new feature raised time spent in the app*
- people may be lost or slower: confus*|slower|lost|harder|find|longer to
- what they came to do: task|goal|finish*|complete*|book*|order
- what to measure as well: complet*|return*|satisf*|retention|support
> Perhaps it takes longer to do the same thing. If someone wants to book a ticket, less time is better. Look at whether tasks finish, whether people return, and at help requests.
? Two teams report different revenue*
- the definitions: defin*|include*|tax|refund*|gross|net|cancel*
- dates and time zones: date|time zone|when|order date|delivered|cut-off
- one agreed definition: agree*|one definition|document*|single|source|same
> Put both definitions side by side: refunds, tax, order date or delivery date, time zone. Explain the gap line by line until it's zero, then agree on one definition, write it down and let both use it.
? * uses machine learning for *
- the user and the goal: user*|goal|who|problem|why|customer*
- how it is measured: metric*|measure*|success|a/b|good
- the data and its limits: data|label*|bias*|feedback|quality
- what goes wrong today: fail*|error*|wrong|complaint*|today|worst|now
> Who it serves and what a good result means for them, how the team measures that offline and live, where the labels come from, and the failures people complain about today. The last one tells me where to help first.
? Tell me about something you learned quickly because a project needed it.
- why it was needed: need*|project|deadline|had to|because
- how you learnt it: docs|read*|small|tutorial|built|practice*|asked
- what you made with it: built|shipped|made|used|finished|worked
> What the project needed, the small part you learnt first, and what worked at the end.
`;
