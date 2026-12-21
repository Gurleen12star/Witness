import type { AiCourseId, LevelId } from "@witness/shared";

/**
 * The outline of every data and AI course: three levels of modules, each with a one-line summary.
 * The order follows how the best university courses and textbooks build the subject (Stanford
 * CS229, CS230, CS224N and CS231N; MIT 6.036 and 18.06; CMU 10-601 and 11-785; ISLP; Géron), so
 * nothing is used before it's taught. Every word of every lesson is Witness's own.
 */

/** A module: its title, its summary, and the ids of its lessons once they're written. */
export type ModuleRow = readonly [title: string, summary: string, lessons?: readonly string[]];
export type Outline = Record<LevelId, readonly ModuleRow[]>;

export const OUTLINES: Record<AiCourseId, Outline> = {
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
};
