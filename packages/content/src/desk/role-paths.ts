import type { DeskCourseId, SimRoleId } from "@witness/shared";
import type { InterviewTopicId } from "./interview.js";

/**
 * One path for each role: what the days look like, what to learn in which order, the rounds to
 * expect, projects that prove it, and the final loop. The shape of a role is described from public
 * job descriptions in general; no path claims to know any one company.
 */
export type RoleStep = {
  title: string;
  why: string;
  courses: DeskCourseId[];
  labs: string[];
  topics: InterviewTopicId[];
};
export type RolePath = {
  role: SimRoleId;
  /** What fills the days. */
  day: string[];
  /** A wrong idea many people have of it. */
  myth: string;
  stack: string[];
  steps: RoleStep[];
  rounds: { name: string; what: string }[];
  projects: { title: string; proves: string }[];
  /** The last three questions to answer aloud before applying. */
  final: string[];
};

const step = (
  title: string,
  why: string,
  courses: DeskCourseId[],
  labs: string[] = [],
  topics: InterviewTopicId[] = [],
): RoleStep => ({ title, why, courses, labs: labs.map((id) => `lab-${id}`), topics });
const rounds = (...list: [name: string, what: string][]) =>
  list.map(([name, what]) => ({ name, what }));
const projects = (...list: [title: string, proves: string][]) =>
  list.map(([title, proves]) => ({ title, proves }));

