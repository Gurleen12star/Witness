import type { DeskCourseId } from "@witness/shared";

/**
 * The Interview tab for the data and AI tracks: company sheets, interview topics and the original
 * questions Witness wrote for them.
 *
 * Honesty rules for this file:
 * - No leaked or "previous year" questions. Every question here is our own, written to the skill.
 * - Round formats are typical shapes for that kind of employer, told as such. Hiring changes every
 *   season, so each sheet says to check the company's careers page.
 * - "Where ML shows up" names product areas anyone can see from the outside (a food app predicts
 *   delivery times), never internal systems.
 */

export type CompanyKind =
  "big_tech" | "product_india" | "fintech" | "ai_first" | "analytics" | "services";

export const COMPANY_KINDS: Record<CompanyKind, { label: string; blurb: string }> = {
  big_tech: {
    label: "Global tech",
    blurb:
      "Strong coding bar, ML fundamentals in depth, and ML system design for experienced roles.",
  },
  product_india: {
    label: "Indian product",
    blurb:
      "Applied ML on their own product: ranking, forecasting, pricing. Expect a case discussion.",
  },
  fintech: {
    label: "Fintech and banking",
    blurb:
      "Risk, fraud and credit models, so statistics, imbalanced data and explainability matter.",
  },
  ai_first: {
    label: "AI-first",
    blurb:
      "Deep learning, LLMs and research taste. Papers you've read and things you've built count.",
  },
  analytics: {
    label: "Analytics and consulting",
    blurb: "SQL, statistics, business cases and clear communication of results.",
  },
  services: {
    label: "IT services",
    blurb:
      "An online aptitude and coding test, then technical and HR rounds; AI roles add ML basics.",
  },
};

export type InterviewTopicId =
  | "python"
  | "sql"
  | "stats"
  | "probability"
  | "ml_basics"
  | "evaluation"
  | "trees"
  | "deep_learning"
  | "nlp"
  | "llm"
  | "cv"
  | "recsys"
  | "system_design"
  | "mlops"
  | "case";

export type InterviewQuestion = {
  q: string;
  /** What a good answer covers: an outline, never a script. */
  points: string[];
  level: "core" | "deeper";
};

export type InterviewTopic = {
  id: InterviewTopicId;
  title: string;
  /** Courses that teach it, for "learn this first". */
  courses: DeskCourseId[];
  questions: InterviewQuestion[];
};

export type Round = { name: string; what: string };

export type CompanySheet = {
  id: string;
  name: string;
  kind: CompanyKind;
  /** Role titles such companies hire for in data and AI. */
  roles: string[];
  /** Where ML shows up in what they make, seen from outside. */
  where: string[];
  topics: InterviewTopicId[];
};

const ROUNDS: Record<CompanyKind, Round[]> = {
  big_tech: [
    { name: "Online assessment", what: "Two or three coding problems in 60 to 90 minutes." },
    {
      name: "Coding interviews",
      what: "Data structures and algorithms, talking through trade-offs.",
    },
    { name: "ML depth", what: "Fundamentals explained from first principles, plus your projects." },
    {
      name: "ML system design",
      what: "For experienced roles: design a ranking, search or ads system.",
    },
    { name: "Behavioural", what: "Past projects, conflict, ownership, with specific examples." },
  ],
  product_india: [
    { name: "Online assessment", what: "Coding plus ML or SQL multiple choice questions." },
    { name: "ML and coding", what: "A coding problem and questions on models you've used." },
    {
      name: "Case round",
      what: "An open problem from their product: frame it, pick metrics, model it.",
    },
    { name: "Hiring manager", what: "Your projects in depth and how you'd work on their team." },
  ],
  fintech: [
    { name: "Online assessment", what: "Coding, probability and statistics questions." },
    {
      name: "Statistics and ML",
      what: "Hypothesis tests, imbalanced classes, model explanations.",
    },
    {
      name: "Case round",
      what: "Credit, risk or fraud: features, labels, metrics and costs of mistakes.",
    },
    { name: "Behavioural", what: "Judgement, compliance-minded thinking, teamwork." },
  ],
  ai_first: [
    {
      name: "Take-home or coding",
      what: "Implement a model piece (attention, a training loop) or fix one.",
    },
    { name: "Deep learning depth", what: "Architectures, training dynamics, papers you've read." },
    {
      name: "Research or build discussion",
      what: "Walk through your best project and its failures.",
    },
    { name: "Culture", what: "How you learn fast and work with little structure." },
  ],
  analytics: [
    { name: "Aptitude and SQL test", what: "Puzzles, quantitative reasoning and SQL queries." },
    { name: "Technical", what: "Statistics, regression, and Python or SQL problems." },
    { name: "Business case", what: "Size a market or explain a drop in a metric, structured." },
    { name: "HR", what: "Communication, motivation, relocation." },
  ],
  services: [
    { name: "Online test", what: "Aptitude, reasoning, verbal and one or two coding problems." },
    { name: "Technical", what: "Programming basics, your projects, ML basics for AI roles." },
    { name: "HR", what: "Communication, flexibility, joining dates." },
  ],
};

