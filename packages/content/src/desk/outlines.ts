import type { DeskCourseId, LevelId } from "@witness/shared";

/**
 * The outline of every data and AI course: three levels of modules, each with a one-line summary.
 * The order follows how the best university courses and textbooks build the subject (Stanford
 * CS229, CS230, CS224N and CS231N; MIT 6.036 and 18.06; CMU 10-601 and 11-785; ISLP; Géron), so
 * nothing is used before it's taught. Every word of every lesson is Witness's own.
 */

/** A module: its title, its summary, and the ids of its lessons once they're written. */
export type ModuleRow = readonly [title: string, summary: string, lessons?: readonly string[]];
export type Outline = Record<LevelId, readonly ModuleRow[]>;

export const OUTLINES = {
  python_ml: {
    foundation: [
      ["Python, the data way", "Values, names, rows as dicts and columns as lists."],
      ["Functions you can trust", "Return, don't print; never change your inputs."],
      ["Collections that model data", "Lists, tuples, dicts, sets, comprehensions and sorting."],
    ],
    intermediate: [
      ["Files, CSV and JSON", "Read and write the formats data arrives in."],
      ["Errors, assertions and tests", "Fail loudly on bad data; prove functions with tests."],
      ["Classes and dataclasses", "Model a record or a small model object."],
    ],
    advanced: [
      ["Iterators and generators", "Stream data too big for memory."],
      ["Typing and clean code", "Type hints and names that explain the data."],
      ["Thinking in vectors", "Why loops are slow for numbers, and the jump to NumPy."],
    ],
  },
  maths_ml: {
    foundation: [
      [
        "Vectors: data as arrows",
        "Adding, scaling and measuring vectors; a data point is a vector.",
      ],
      [
        "Dot products and similarity",
        "Angles, projections and cosine similarity, the maths of search.",
      ],
      [
        "Matrices as transformations",
        "A matrix moves space: rotate, stretch and squash with sliders.",
      ],
    ],
    intermediate: [
      ["Systems, inverses and rank", "When a linear system has one answer, many, or none."],
      [
        "Eigenvectors and PCA",
        "Directions a matrix only stretches, and how PCA finds the most varied.",
      ],
      [
        "Derivatives as sensitivity",
        "How much the output moves when the input moves: slopes and tangents.",
      ],
    ],
    advanced: [
      [
        "Gradients and the chain rule",
        "Partial derivatives, gradients, and the rule behind backprop.",
      ],
      [
        "Optimisation and gradient descent",
        "Walking downhill on a loss surface; learning rates and momentum.",
      ],
      ["Matrix calculus for ML", "Gradients of losses over weight matrices, done once properly."],
    ],
  },
  stats_ml: {
    foundation: [
      ["Describing data", "Centre, spread, percentiles and the five-number summary."],
      [
        "Probability and Bayes",
        "Events, conditional probability and updating beliefs with evidence.",
      ],
      [
        "Random variables and distributions",
        "Bernoulli, binomial, normal and Poisson, with simulations.",
      ],
    ],
    intermediate: [
      [
        "Sampling and the central limit theorem",
        "Why averages of anything look normal, seen happen.",
      ],
      ["Estimation and confidence intervals", "Maximum likelihood, standard errors and intervals."],
      [
        "Hypothesis tests and A/B testing",
        "p-values, power and the experiments products run every day.",
      ],
    ],
    advanced: [
      ["Correlation, causation and regression", "What a slope means, and what it doesn't."],
      ["Bootstrap and resampling", "Uncertainty for any statistic, by simulation."],
      ["Bayesian inference in practice", "Priors, posteriors and credible intervals."],
    ],
  },
  sql_ds: {
    foundation: [
      ["Asking a table a question", "SELECT, WHERE, ORDER BY and LIMIT on real tables."],
      ["Grouping and aggregates", "GROUP BY, HAVING and the shape of a summary report."],
      ["Joins that don't lie", "Inner, left and anti joins, and the duplicates they create."],
    ],
    intermediate: [
      ["Subqueries and CTEs", "Break a hard question into named steps."],
      ["Window functions", "Running totals, ranks and the previous row."],
      ["Dates and cohorts", "Retention, cohorts and time buckets."],
    ],
    advanced: [
      ["Funnels and product metrics", "Conversion, DAU/MAU and the queries analysts write weekly."],
      ["Query performance", "Indexes and plans: why a query is slow."],
      ["SQL to pandas and back", "Pull data into Python and push results to tables."],
    ],
  },
  data_analysis: {
    foundation: [
      ["NumPy arrays", "Shapes, indexing, broadcasting and why vectorised beats loops."],
      ["pandas Series and DataFrames", "Select, filter and sort a table in a line."],
      [
        "Loading and inspecting data",
        "Read CSVs, find missing values and wrong types at a glance.",
      ],
    ],
    intermediate: [
      ["Cleaning messy data", "Missing values, duplicates, outliers and inconsistent labels."],
      ["Group, merge and reshape", "groupby, joins, pivots and melt."],
      ["Exploratory data analysis", "Ask, plot, check, repeat: a full EDA on a new dataset."],
    ],
    advanced: [
      ["Feature engineering", "Dates, text, categories and ratios that models can use."],
      ["Working with time", "Time indexes, resampling and rolling windows."],
      ["Performance and scale", "Vectorise, choose dtypes and work in chunks."],
    ],
  },
  data_viz: {
    foundation: [
      [
        "Choosing the right chart",
        "Comparison, trend, distribution or relationship: one chart each.",
      ],
      ["Matplotlib from the ground up", "Figures, axes, labels and the anatomy of a clear chart."],
      [
        "Distributions and relationships",
        "Histograms, box plots and scatter plots that reveal structure.",
      ],
    ],
    intermediate: [
      ["Small multiples and colour", "Compare many groups without a rainbow."],
      [
        "Dashboards that answer questions",
        "KPIs, filters and a layout a manager reads in a minute.",
      ],
      ["Honest charts", "Axes, scales and the ways charts mislead."],
    ],
    advanced: [
      ["Storytelling with data", "From finding to recommendation, in five slides."],
      ["Interactive charts", "Hover, zoom and filter for exploration."],
      ["Presenting uncertainty", "Error bars, intervals and ranges people understand."],
    ],
  },
  ml: {
    foundation: [
      [
        "What learning from data means",
        "Features, labels, a model, a loss, and the train/test split.",
      ],
      [
        "Linear regression from scratch",
        "Fit a line by minimising squared error, by hand and by gradient descent.",
      ],
      [
        "Classification and logistic regression",
        "Probabilities, the sigmoid, log loss and decision boundaries.",
      ],
    ],
    intermediate: [
      ["Evaluating models honestly", "Accuracy, precision, recall, ROC-AUC and cross-validation."],
      [
        "Overfitting and regularisation",
        "Bias, variance, ridge and lasso, and choosing by validation.",
      ],
      ["Trees and ensembles", "Decision trees, random forests and gradient boosting."],
      ["Neighbours and kernels", "k-NN, support vector machines and the kernel trick."],
    ],
    advanced: [
      ["Unsupervised learning", "k-means, hierarchical clustering and PCA."],
      [
        "Pipelines and model selection",
        "scikit-learn pipelines, grid search and leakage-proof workflows.",
      ],
      [
        "Imbalanced data and calibration",
        "Class weights, resampling, thresholds and calibrated probabilities.",
      ],
      ["Interpreting models", "Feature importance, partial dependence and SHAP ideas."],
    ],
  },
  dl: {
    foundation: [
      [
        "The neuron and the perceptron",
        "Weights, bias and activation; what one neuron can and can't learn.",
      ],
      ["Multi-layer networks", "Stacking layers, forward passes and why depth helps."],
      [
        "Backpropagation by hand",
        "The chain rule through a network, written in NumPy and gradient-checked.",
      ],
    ],
    intermediate: [
      ["Training well", "Initialisation, mini-batches, Adam and learning-rate schedules."],
      ["PyTorch fundamentals", "Tensors, autograd, nn.Module and the training loop."],
      ["Regularising networks", "Dropout, weight decay, batch norm and early stopping."],
      ["Convolutional networks", "Convolution in NumPy, then CNNs in PyTorch."],
    ],
    advanced: [
      ["Sequence models", "RNNs, LSTMs and what they remember."],
      ["Attention and the transformer", "Self-attention and a transformer block from scratch."],
      ["Generative models", "Autoencoders, VAEs and the ideas behind GANs and diffusion."],
      ["Efficient deep learning", "Pruning, quantisation and distillation."],
    ],
  },
  nlp: {
    foundation: [
      ["Text as data", "Tokenising, normalising and bag of words."],
      ["TF-IDF and search", "Weighting words and ranking documents for a query."],
      ["Word embeddings", "Meaning as vectors: word2vec ideas and similarity."],
    ],
    intermediate: [
      ["Language models", "n-grams to neural language models; perplexity."],
      ["Sequence labelling and classification", "Sentiment, named entities and text classifiers."],
      ["Transformers for language", "Encoders, decoders and how BERT and GPT differ."],
    ],
    advanced: [
      ["Pretraining and fine-tuning", "Transfer learning for text on a free GPU."],
      ["Indian languages and code-mixing", "Tokenisers, scripts and Hinglish in practice."],
      ["Evaluating NLP systems", "BLEU, ROUGE, exact match and human judgement."],
    ],
  },
  cv: {
    foundation: [
      ["Images as arrays", "Pixels, channels and simple image operations in NumPy."],
      ["Filters and convolutions", "Blur, edges and the kernels CNNs learn."],
      ["Image classification", "A CNN classifier trained on a free GPU."],
    ],
    intermediate: [
      ["Transfer learning", "Fine-tune a pretrained network on a small dataset."],
      ["Data augmentation", "Flips, crops and colour changes that make models robust."],
      ["Object detection", "Boxes, IoU and how detectors work."],
    ],
    advanced: [
      ["Segmentation", "Pixel-level labels and U-Nets."],
      ["Vision transformers", "Images as patches, attention over them."],
      ["Documents and OCR", "Reading forms, receipts and handwriting."],
    ],
  },
  genai: {
    foundation: [
      ["How LLMs generate text", "Tokens, probabilities, temperature and sampling."],
      ["Prompting that works", "Instructions, examples and structured output."],
      ["Embeddings and semantic search", "Find meaning, not keywords."],
    ],
    intermediate: [
      ["Retrieval-augmented generation", "Chunk, embed, retrieve and ground answers in sources."],
      ["Fine-tuning ideas", "When to fine-tune, LoRA, and what data it needs."],
      ["Evaluating generated text", "Reference checks, LLM judges and their failure modes."],
    ],
    advanced: [
      ["Multimodal models", "Text with images and audio."],
      ["Safety and alignment basics", "Harmful outputs, jailbreaks and how models are aligned."],
      ["Serving LLMs efficiently", "Quantisation, batching and caching."],
    ],
  },
  agents: {
    foundation: [
      ["LLM apps in production", "APIs, streaming, cost and latency budgets."],
      ["Tool use and function calling", "Let a model call your code safely."],
      ["Building a RAG app end to end", "From documents to a cited answer in a web app."],
    ],
    intermediate: [
      ["Agent loops", "Plan, act, observe: how agents decide what to do next."],
      ["Memory and state", "Short-term context, long-term memory and summaries."],
      ["Evaluation harnesses", "Test sets, regressions and scoring for LLM apps."],
    ],
    advanced: [
      ["Guardrails and security", "Prompt injection, data leaks and output checks."],
      ["Multi-agent systems", "When several agents help, and when they don't."],
      ["Observability and tracing", "See every step an agent took, and why."],
    ],
  },
  mlops: {
    foundation: [
      ["Reproducible experiments", "Seeds, environments, configs and experiment tracking."],
      ["Data and model versioning", "Version datasets and models like code."],
      ["Packaging a model", "Save, load and wrap a model behind a function."],
    ],
    intermediate: [
      ["Serving with FastAPI", "A model behind an API, tested like any service."],
      ["Containers with Docker", "Write a Dockerfile that builds the same everywhere."],
      ["CI/CD for ML", "GitHub Actions that test, train and ship on every push."],
    ],
    advanced: [
      ["Monitoring and drift", "Watch inputs and predictions; detect drift with PSI and KS tests."],
      ["Deployment strategies", "Shadow, canary and A/B releases for models."],
      ["LLMOps", "Prompt versions, evaluation pipelines, tracing and cost control."],
      ["Incident drills", "Production broke: find the cause from logs and dashboards, and fix it."],
    ],
  },
  time_series: {
    foundation: [
      ["Time series basics", "Trend, seasonality and noise."],
      ["Baselines that are hard to beat", "Naive, seasonal naive and moving averages."],
      ["Validating forecasts", "Backtesting without peeking at the future."],
    ],
    intermediate: [
      ["Exponential smoothing and ARIMA", "Classical models and when they win."],
      ["Features for ML forecasting", "Lags, rolling stats and calendars."],
      ["Forecasting many series", "Thousands of products, one pipeline."],
    ],
    advanced: [
      ["Deep learning for sequences", "Neural forecasters and when they're worth it."],
      ["Anomaly detection", "Spot the day something went wrong."],
      ["Uncertainty in forecasts", "Intervals the business can plan with."],
    ],
  },
  recsys: {
    foundation: [
      ["What recommendation is", "Users, items, feedback and the cold start."],
      ["Popularity and content-based", "Baselines and item similarity."],
      ["Collaborative filtering", "Neighbours and matrix factorisation."],
    ],
    intermediate: [
      ["Embeddings for recommendation", "Two-tower models and nearest-neighbour search."],
      ["Ranking and metrics", "Precision@k, NDCG and offline evaluation."],
      ["Implicit feedback", "Clicks, views and what silence means."],
    ],
    advanced: [
      ["Candidate generation and ranking", "The two stages of large systems."],
      ["Bandits and exploration", "Learn what people like while serving them."],
      ["Fairness and feedback loops", "When recommendations change the data."],
    ],
  },
  rl: {
    foundation: [
      ["Agents, rewards and environments", "The RL loop and what makes it hard."],
      ["Multi-armed bandits", "Explore or exploit: epsilon-greedy and UCB."],
      ["Markov decision processes", "States, actions, returns and value."],
    ],
    intermediate: [
      ["Dynamic programming", "Value and policy iteration."],
      ["Q-learning", "Learn values from experience."],
      ["Deep Q-networks", "Q-learning with a neural network."],
    ],
    advanced: [
      ["Policy gradients", "Optimise the policy directly."],
      ["Actor-critic methods", "Values and policies together."],
      ["RL for language models", "How feedback shapes LLM behaviour."],
    ],
  },
  ai_basics: {
    foundation: [
      [
        "What AI is, and what it isn't",
        "AI, machine learning, deep learning and generative AI: four words people mix up.",
      ],
      [
        "How a machine learns",
        "Examples, features, labels, training and testing, without a line of maths.",
      ],
      [
        "The kinds of problems AI solves",
        "Predicting, sorting, grouping, finding the odd one out, and creating.",
      ],
    ],
    intermediate: [
      [
        "Seeing, hearing and reading",
        "Computer vision, speech and language: what each can do today.",
      ],
      ["Generative AI and prompts", "What a language model does, and how to ask it well."],
      [
        "AI services in the cloud",
        "Ready-made AI on Azure, AWS and Google Cloud, and when to build your own.",
      ],
    ],
    advanced: [
      [
        "Agents and copilots",
        "AI that uses tools and acts, and where a person must stay in charge.",
      ],
      [
        "Responsible AI",
        "Fairness, safety, privacy, openness: what goes wrong and who answers for it.",
      ],
      ["An AI project from start to end", "From a problem worth solving to something people use."],
      [
        "Jobs and paths in AI",
        "Who does what, and which road fits you from first year to placement.",
      ],
    ],
  },
  python_zero: {
    foundation: [
      [
        "What a program is",
        "Your first line of code, printing, and reading the message when it breaks.",
      ],
      ["Variables and types", "Names for values: numbers, text and true or false."],
      ["Making decisions", "if, elif and else: code that chooses."],
    ],
    intermediate: [
      ["Loops", "Do something many times without writing it many times."],
      ["Lists and strings", "Hold many values, pick from them and change them."],
      ["Functions", "Name a piece of work, give it inputs and get an answer back."],
    ],
    advanced: [
      ["Dictionaries and sets", "Look things up by name, and keep only what's unique."],
      ["Finding and fixing bugs", "Read an error, print what matters and test your fix."],
      ["Your first small projects", "A quiz, an expense tracker and a text cleaner, built by you."],
    ],
  },
  dev_tools: {
    foundation: [
      ["The terminal without fear", "Move around, make files and run a program by typing."],
      [
        "Virtual environments and packages",
        "pip, environments and why it works on your machine only.",
      ],
      ["Notebooks and scripts", "When to use Jupyter or Colab, and when a .py file."],
    ],
    intermediate: [
      ["Git: save your work properly", "Commits, history and going back safely."],
      ["GitHub and working together", "Branches, pull requests and a README people read."],
      ["How the web talks: HTTP and JSON", "Requests, responses, status codes and data formats."],
    ],
    advanced: [
      ["Calling an API from Python", "Keys, errors, retries and polite limits."],
      ["Testing with pytest", "Small tests that catch the bug before a user does."],
      ["Reading other people's code", "Find your way in a repo you've never seen."],
    ],
  },
  data_eng: {
    foundation: [
      ["What a data pipeline is", "From source to table, and what breaks on the way."],
      ["Batch loading done safely", "Idempotent jobs: run twice, get the same table."],
      ["Data modelling for analytics", "Facts, dimensions and tables people can query."],
    ],
    intermediate: [
      ["Data quality checks", "Catch missing, late and impossible values early."],
      ["Orchestration with Airflow", "Schedules, dependencies, retries and backfills."],
      ["Transformations with dbt", "SQL models with tests, docs and lineage."],
    ],
    advanced: [
      ["Big data with Spark", "Partitions, shuffles and when you need a cluster."],
      ["Streaming with Kafka", "Events, offsets and data that never stops."],
      ["Feature pipelines for ML", "The same feature in training and in production."],
    ],
  },
  llm_scratch: {
    foundation: [
      ["A bigram language model", "The smallest model that writes: count pairs, then sample."],
      ["A tiny autograd engine", "Backpropagation in a hundred lines you wrote yourself."],
      ["Building a BPE tokenizer", "Merge letters into tokens, and see why it matters."],
    ],
    intermediate: [
      ["Self-attention from scratch", "Queries, keys and values with every shape explained."],
      ["The transformer block", "Residuals, normalisation and the feed-forward layer."],
      ["Training a small GPT", "Batches, loss curves and text that slowly makes sense."],
    ],
    advanced: [
      ["Sampling and the KV cache", "Temperature, top-p and generating without repeating work."],
      ["Fine-tuning and LoRA", "Teach it to follow instructions on a small budget."],
      ["Learning from preferences", "Reward models, DPO and how chat models are shaped."],
    ],
  },
  llm_eval: {
    foundation: [
      ["Why demos lie", "The gap between one good answer and a product that works."],
      ["Building an evaluation set", "Real questions, hard cases and expected answers."],
      ["Checks code can do", "Exact match, format, citations and tool-call tests."],
    ],
    intermediate: [
      ["LLM judges you can trust", "Rubrics, bias and agreement with people."],
      ["Evaluating RAG", "Recall, faithfulness and answers with no source."],
      ["Evaluating agents", "Task success, steps taken and safe failure."],
    ],
    advanced: [
      ["Tracing and debugging", "See each call, its cost, and where it went wrong."],
      ["Cost and latency budgets", "Tokens, caching, routing and the p95."],
      ["Online evaluation", "Feedback, A/B tests and alerts after launch."],
    ],
  },
  ml_design: {
    foundation: [
      ["How a design round works", "Questions first, then data, model, serving and proof."],
      ["Framing the problem", "Turn a business goal into a label and a metric."],
      ["Data and features at scale", "Logs, leakage, freshness and feature stores."],
    ],
    intermediate: [
      ["Designing a feed", "Candidates, ranking and the feedback loop."],
      ["Designing fraud detection", "Rare events, fast answers and human review."],
      ["Designing search", "Query understanding, retrieval and ranking."],
    ],
    advanced: [
      ["Designing a RAG assistant", "Documents to cited answers, for a whole company."],
      ["Serving at scale", "Batch, online, caching and fallbacks."],
      ["Trade-offs and defending them", "Say what you'd give up, and why."],
    ],
  },
  ai_safety: {
    foundation: [
      ["What can go wrong", "Harm, bias, leaks and misuse, with real shapes of failure."],
      ["Prompt injection", "When text the model reads tries to give it orders."],
      ["Privacy and personal data", "Collect less, mask more and India's DPDP rules."],
    ],
    intermediate: [
      ["Bias and fairness", "Measure who a model fails, and what to do."],
      ["Guardrails in code", "Check what goes in and what comes out."],
      ["Human approval", "Which actions need a person, and how to ask."],
    ],
    advanced: [
      ["Red teaming", "Attack your own system before someone else does."],
      ["Explaining decisions", "Reasons a person can use and challenge."],
      ["Launch reviews and incidents", "Checklists, limits, rollback and honest write-ups."],
    ],
  },
  cloud_devops: {
    foundation: [
      ["Linux for servers", "Processes, permissions, logs and ports."],
      ["Docker images", "Layers, small images and builds that repeat."],
      ["Running many containers", "Compose, networks, volumes and health checks."],
    ],
    intermediate: [
      ["Kubernetes basics", "Pods, deployments and services, one at a time."],
      ["Scaling and rollouts", "Autoscaling, probes and releases without downtime."],
      ["CI/CD with GitHub Actions", "Test, build and ship on every push."],
    ],
    advanced: [
      ["Infrastructure as code", "Terraform: servers described in a file."],
      [
        "Monitoring with Prometheus and Grafana",
        "Metrics, dashboards and alerts worth waking for.",
      ],
      ["The cloud and its bill", "Compute, storage, networks and cost you can explain."],
    ],
  },
  dl_ops: {
    foundation: [
      ["Inside a GPU", "Memory, bandwidth and why utilisation is low."],
      ["Counting memory", "Parameters, activations, gradients and optimiser state."],
      ["Mixed precision", "fp16, bf16 and training that stays stable."],
    ],
    intermediate: [
      ["Faster data loading", "Workers, pinning and a GPU that never waits."],
      ["Training on many GPUs", "Data parallel, FSDP and what they send."],
      ["Checkpoints and failures", "Save, resume and survive a lost machine."],
    ],
    advanced: [
      ["Quantisation and distillation", "Smaller models that still answer well."],
      ["Exporting and serving", "ONNX, batching and the latency you promise."],
      ["Serving LLMs with vLLM", "Paged memory, continuous batching and throughput."],
    ],
  },
  ai_pm: {
    foundation: [
      ["Does this need AI?", "Rules, a form or a model: choose the simplest that works."],
      ["Finding the user's problem", "Interviews, evidence and one clear user."],
      ["What a model can and can't do", "Being sometimes wrong, by design."],
    ],
    intermediate: [
      ["Metrics that matter", "A user metric, a model metric and a guardrail."],
      ["Evaluation for product managers", "Golden sets, launch limits and slices."],
      ["Cost, speed and quality", "Token maths and the triangle you manage."],
    ],
    advanced: [
      ["Prototyping quickly", "A working demo in an afternoon, and what it proves."],
      ["Writing the proposal", "A two-page case a leader can decide on."],
      ["Launching and learning", "Staged release, feedback and when to stop."],
    ],
  },
  ai_coding: {
    foundation: [
      ["Arrays and hashing", "Counting, lookups and two pointers."],
      ["Strings and parsing", "Clean, split and validate messy text."],
      ["Python output questions", "Mutability, scope, slicing and other traps."],
    ],
    intermediate: [
      ["pandas and SQL drills", "The table questions every data round asks."],
      ["ML from scratch", "k-means, k-NN and gradient descent in NumPy."],
      ["Deep learning from scratch", "Layers, softmax, attention and shapes."],
    ],
    advanced: [
      ["Fix the training loop", "Find the bug that stops a model learning."],
      ["LLM utility code", "Chunking, retries, streaming and rate limits."],
      ["Machine coding an agent", "A small, clean, tested agent against the clock."],
    ],
  },
} satisfies Partial<Record<DeskCourseId, Outline>>;