export const ROLE_PATHS: Record<SimRoleId, RolePath> = {
  ai_engineer: {
    role: "ai_engineer",
    day: [
      "Turn “can it answer questions about our documents?” into something that works on Monday",
      "Change retrieval, prompts and code, then check on a fixed set of questions if it got better",
      "Read real conversations that went wrong, and find out why",
      "Watch cost, speed and safety, because every answer has a price",
    ],
    myth: "It isn't training large models. Most of the work is ordinary, careful software around a model.",
    stack: [
      "Python",
      "FastAPI",
      "Vector databases",
      "LangChain or plain code",
      "OpenAI and open models",
      "Docker",
      "Git",
    ],
    steps: [
      step(
        "Python and tools you don't have to think about",
        "Every round has code in it.",
        ["python_zero", "python_ml", "dev_tools"],
        ["loop-trace"],
        ["python"],
      ),
      step(
        "How language models read and write",
        "You can't repair what you can't picture.",
        ["genai", "nlp"],
        ["tokenizer", "embeddings", "attention", "sampling"],
        ["llm", "nlp"],
      ),
      step(
        "Search over your own documents",
        "RAG is the most common first task in this job.",
        ["genai"],
        ["chunking", "vector-search", "rerank"],
        ["llm"],
      ),
      step(
        "Agents and tools",
        "When the answer isn't enough and something has to happen.",
        ["agents"],
        ["agent-loop", "mcp", "agent-memory"],
        ["system_design"],
      ),
      step(
        "Proof and running it",
        "The difference between a demo and a product.",
        ["llm_eval", "ai_safety", "mlops"],
        ["canary", "ab-test"],
        ["evaluation", "mlops"],
      ),
    ],
    rounds: rounds(
      ["Online test", "Python problems, often on lists, dictionaries and text."],
      [
        "Machine coding with an AI assistant",
        "Build a small feature in a given codebase. They watch how you direct and check the assistant.",
      ],
      ["LLM depth", "Tokens, embeddings, RAG failures, and how you'd measure an answer."],
      ["System design", "Documents to cited answers for a whole company, with cost and safety."],
    ),
    projects: projects(
      [
        "Ask your college's rule book",
        "RAG with sources, a test set of 50 questions, and honest “I don't know” answers.",
      ],
      [
        "A form that fills itself",
        "Photo or text to checked fields, with a person for unsure ones.",
      ],
    ),
    final: [
      "Your RAG gives a wrong answer with a source. What are the three possible reasons, and how do you tell them apart?",
      "When would you not use a language model at all?",
      "How do you know that today's version is better than yesterday's?",
    ],
  },
  agent_developer: {
    role: "agent_developer",
    day: [
      "Design tools: small, clear functions that a model can call without breaking anything",
      "Write the loop: decide, act, look, stop",
      "Read traces of runs that went in circles, and add the missing limit",
      "Decide with the client which steps need a person's yes",
    ],
    myth: "More agents isn't better. The best systems have one agent, few tools and hard limits.",
    stack: ["Python", "LangGraph", "MCP", "OpenAI Agents SDK", "CrewAI", "Pydantic", "FastAPI"],
    steps: [
      step(
        "Solid Python, with errors and tests",
        "A tool that crashes takes the agent with it.",
        ["python_zero", "python_ml", "dev_tools"],
        ["loop-trace"],
        ["python"],
      ),
      step(
        "Models, prompts and structured output",
        "The agent's brain, and its limits.",
        ["genai"],
        ["tokenizer", "sampling", "embeddings"],
        ["llm"],
      ),
      step(
        "The loop, written by hand",
        "Write it once in plain Python before you use a framework.",
        ["agents"],
        ["agent-loop", "agent-memory"],
        ["system_design"],
      ),
      step(
        "Frameworks and MCP",
        "What job descriptions name, and when they help.",
        ["agents"],
        ["mcp", "multi-agent"],
        ["llm"],
      ),
      step(
        "Safety and evaluation",
        "An agent acts. So prove it before it does.",
        ["llm_eval", "ai_safety"],
        ["canary"],
        ["evaluation"],
      ),
    ],
    rounds: rounds(
      [
        "Agent coding round",
        "A file of empty functions: similarity, search, a tool call, memory, a report. 45 to 60 minutes.",
      ],
      ["Machine coding with an AI assistant", "Finish an agent in a small codebase, with tests."],
      ["Design", "Tools, limits, approval, memory and what happens when a tool fails."],
      ["Project talk", "Show a trace of your own agent, including a run that went wrong."],
    ),
    projects: projects(
      [
        "A refund agent with limits",
        "Tools, a spending limit, a person's yes above it, and a log of every step.",
      ],
      [
        "An MCP server for something you use",
        "That you understand the protocol, not only a library.",
      ],
    ),
    final: [
      "Your agent calls the same tool eleven times. Name three guards, in code.",
      "Which actions should never happen without a person?",
      "When is a fixed workflow better than an agent?",
    ],
  },
  ml_engineer: {
    role: "ml_engineer",
    day: [
      "Turn a business question into a label, a metric and a dataset",
      "Build a baseline in a day, then beat it honestly",
      "Find leakage before it finds you",
      "Put the model where it's needed, and repair it when the world changes",
    ],
    myth: "Choosing the algorithm is the smallest part. Data, validation and serving are the job.",
    stack: [
      "Python",
      "NumPy",
      "pandas",
      "scikit-learn",
      "XGBoost",
      "PyTorch",
      "SQL",
      "MLflow",
      "Docker",
    ],
    steps: [
      step(
        "Python, NumPy and pandas",
        "Data work before models.",
        ["python_zero", "python_ml", "data_analysis"],
        ["vectors", "dot-product"],
        ["python"],
      ),
      step(
        "The maths you'll be asked about",
        "Slopes, distributions and what a p-value isn't.",
        ["maths_ml", "stats_ml"],
        ["derivative", "gradient-descent", "distribution", "bayes"],
        ["probability", "stats"],
      ),
      step(
        "Classic machine learning, in depth",
        "Most models in production are still trees and lines.",
        ["ml"],
        ["linear-fit", "logistic", "tree-split", "random-forest", "boosting", "regularization"],
        ["ml_basics", "trees"],
      ),
      step(
        "Validation you can trust",
        "Where interviews are won.",
        ["ml"],
        ["bias-variance", "threshold", "data-leakage"],
        ["evaluation"],
      ),
      step(
        "Shipping and watching",
        "A model nobody can run helps nobody.",
        ["mlops", "ml_design"],
        ["feature-store", "drift", "canary", "batching"],
        ["mlops", "system_design"],
      ),
    ],
    rounds: rounds(
      ["Online test", "Coding, plus questions on ML and statistics."],
      [
        "ML from scratch",
        "k-means, logistic regression or a tree split in NumPy, without a library.",
      ],
      ["ML depth", "Why this metric, why this split, what if the classes are 1 to 1,000?"],
      ["ML system design", "Ranking, fraud or forecasting, from data to monitoring."],
      ["Project talk", "One project, all the way down. They'll ask what failed."],
    ),
    projects: projects(
      [
        "Predict something in your own town",
        "Real, messy data that you collected, and a baseline you beat honestly.",
      ],
      ["A model with an API and a drift alarm", "That you can run what you train."],
    ),
    final: [
      "Your model has 0.99 AUC. Why does that worry you?",
      "Explain regularisation with no formula, then with one.",
      "How would you find out that a live model has become worse, if labels arrive after two months?",
    ],
  },
  mlops_engineer: {
    role: "mlops_engineer",
    day: [
      "Make training repeatable: same code, same data, same result",
      "Move models from a laptop to a service, in small safe steps",
      "Get woken up less: alerts that mean something",
      "Help others ship without asking you",
    ],
    myth: "It isn't “DevOps with a model file”. Data changes on its own, and code doesn't.",
    stack: [
      "Python",
      "Linux",
      "Docker",
      "Kubernetes",
      "GitHub Actions",
      "MLflow",
      "DVC",
      "Airflow",
      "Prometheus",
      "Grafana",
      "Terraform",
    ],
    steps: [
      step(
        "Python, Git and the terminal",
        "Your daily tools.",
        ["python_zero", "python_ml", "dev_tools"],
        ["loop-trace"],
        ["python"],
      ),
      step(
        "Enough ML to know what can break",
        "You can't watch over what you don't understand.",
        ["ml", "stats_ml"],
        ["linear-fit", "bias-variance", "threshold"],
        ["ml_basics", "evaluation"],
      ),
      step(
        "Containers, pipelines and releases",
        "The heart of the job.",
        ["mlops", "cloud_devops"],
        ["ci-pipeline", "canary", "feature-store"],
        ["mlops"],
      ),
      step(
        "Watching a live system",
        "Drift, latency, cost.",
        ["mlops", "cloud_devops"],
        ["drift", "autoscaling", "batching"],
        ["mlops", "system_design"],
      ),
      step(
        "Serving language models",
        "LLMOps: memory, batches, tokens for each second.",
        ["dl_ops"],
        ["kv-cache", "quantization", "gpu-memory"],
        ["llm"],
      ),
    ],
    rounds: rounds(
      ["Coding", "Python and shell: parse logs, retry safely, write a small service."],
      ["Troubleshooting", "“Latency doubled at 14:00.” They want your order of questions."],
      ["ML operations depth", "Registry, drift, rollback, training and serving that disagree."],
      ["System design", "A platform for 20 models and 5 teams."],
    ),
    projects: projects(
      ["One push from commit to canary", "Tests, image, release to 5% and an automatic way back."],
      ["A drift dashboard for a public model", "That you can tell a real change from noise."],
    ),
    final: [
      "The model is fine offline and bad online. Where do you look first?",
      "What must be stored so that a model from March can be rebuilt today?",
      "Which alert would you delete?",
    ],
  },
  dl_engineer: {
    role: "dl_engineer",
    day: [
      "Prepare data and look at it, picture by picture",
      "Train, watch the curves, find out why it doesn't learn",
      "Make it smaller and quicker until it fits the device",
      "Read a paper in the morning and test its idea in the afternoon",
    ],
    myth: "You rarely invent a network. You take one that exists, and make it work on your data.",
    stack: [
      "Python",
      "PyTorch",
      "torchvision",
      "Hugging Face",
      "OpenCV",
      "CUDA basics",
      "ONNX",
      "Weights & Biases",
    ],
    steps: [
      step(
        "Python and arrays",
        "Shapes decide everything here.",
        ["python_zero", "python_ml", "data_analysis"],
        ["vectors", "matrix-transform"],
        ["python"],
      ),
      step(
        "Slopes and the chain rule",
        "Backpropagation is asked in nearly every interview.",
        ["maths_ml"],
        ["derivative", "gradient-descent", "momentum-race"],
        ["probability"],
      ),
      step(
        "Networks from the inside",
        "First by hand, then with PyTorch.",
        ["dl"],
        ["neuron", "forward-pass", "backprop", "vanishing-gradient", "batch-norm", "dropout"],
        ["deep_learning"],
      ),
      step(
        "Pictures, text and sound",
        "Choose one and go deep.",
        ["cv", "nlp"],
        ["convolution", "vit-patches", "attention", "transformer-block"],
        ["cv", "nlp"],
      ),
      step(
        "Training for real",
        "GPUs, memory and speed.",
        ["dl_ops"],
        ["gpu-memory", "quantization", "batching"],
        ["deep_learning", "mlops"],
      ),
    ],
    rounds: rounds(
      ["Coding", "NumPy or PyTorch: a layer, a loss, a training loop."],
      ["Fix the training loop", "Code that runs and doesn't learn. Find out why."],
      ["Depth", "Why residuals, why this initialisation, how many parameters?"],
      ["Project or paper talk", "Something you trained, with the runs that failed."],
    ),
    projects: projects(
      [
        "Classify something nobody has classified",
        "Own pictures, clean splits, and an honest look at the errors.",
      ],
      [
        "The same model, four times smaller",
        "Quantised or distilled, with the accuracy you paid for it.",
      ],
    ),
    final: [
      "The loss doesn't move at all. What are your first five checks?",
      "Work out the output shape and the parameters of a convolution aloud.",
      "Why does a transformer need positions?",
    ],
  },
  llm_engineer: {
    role: "llm_engineer",
    day: [
      "Fine-tune models on small, carefully chosen data",
      "Make answers arrive faster and cheaper, without changing them",
      "Read what the model writes, for hours",
      "Decide with numbers whether a change is one",
    ],
    myth: "Hardly anyone trains a large model from zero. The work is tuning, serving and measuring.",
    stack: ["Python", "PyTorch", "Hugging Face Transformers", "PEFT", "TRL", "vLLM", "CUDA basics"],
    steps: [
      step(
        "Python and deep learning basics",
        "The ground everything stands on.",
        ["python_ml", "dl"],
        ["forward-pass", "backprop", "softmax"],
        ["python", "deep_learning"],
      ),
      step(
        "A small GPT, written by you",
        "After that, no question about attention can surprise you.",
        ["llm_scratch", "nlp"],
        ["tokenizer", "attention", "attention-matrix", "transformer-block"],
        ["nlp", "llm"],
      ),
      step(
        "Generating",
        "Sampling, caches and why the first word takes longest.",
        ["llm_scratch"],
        ["sampling", "kv-cache", "batching"],
        ["llm"],
      ),
      step(
        "Tuning",
        "LoRA, preferences and data that's worth it.",
        ["llm_scratch", "genai"],
        ["lora", "preferences"],
        ["llm"],
      ),
      step(
        "Fitting it into memory",
        "And serving it to many people at once.",
        ["dl_ops", "llm_eval"],
        ["quantization", "gpu-memory", "mixture-of-experts"],
        ["mlops", "evaluation"],
      ),
    ],
    rounds: rounds(
      ["Coding", "Attention, a tokenizer or sampling, from memory."],
      ["LLM depth", "Shapes, memory, training data, evaluation."],
      ["Systems", "Serve a 7-billion model to 200 people. What fits, what breaks?"],
      ["Research taste", "A paper you liked, and what's wrong with it."],
    ),
    projects: projects(
      [
        "A small model for one Indian language task",
        "Data you prepared, a LoRA run, and an evaluation others can repeat.",
      ],
      ["A serving benchmark", "Tokens for each second, memory and cost, before and after."],
    ),
    final: [
      "How much memory does a chat of 4,000 tokens need, and why?",
      "When is fine-tuning the wrong answer?",
      "How do you know that the tuned model hasn't forgotten something?",
    ],
  },
  data_scientist: {
    role: "data_scientist",
    day: [
      "Sit with a team and find the question behind the question",
      "Pull data with SQL, look, doubt, look again",
      "Design tests that can actually answer it",
      "Explain the result to people who don't like numbers",
    ],
    myth: "It isn't Kaggle. The question, the data and the decision matter more than the last 0.2%.",
    stack: ["SQL", "Python", "pandas", "scikit-learn", "statsmodels", "Jupyter", "A BI tool"],
    steps: [
      step(
        "SQL and pandas, quick and correct",
        "There's a data round in almost every process.",
        ["python_zero", "sql_ds", "data_analysis"],
        ["loop-trace"],
        ["sql", "python"],
      ),
      step(
        "Statistics that decide things",
        "Tests, intervals and causes.",
        ["stats_ml"],
        ["distribution", "central-limit", "bayes", "ab-test"],
        ["stats", "probability"],
      ),
      step(
        "Models that explain and predict",
        "Start with the simple ones, because you must explain them.",
        ["ml"],
        ["linear-fit", "logistic", "tree-split", "threshold"],
        ["ml_basics", "evaluation", "trees"],
      ),
      step(
        "Forecasts and time",
        "Most businesses ask about next month.",
        ["time_series"],
        ["backtest"],
        ["case"],
      ),
      step(
        "Telling it",
        "One chart, one sentence, one recommendation.",
        ["data_viz"],
        [],
        ["case"],
      ),
    ],
    rounds: rounds(
      ["Online test", "SQL, probability and Python."],
      ["Statistics and experiments", "Read an A/B test, plan one, find what's wrong with one."],
      ["Case", "“Orders fell 12%.” Structure first, then numbers."],
      ["Modelling", "Choose, validate and explain a model for their problem."],
    ),
    projects: projects(
      ["A question about your city, answered", "Public data, a clear answer, and its uncertainty."],
      ["An experiment you ran yourself", "Even a tiny one, planned before it started."],
    ),
    final: [
      "Explain a confidence interval to a shop owner.",
      "Sales rose after the campaign. What else could it have been?",
      "When do you tell a team not to build a model?",
    ],
  },
  ai_quality: {
    role: "ai_quality",
    day: [
      "Collect the questions a system must never get wrong",
      "Attack it: strange languages, hidden orders, angry customers",
      "Read a hundred answers and find the pattern in the bad ones",
      "Say “not yet” to a launch, with evidence",
    ],
    myth: "It isn't clicking through a chatbot. It's experiments, statistics and a bit of a detective's mind.",
    stack: ["Python", "pytest", "Evaluation frameworks", "Prompting", "Statistics", "SQL"],
    steps: [
      step(
        "Python and tests",
        "Your checks are programs.",
        ["python_zero", "python_ml", "dev_tools"],
        ["loop-trace"],
        ["python"],
      ),
      step(
        "How models answer, and fail",
        "You find more when you know where to look.",
        ["genai"],
        ["tokenizer", "sampling", "attention"],
        ["llm"],
      ),
      step(
        "Measuring answers",
        "Rubrics, judges and agreement beyond luck.",
        ["llm_eval", "stats_ml"],
        ["threshold", "ab-test"],
        ["evaluation", "stats"],
      ),
      step(
        "Attacking and guarding",
        "Injection, leaks, bias.",
        ["ai_safety"],
        ["agent-loop", "mcp"],
        ["llm"],
      ),
      step(
        "Launches and incidents",
        "Small steps, a way back, honest notes.",
        ["ai_safety", "mlops"],
        ["canary", "drift"],
        ["mlops"],
      ),
    ],
    rounds: rounds(
      ["Python", "Text handling, tests, a small checker."],
      ["Find the failures", "Here's a bot and 30 minutes. What's wrong with it?"],
      ["Design an evaluation", "For a use case of theirs, critical cases first."],
      ["Judgement", "It's 97% good. Do we launch?"],
    ),
    projects: projects(
      ["An exam for a public chatbot", "100 questions, rules, and results for two versions."],
      [
        "A small red team report",
        "Attacks, what happened, and what would stop them. Only on systems you're allowed to test.",
      ],
    ),
    final: [
      "Two people disagree on what a good answer is. What do you do?",
      "Which test would you run before every single release?",
      "How do you tell a boss that the launch has to wait?",
    ],
  },
  data_analyst: {
    role: "data_analyst",
    day: [
      "Answer “why did this number move?” before the 10 o'clock meeting",
      "Write SQL that others can read and trust",
      "Build one dashboard people use, and switch off three they don't",
      "Find the question behind “can you pull some data?”",
    ],
    myth: "It isn't making charts. It's helping people decide, and sometimes that takes one sentence.",
    stack: [
      "SQL",
      "Excel or Sheets",
      "Power BI, Tableau or Looker Studio",
      "Python and pandas",
      "Statistics",
    ],
    steps: [
      step(
        "SQL until it's boring",
        "The one skill every interview checks.",
        ["sql_ds"],
        [],
        ["sql"],
      ),
      step(
        "Python for the rest",
        "When a spreadsheet gives up.",
        ["python_zero", "data_analysis"],
        ["loop-trace"],
        ["python"],
      ),
      step("Charts that say one thing", "And don't mislead.", ["data_viz"], [], ["case"]),
      step(
        "Just enough statistics",
        "To know what's noise.",
        ["stats_ml"],
        ["distribution", "central-limit", "ab-test"],
        ["stats"],
      ),
      step(
        "Business questions",
        "Funnels, retention, unit costs.",
        ["sql_ds"],
        ["threshold"],
        ["case"],
      ),
    ],
    rounds: rounds(
      ["SQL test", "Joins, windows, cohorts. Often on a shared screen."],
      ["Case", "A metric fell. They want a structure, not a guess."],
      ["Dashboard or take-home", "A messy file and a day. Clarity counts more than colours."],
      ["Talk", "How you dealt with someone who didn't believe your numbers."],
    ),
    projects: projects(
      ["Where your college loses applicants", "A funnel in SQL, with a recommendation."],
      ["One page about a public dataset", "One question, one chart, one answer."],
    ),
    final: [
      "Orders fell 12%. What are your first three cuts?",
      "What's the difference between WHERE and HAVING, with an example?",
      "Your number and the finance team's don't agree. What now?",
    ],
  },
  data_engineer: {
    role: "data_engineer",
    day: [
      "Keep the tables that everything else needs right and on time",
      "Find out why last night's load failed, and make sure it can run again",
      "Add checks, so bad data stops at the door",
      "Prepare documents, events and features for models",
    ],
    myth: "It isn't only moving data. Knowing what must never be wrong is the hard part.",
    stack: ["SQL", "Python", "Airflow", "dbt", "Spark", "Kafka", "A cloud warehouse", "Docker"],
    steps: [
      step(
        "Python and SQL, both well",
        "The two languages of the job.",
        ["python_zero", "python_ml", "sql_ds"],
        ["loop-trace"],
        ["sql", "python"],
      ),
      step(
        "Pipelines that can run twice",
        "Idempotence, quality, order.",
        ["data_eng", "dev_tools"],
        ["data-leakage"],
        ["mlops"],
      ),
      step(
        "Big and moving data",
        "Partitions, streams, late arrivals.",
        ["data_eng"],
        ["batching"],
        ["system_design"],
      ),
      step(
        "Feeding models",
        "Features, embeddings and documents.",
        ["data_eng", "genai"],
        ["feature-store", "chunking", "vector-search"],
        ["mlops", "llm"],
      ),
      step(
        "Running it",
        "Containers, schedules and alerts.",
        ["cloud_devops"],
        ["ci-pipeline", "autoscaling"],
        ["mlops"],
      ),
    ],
    rounds: rounds(
      ["SQL and Python", "Clean, join, deduplicate, and explain the plan."],
      ["Pipeline design", "From source to table for 200 million rows a day."],
      ["Debugging", "A load ran twice. What's wrong now, and how do you repair it?"],
      ["Modelling", "Facts and dimensions for their business."],
    ),
    projects: projects(
      [
        "A daily table others could rely on",
        "Schedule, checks, reruns and a page that explains it.",
      ],
      ["Documents to a search index", "Parsing, chunks, updates and deletions."],
    ),
    final: [
      "What makes a load safe to run twice?",
      "Rows arrive three hours late. What are your choices?",
      "Which checks would you put on a table of payments?",
    ],
  },
  research_engineer: {
    role: "research_engineer",
    day: [
      "Rebuild a paper's result, and find what it forgot to mention",
      "Run fair comparisons: same seeds, same budget",
      "Write clean code that five other people build on",
      "Doubt your best result first",
    ],
    myth: "You don't need a doctorate to start. You need care, stamina and clear writing.",
    stack: ["Python", "PyTorch", "NumPy", "Git", "Experiment tracking", "LaTeX", "Slurm basics"],
    steps: [
      step(
        "Python and clean experiments",
        "Your code is your evidence.",
        ["python_ml", "dev_tools"],
        ["loop-trace"],
        ["python"],
      ),
      step(
        "Maths and statistics, properly",
        "Gradients, probability, variance.",
        ["maths_ml", "stats_ml"],
        ["gradient-descent", "central-limit", "bayes", "pca"],
        ["probability", "stats"],
      ),
      step(
        "Deep learning from the inside",
        "So that you can change it.",
        ["dl", "llm_scratch"],
        ["backprop", "vanishing-gradient", "attention", "transformer-block"],
        ["deep_learning"],
      ),
      step(
        "One field, deeply",
        "Read twenty papers in it and rebuild two.",
        ["nlp", "cv", "rl"],
        ["preferences", "diffusion", "q-learning", "policy-gradient"],
        ["nlp", "cv"],
      ),
      step(
        "Claims that hold",
        "Ablations, seeds and honest tables.",
        ["llm_eval"],
        ["ab-test", "regularization"],
        ["evaluation"],
      ),
    ],
    rounds: rounds(
      ["Coding", "A piece of a paper in PyTorch or NumPy."],
      ["Maths", "Derive a gradient, explain an estimator."],
      ["Paper discussion", "What's the claim, what's the evidence, what's missing?"],
      ["Research talk", "Your own experiment, with its weak spots."],
    ),
    projects: projects(
      ["A reproduction with a short report", "What matched, what didn't, and why."],
      ["An ablation nobody ran", "One question, five seeds, one honest table."],
    ),
    final: [
      "Which result of yours do you trust least, and why?",
      "How many seeds are enough?",
      "Explain your project to a first-year student in one minute.",
    ],
  },
  ai_product_manager: {
    role: "ai_product_manager",
    day: [
      "Listen to users until the real problem is clear",
      "Decide whether AI should be there at all",
      "Agree on what “good enough” means, before anyone builds",
      "Launch small, look, and stop things that don't help",
    ],
    myth: "You don't need to train models. You do need to know what they can't do.",
    stack: [
      "Writing",
      "SQL basics",
      "Prompting and prototypes",
      "Metrics and experiments",
      "A whiteboard",
    ],
    steps: [
      step(
        "Know the material",
        "What models can and can't do, by playing with them.",
        ["genai"],
        ["tokenizer", "sampling", "agent-loop"],
        ["llm"],
      ),
      step(
        "Problems before products",
        "Interviews, evidence, one clear user.",
        ["ai_pm"],
        [],
        ["case"],
      ),
      step(
        "What good means",
        "Metrics, guardrails, golden sets.",
        ["ai_pm", "llm_eval", "stats_ml"],
        ["threshold", "ab-test"],
        ["evaluation", "stats"],
      ),
      step(
        "Look at data yourself",
        "Enough SQL to answer your own questions.",
        ["sql_ds"],
        [],
        ["sql"],
      ),
      step(
        "Launch without regret",
        "Stages, limits, a way back.",
        ["ai_pm", "ai_safety"],
        ["canary", "drift"],
        ["case"],
      ),
    ],
    rounds: rounds(
      ["Product sense", "Improve something people use every day, with or without AI."],
      ["Metrics", "A number rose and customers are unhappy. Explain."],
      ["AI judgement", "Should this be a model? What happens when it's wrong?"],
      ["Written proposal", "Two pages a leader can decide on."],
    ),
    projects: projects(
      ["A prototype that five people tried", "What they did, not what they said."],
      ["A proposal not to build something", "The bravest page in any portfolio."],
    ),
    final: [
      "Tell me about something you'd remove from a product you love.",
      "It's right 97% of the time. Do you launch?",
      "How would you explain a hallucination to a minister?",
    ],
  },
};