export const roundsFor = (kind: CompanyKind): Round[] => ROUNDS[kind];

const sheet = (
  id: string,
  name: string,
  kind: CompanyKind,
  roles: string[],
  where: string[],
  topics: InterviewTopicId[],
): CompanySheet => ({ id, name, kind, roles, where, topics });

const DS = "Data Scientist";
const MLE = "ML Engineer";
const AS = "Applied Scientist";
const DA = "Data Analyst";
const AIE = "AI Engineer";

export const COMPANY_SHEETS: CompanySheet[] = [
  sheet(
    "google",
    "Google",
    "big_tech",
    [MLE, "Research Scientist", DS],
    ["Search ranking", "Ads click prediction", "Translation and speech", "Photo understanding"],
    ["python", "ml_basics", "evaluation", "deep_learning", "system_design", "probability"],
  ),
  sheet(
    "microsoft",
    "Microsoft",
    "big_tech",
    [AS, MLE, DS],
    ["Office writing assistants", "Bing search", "Azure AI services", "Security threat detection"],
    ["python", "ml_basics", "deep_learning", "llm", "system_design"],
  ),
  sheet(
    "amazon",
    "Amazon",
    "big_tech",
    [AS, MLE, DS, "Business Intelligence Engineer"],
    [
      "Product recommendations",
      "Demand forecasting",
      "Alexa language understanding",
      "Delivery routing",
    ],
    ["python", "ml_basics", "evaluation", "recsys", "system_design", "stats"],
  ),
  sheet(
    "meta",
    "Meta",
    "big_tech",
    [MLE, "Research Scientist", DS],
    ["Feed ranking", "Ads delivery", "Content integrity", "Open language models"],
    ["python", "ml_basics", "recsys", "system_design", "llm"],
  ),
  sheet(
    "apple",
    "Apple",
    "big_tech",
    [MLE, "Research Scientist"],
    ["On-device vision", "Keyboard prediction", "Siri", "Health sensing"],
    ["python", "deep_learning", "cv", "ml_basics", "mlops"],
  ),
  sheet(
    "netflix",
    "Netflix",
    "big_tech",
    [MLE, DS, "Research Scientist"],
    ["Title recommendations", "Artwork personalisation", "A/B testing at scale"],
    ["recsys", "stats", "evaluation", "system_design"],
  ),
  sheet(
    "nvidia",
    "NVIDIA",
    "big_tech",
    ["Deep Learning Engineer", "Research Scientist", AIE],
    ["GPU training and inference", "Autonomous driving perception", "Generative models"],
    ["python", "deep_learning", "cv", "llm", "mlops"],
  ),
  sheet(
    "adobe",
    "Adobe",
    "big_tech",
    ["Machine Learning Engineer", DS, "Research Scientist"],
    ["Generative image tools", "Document understanding", "Marketing analytics"],
    ["python", "deep_learning", "cv", "ml_basics", "evaluation"],
  ),
  sheet(
    "salesforce",
    "Salesforce",
    "big_tech",
    [DS, MLE, AIE],
    ["CRM predictions", "Agents for sales and service", "Text summarisation"],
    ["python", "ml_basics", "llm", "nlp", "sql"],
  ),
  sheet(
    "uber",
    "Uber",
    "big_tech",
    [MLE, AS, DS],
    ["ETA prediction", "Surge pricing", "Fraud detection", "Maps"],
    ["python", "ml_basics", "system_design", "stats", "evaluation"],
  ),
  sheet(
    "linkedin",
    "LinkedIn",
    "big_tech",
    [MLE, DS, AIE],
    ["Feed and job recommendations", "Search", "Skills extraction"],
    ["recsys", "nlp", "system_design", "stats"],
  ),
  sheet(
    "atlassian",
    "Atlassian",
    "big_tech",
    [MLE, DS, AIE],
    ["Search across work", "Writing assistants", "Issue triage"],
    ["python", "ml_basics", "llm", "nlp", "case"],
  ),
  sheet(
    "intuit",
    "Intuit",
    "big_tech",
    [DS, MLE, AIE],
    ["Tax and bookkeeping assistants", "Transaction categorisation", "Risk"],
    ["python", "ml_basics", "nlp", "llm", "evaluation"],
  ),
  sheet(
    "oracle",
    "Oracle",
    "big_tech",
    [DS, MLE, "Member of Technical Staff"],
    ["Database AI features", "Cloud AI services", "Healthcare data"],
    ["python", "sql", "ml_basics", "mlops"],
  ),
  sheet(
    "ibm",
    "IBM",
    "big_tech",
    [DS, AIE, "Research Scientist"],
    ["watsonx models and governance", "Document AI", "Consulting projects"],
    ["python", "ml_basics", "nlp", "llm", "mlops"],
  ),
  sheet(
    "qualcomm",
    "Qualcomm",
    "big_tech",
    ["ML Engineer", "Deep Learning Engineer"],
    ["On-device model compression", "Camera and audio AI"],
    ["python", "deep_learning", "cv", "mlops"],
  ),
  sheet(
    "intel",
    "Intel",
    "big_tech",
    ["AI Software Engineer", "Deep Learning Engineer"],
    ["Inference toolkits", "Model optimisation for CPUs"],
    ["python", "deep_learning", "mlops", "cv"],
  ),
  sheet(
    "samsung",
    "Samsung R&D",
    "big_tech",
    ["ML Engineer", "Research Engineer"],
    ["Camera AI", "Voice assistant", "On-device language models"],
    ["python", "deep_learning", "cv", "nlp"],
  ),
  sheet(
    "walmart",
    "Walmart Global Tech",
    "big_tech",
    [DS, MLE],
    ["Demand forecasting", "Search and recommendations", "Pricing"],
    ["python", "sql", "stats", "recsys", "evaluation"],
  ),
  sheet(
    "flipkart",
    "Flipkart",
    "product_india",
    [DS, MLE, AS],
    ["Search ranking", "Recommendations", "Price and demand forecasting", "Fraud and returns"],
    ["python", "ml_basics", "recsys", "case", "evaluation"],
  ),
  sheet(
    "swiggy",
    "Swiggy",
    "product_india",
    [DS, MLE],
    ["Delivery time prediction", "Restaurant ranking", "Demand forecasting"],
    ["python", "ml_basics", "stats", "case", "evaluation"],
  ),
  sheet(
    "zomato",
    "Zomato",
    "product_india",
    [DS, MLE, DA],
    ["Delivery estimates", "Dish recommendations", "Ratings and reviews"],
    ["python", "sql", "ml_basics", "case"],
  ),
  sheet(
    "myntra",
    "Myntra",
    "product_india",
    [DS, MLE],
    ["Fashion recommendations", "Visual search", "Size suggestions"],
    ["recsys", "cv", "ml_basics", "case"],
  ),
  sheet(
    "meesho",
    "Meesho",
    "product_india",
    [DS, MLE, DA],
    ["Catalogue quality", "Recommendations", "Seller fraud"],
    ["python", "sql", "ml_basics", "recsys", "case"],
  ),
  sheet(
    "zepto",
    "Zepto",
    "product_india",
    [DS, DA, MLE],
    ["Store demand forecasting", "Delivery estimates", "Assortment"],
    ["python", "sql", "stats", "case"],
  ),
  sheet(
    "dream11",
    "Dream11",
    "product_india",
    [DS, MLE],
    ["Contest recommendations", "Fraud detection", "Traffic forecasting"],
    ["python", "stats", "ml_basics", "evaluation"],
  ),
  sheet(
    "sharechat",
    "ShareChat",
    "product_india",
    [MLE, DS],
    ["Feed ranking in Indian languages", "Content moderation"],
    ["recsys", "nlp", "system_design", "ml_basics"],
  ),
  sheet(
    "makemytrip",
    "MakeMyTrip",
    "product_india",
    [DS, MLE],
    ["Hotel ranking", "Price forecasting", "Travel assistants"],
    ["python", "ml_basics", "recsys", "llm"],
  ),
  sheet(
    "freshworks",
    "Freshworks",
    "product_india",
    [DS, MLE, AIE],
    ["Support ticket routing", "Customer service bots"],
    ["python", "nlp", "llm", "ml_basics"],
  ),
  sheet(
    "zoho",
    "Zoho",
    "product_india",
    ["Member Technical Staff", DS],
    ["In-house language models", "Business analytics"],
    ["python", "ml_basics", "nlp", "sql"],
  ),
  sheet(
    "inmobi",
    "InMobi",
    "product_india",
    [DS, MLE],
    ["Ad click prediction", "Bidding", "Audience modelling"],
    ["ml_basics", "evaluation", "stats", "system_design"],
  ),
  sheet(
    "krutrim",
    "Krutrim (Ola)",
    "ai_first",
    [AIE, "Research Scientist", MLE],
    ["Indian-language models", "Mapping", "Ride demand"],
    ["deep_learning", "llm", "nlp", "mlops"],
  ),
  sheet(
    "phonepe",
    "PhonePe",
    "fintech",
    [DS, MLE],
    ["Fraud detection", "Credit risk", "Merchant insights"],
    ["python", "stats", "evaluation", "trees", "case"],
  ),
  sheet(
    "paytm",
    "Paytm",
    "fintech",
    [DS, MLE, DA],
    ["Fraud and risk", "Lending models", "Recommendations"],
    ["python", "sql", "stats", "trees", "evaluation"],
  ),
  sheet(
    "razorpay",
    "Razorpay",
    "fintech",
    [DS, MLE],
    ["Payment fraud", "Success-rate optimisation", "Risk scoring"],
    ["python", "sql", "stats", "evaluation", "trees"],
  ),
  sheet(
    "cred",
    "CRED",
    "fintech",
    [DS, MLE],
    ["Credit insights", "Rewards personalisation", "Risk"],
    ["python", "stats", "ml_basics", "case"],
  ),
  sheet(
    "goldman",
    "Goldman Sachs",
    "fintech",
    ["Quant Analyst", DS, "Associate, Data Engineering"],
    ["Risk models", "Document processing", "Trading analytics"],
    ["probability", "stats", "python", "ml_basics"],
  ),
  sheet(
    "jpmorgan",
    "JPMorgan Chase",
    "fintech",
    [DS, "Applied AI/ML Associate", "Quant Researcher"],
    ["Fraud", "Document AI", "Market forecasting"],
    ["probability", "stats", "python", "nlp", "trees"],
  ),
  sheet(
    "amex",
    "American Express",
    "fintech",
    [DS, "Analyst, Risk"],
    ["Credit risk", "Fraud", "Customer churn"],
    ["sql", "stats", "trees", "evaluation", "case"],
  ),
  sheet(
    "mastercard",
    "Mastercard",
    "fintech",
    [DS, MLE],
    ["Fraud scoring", "Spending insights"],
    ["python", "stats", "trees", "evaluation"],
  ),
  sheet(
    "visa",
    "Visa",
    "fintech",
    [DS, MLE],
    ["Transaction risk", "Spending insights"],
    ["python", "sql", "stats", "trees"],
  ),
  sheet(
    "paypal",
    "PayPal",
    "fintech",
    [DS, MLE],
    ["Fraud and risk", "Merchant analytics"],
    ["python", "sql", "stats", "trees", "evaluation"],
  ),
  sheet(
    "sarvam",
    "Sarvam AI",
    "ai_first",
    ["Research Engineer", AIE, MLE],
    ["Indian-language speech and text models", "Agents"],
    ["deep_learning", "llm", "nlp", "mlops"],
  ),
  sheet(
    "fractal",
    "Fractal Analytics",
    "analytics",
    [DS, "Consultant, AI", AIE],
    ["Client forecasting and pricing", "Generative AI apps"],
    ["python", "sql", "stats", "ml_basics", "case"],
  ),
  sheet(
    "musigma",
    "Mu Sigma",
    "analytics",
    ["Decision Scientist", DA],
    ["Client analytics", "Dashboards and models"],
    ["sql", "stats", "case", "probability"],
  ),
  sheet(
    "tiger",
    "Tiger Analytics",
    "analytics",
    [DS, "ML Engineer", DA],
    ["Client forecasting", "Marketing mix", "MLOps"],
    ["python", "sql", "stats", "ml_basics", "mlops"],
  ),
  sheet(
    "latentview",
    "LatentView Analytics",
    "analytics",
    [DA, DS],
    ["Marketing analytics", "Customer segmentation"],
    ["sql", "stats", "case", "ml_basics"],
  ),
  sheet(
    "deloitte",
    "Deloitte",
    "analytics",
    ["Analyst, AI & Data", DS],
    ["Client AI projects", "Risk analytics"],
    ["sql", "python", "stats", "case", "llm"],
  ),
  sheet(
    "accenture",
    "Accenture",
    "services",
    ["Associate, AI", "Data Scientist", "Analyst"],
    ["Client AI projects", "Generative AI services"],
    ["python", "sql", "ml_basics", "llm"],
  ),
  sheet(
    "tcs",
    "TCS",
    "services",
    ["Data Scientist", "AI Engineer", "Systems Engineer"],
    ["Client analytics", "AI platforms"],
    ["python", "sql", "ml_basics"],
  ),
  sheet(
    "infosys",
    "Infosys",
    "services",
    ["Specialist Programmer, AI", "Data Scientist"],
    ["Client AI projects", "Applied AI platform"],
    ["python", "sql", "ml_basics", "llm"],
  ),
  sheet(
    "wipro",
    "Wipro",
    "services",
    ["Data Scientist", "Project Engineer, AI"],
    ["Client analytics and AI"],
    ["python", "sql", "ml_basics"],
  ),
  sheet(
    "cognizant",
    "Cognizant",
    "services",
    ["Programmer Analyst, AI", "Data Scientist"],
    ["Client AI and analytics"],
    ["python", "sql", "ml_basics"],
  ),
  sheet(
    "hcltech",
    "HCLTech",
    "services",
    ["Data Scientist", "AI Engineer"],
    ["Client AI projects"],
    ["python", "sql", "ml_basics"],
  ),
  sheet(
    "capgemini",
    "Capgemini",
    "services",
    ["Analyst, Data & AI", "Data Scientist"],
    ["Client analytics", "Generative AI"],
    ["python", "sql", "ml_basics"],
  ),
];

const q = (text: string, points: string[], level: InterviewQuestion["level"] = "core") => ({
  q: text,
  points,
  level,
});

export const INTERVIEW_TOPICS: InterviewTopic[] = [
  {
    id: "python",
    title: "Python for data work",
    courses: ["python_ml"],
    questions: [
      q("Why is a NumPy operation on a million numbers faster than a Python loop?", [
        "Contiguous typed memory",
        "Loops run in compiled code",
        "No per-element object overhead",
        "Broadcasting avoids copies",
      ]),
      q("A function's default argument is a list, and it keeps growing between calls. Why?", [
        "Defaults are evaluated once at definition",
        "The same list object is reused",
        "Use None and create inside",
      ]),
      q(
        "How would you find the five most common words in a large text file without loading it all?",
        [
          "Stream line by line",
          "Counter or a dict",
          "most_common or a heap of size five",
          "Normalise case and punctuation",
        ],
      ),
      q(
        "Explain the difference between a pandas view and a copy, and why SettingWithCopyWarning appears.",
        [
          "Chained indexing may return a copy",
          "Assignment might not reach the original",
          "Use .loc in one step",
          "Copy-on-write in recent pandas",
        ],
        "deeper",
      ),
      q(
        "groupby then apply is slow on your data. What do you try?",
        [
          "Built-in aggregations like agg or transform",
          "Vectorise the logic",
          "Avoid row-wise Python",
          "Profile first",
        ],
        "deeper",
      ),
    ],
  },
  {
    id: "sql",
    title: "SQL",
    courses: ["sql_ds"],
    questions: [
      q("Find each customer's second most recent order.", [
        "ROW_NUMBER over a partition by customer",
        "Order by date descending",
        "Filter rank equals two",
        "Ties: RANK versus ROW_NUMBER",
      ]),
      q("What's the difference between WHERE and HAVING?", [
        "WHERE filters rows before grouping",
        "HAVING filters groups after aggregation",
        "Aggregates only in HAVING",
      ]),
      q("Daily active users dropped 20% yesterday. Which queries do you run first?", [
        "Check data freshness and logging",
        "Split by platform, region, version",
        "Compare with the same weekday",
        "Look for a release or outage",
      ]),
      q(
        "Compute a 7-day rolling average of revenue per day, including days with no sales.",
        [
          "Generate a calendar of dates",
          "Left join sales onto it",
          "Fill missing with zero",
          "AVG over ROWS BETWEEN 6 PRECEDING AND CURRENT ROW",
        ],
        "deeper",
      ),
      q("LEFT JOIN returns more rows than the left table has. Why?", [
        "Duplicate keys on the right side",
        "Join fan-out",
        "Deduplicate or aggregate before joining",
      ]),
    ],
  },
  {
    id: "stats",
    title: "Statistics and experiments",
    courses: ["stats_ml"],
    questions: [
      q("Explain a p-value to a product manager without using the word 'probability' wrongly.", [
        "Assumes no real effect",
        "How surprising the data would be then",
        "Not the chance the hypothesis is true",
        "Small p is evidence, not proof",
      ]),
      q(
        "Your A/B test shows a 2% lift with p = 0.04 after you checked results every day. Do you ship?",
        [
          "Peeking inflates false positives",
          "Fix sample size up front, or use sequential methods",
          "Check practical significance",
          "Look at guardrail metrics",
        ],
        "deeper",
      ),
      q("When would you report the median instead of the mean?", [
        "Skewed data such as income or latency",
        "Outliers",
        "Mean is still needed for totals",
      ]),
      q("What does a 95% confidence interval mean?", [
        "The procedure captures the true value 95% of the time",
        "Not a 95% chance for this one interval",
        "Width shrinks with sample size",
      ]),
      q(
        "Explain Simpson's paradox with an example of your own.",
        [
          "A trend reverses when groups combine",
          "A confounder with unequal group sizes",
          "Stratify or adjust",
        ],
        "deeper",
      ),
    ],
  },
  {
    id: "probability",
    title: "Probability puzzles",
    courses: ["maths_ml", "stats_ml"],
    questions: [
      q(
        "A test is 99% accurate for a disease 1 in 1,000 people have. You test positive. How worried should you be?",
        [
          "Bayes' rule",
          "False positives dominate when the base rate is low",
          "About 9%",
          "Draw 100,000 people",
        ],
      ),
      q("You roll two dice. What's the chance the sum is at least 10?", [
        "Count outcomes: 6 of 36",
        "One in six",
      ]),
      q(
        "What's the expected number of coin flips to see two heads in a row?",
        ["Set up states", "Solve the recurrence", "Six"],
        "deeper",
      ),
      q("Why does the sum of many independent variables look normal?", [
        "Central limit theorem",
        "Finite variance needed",
        "Rate depends on skew",
      ]),
    ],
  },
  {
    id: "ml_basics",
    title: "Machine learning fundamentals",
    courses: ["ml"],
    questions: [
      q("Explain the bias–variance trade-off using a model you've trained.", [
        "Bias: too simple, misses the pattern",
        "Variance: too sensitive to the training sample",
        "Training versus validation error",
        "Fixes for each",
      ]),
      q("Why do we need a separate validation set if we already have a test set?", [
        "Tuning on test leaks information",
        "Test is touched once",
        "Cross-validation when data is small",
      ]),
      q(
        "Derive the gradient of mean squared error for linear regression.",
        ["Loss as a function of w", "Chain rule", "2/n · Xᵀ(Xw − y)"],
        "deeper",
      ),
      q("L1 versus L2 regularisation: what does each do to the weights?", [
        "L2 shrinks smoothly",
        "L1 pushes some to exactly zero",
        "Geometry of the constraint",
        "Feature selection",
      ]),
      q("Your model scores 99% on training data and 70% on validation. What do you do?", [
        "Overfitting",
        "More data or augmentation",
        "Regularise, simplify",
        "Check for leakage too",
      ]),
      q(
        "Name three kinds of data leakage you've seen or can imagine.",
        [
          "Target in the features",
          "Future information in time series",
          "Scaling fitted on all data before the split",
        ],
        "deeper",
      ),
    ],
  },
  {
    id: "evaluation",
    title: "Metrics and evaluation",
    courses: ["ml"],
    questions: [
      q("When is accuracy a bad metric?", [
        "Imbalanced classes",
        "Unequal costs of errors",
        "Precision, recall, PR-AUC instead",
      ]),
      q("Explain precision and recall to a doctor deciding on a screening test.", [
        "Recall: how many sick people we catch",
        "Precision: how many alarms are real",
        "The threshold trades one for the other",
      ]),
      q(
        "What does ROC-AUC measure, and when would you prefer PR-AUC?",
        [
          "Ranking quality across thresholds",
          "Chance a positive outranks a negative",
          "PR-AUC for rare positives",
        ],
        "deeper",
      ),
      q(
        "Your offline metric improved but the A/B test shows no change. Why might that be?",
        [
          "Offline metric not aligned with the goal",
          "Distribution shift",
          "Feedback loops",
          "Too little power",
        ],
        "deeper",
      ),
    ],
  },
  {
    id: "trees",
    title: "Trees and ensembles",
    courses: ["ml"],
    questions: [
      q("How does a decision tree choose a split?", [
        "Impurity: Gini or entropy",
        "Best reduction over features and thresholds",
        "Greedy",
      ]),
      q("Random forest versus gradient boosting: how do they differ?", [
        "Bagging versus boosting",
        "Parallel versus sequential",
        "Variance versus bias reduction",
        "Tuning sensitivity",
      ]),
      q("Why are tree models popular for tabular data in industry?", [
        "Little preprocessing",
        "Handle mixed types and interactions",
        "Strong accuracy",
        "Feature importance",
      ]),
      q(
        "How would you explain one prediction of a boosted model to a regulator?",
        ["SHAP values", "Local explanations", "Monotonic constraints", "Reason codes"],
        "deeper",
      ),
    ],
  },
  {
    id: "deep_learning",
    title: "Deep learning",
    courses: ["dl"],
    questions: [
      q("Why do neural networks need non-linear activations?", [
        "Stacked linear layers collapse to one",
        "Non-linearity gives expressive power",
      ]),
      q(
        "Walk through backpropagation for a two-layer network.",
        [
          "Forward pass stores activations",
          "Chain rule from the loss backwards",
          "Gradients for each weight",
          "Shapes line up",
        ],
        "deeper",
      ),
      q("Your training loss is stuck. List what you check, in order.", [
        "Overfit one batch first",
        "Learning rate",
        "Data and labels",
        "Initialisation and normalisation",
        "Gradient norms",
      ]),
      q("What problem does batch normalisation or layer normalisation solve?", [
        "Stable activation scales",
        "Higher learning rates",
        "Layer norm for sequences and small batches",
      ]),
      q("Dropout: what does it do at training time and at test time?", [
        "Randomly zeroes units while training",
        "Scales to keep expectations",
        "Off at inference",
        "Acts like an ensemble",
      ]),
    ],
  },
  {
    id: "nlp",
    title: "Natural language processing",
    courses: ["nlp"],
    questions: [
      q("Why do modern models use subword tokens instead of whole words?", [
        "Open vocabulary",
        "Rare and new words",
        "Smaller vocabulary than characters give long sequences",
      ]),
      q("Explain word embeddings and why similar words end up close.", [
        "Distributional hypothesis",
        "Trained to predict context",
        "Cosine similarity",
      ]),
      q(
        "How would you build a classifier for customer complaints in Hindi and English?",
        [
          "Data and labels",
          "Multilingual pretrained model",
          "Code-mixed text",
          "Evaluation per language",
        ],
        "deeper",
      ),
    ],
  },
  {
    id: "llm",
    title: "LLMs, RAG and agents",
    courses: ["genai", "agents"],
    questions: [
      q("What is retrieval-augmented generation, and when is it better than fine-tuning?", [
        "Retrieve relevant text at query time",
        "Fresh or private knowledge",
        "Citations",
        "Fine-tuning for style or format",
      ]),
      q(
        "Your RAG app gives confident wrong answers. How do you debug it?",
        [
          "Check retrieval first: are the right chunks found?",
          "Chunking and embeddings",
          "Prompt grounding",
          "Evaluation set",
        ],
        "deeper",
      ),
      q("How would you evaluate an LLM feature before launch?", [
        "A labelled test set of real cases",
        "Automatic checks plus human review",
        "Track cost and latency",
        "Red-team for safety",
      ]),
      q(
        "What is an agent, and what makes one unreliable?",
        [
          "A model choosing tools in a loop",
          "Errors compound over steps",
          "Bad tool descriptions",
          "Limits, checks and human approval",
        ],
        "deeper",
      ),
      q("Explain self-attention in plain words.", [
        "Each token scores every other token",
        "Softmax gives weights",
        "Weighted sum of values",
        "Scaling by √d",
      ]),
    ],
  },
  {
    id: "cv",
    title: "Computer vision",
    courses: ["cv"],
    questions: [
      q("Why do convolutional layers work well for images?", [
        "Local patterns",
        "Weight sharing",
        "Translation equivariance",
        "Fewer parameters",
      ]),
      q("You have 500 labelled images. How do you train a good classifier?", [
        "Transfer learning",
        "Augmentation",
        "Freeze then fine-tune",
        "Careful validation",
      ]),
      q(
        "Explain intersection over union and where it's used.",
        ["Overlap divided by union", "Detection and segmentation metrics", "Thresholds like 0.5"],
        "deeper",
      ),
    ],
  },
  {
    id: "recsys",
    title: "Recommender systems",
    courses: ["recsys"],
    questions: [
      q("Design recommendations for a new user with no history.", [
        "Cold start",
        "Popular and trending items",
        "Ask preferences",
        "Content features",
      ]),
      q("Collaborative filtering versus content-based: trade-offs?", [
        "Behaviour versus item features",
        "Cold start",
        "Serendipity",
        "Hybrid systems",
      ]),
      q(
        "Which metrics would you track for a feed ranking change?",
        [
          "Offline: NDCG, recall at k",
          "Online: engagement and retention",
          "Guardrails: diversity, complaints",
        ],
        "deeper",
      ),
    ],
  },
  {
    id: "system_design",
    title: "ML system design",
    courses: ["mlops", "ml"],
    questions: [
      q(
        "Design a system that predicts food delivery time.",
        [
          "Clarify the use and metric",
          "Features: distance, restaurant load, traffic, time",
          "Training data and labels",
          "Serving latency and monitoring",
        ],
        "deeper",
      ),
      q(
        "Design a spam filter for a messaging app.",
        [
          "Labels and feedback",
          "Features and model",
          "Precision versus recall cost",
          "Adversaries and drift",
        ],
        "deeper",
      ),
      q("Two-stage ranking: why retrieve then rank?", [
        "Cheap candidate retrieval over millions",
        "Expensive model on hundreds",
        "Latency budgets",
      ]),
      q("How do you know a deployed model is getting worse?", [
        "Monitor input drift",
        "Prediction distributions",
        "Delayed labels and backfills",
        "Alerts and retraining",
      ]),
    ],
  },
  {
    id: "mlops",
    title: "MLOps",
    courses: ["mlops"],
    questions: [
      q("What would you version in an ML project besides code?", [
        "Data",
        "Model artefacts",
        "Config and seeds",
        "Environment",
      ]),
      q("Batch versus online prediction: how do you choose?", [
        "Freshness needed",
        "Latency and cost",
        "Feature availability at request time",
      ]),
      q(
        "What is training–serving skew and how do you prevent it?",
        ["Features computed differently", "Shared feature code or a store", "Log and compare"],
        "deeper",
      ),
    ],
  },
  {
    id: "case",
    title: "Product and business cases",
    courses: ["data_analysis", "ml"],
    questions: [
      q("Orders fell 10% this week. Walk me through how you'd investigate.", [
        "Confirm the data",
        "Segment: city, platform, new versus repeat",
        "Funnel step where it drops",
        "External causes",
      ]),
      q("Should we build an ML model or a rule for this? How do you decide?", [
        "Baseline rule first",
        "Data available",
        "Cost of errors",
        "Maintenance",
      ]),
      q(
        "Define a north-star metric for a learning app like Witness.",
        ["Reflects real learning value", "Measurable and movable", "Guardrails against gaming"],
        "deeper",
      ),
    ],
  },
];

export const topicById = (id: InterviewTopicId) => INTERVIEW_TOPICS.find((t) => t.id === id);
export const companyById = (id: string) => COMPANY_SHEETS.find((c) => c.id === id);
