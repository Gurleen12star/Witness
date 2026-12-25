import {
  DESK_COURSES_INFO,
  isDeskCourseId,
  type CourseId,
  type DeskTrackId,
} from "@witness/shared";
import {
  matchIn,
  mentioned,
  readUnits,
  spreadOf,
  words,
  type ModuleEntry,
  type SyllabusReading,
} from "../syllabus.js";
import { DESK_COURSES, DESK_LESSONS } from "./generated/cards.js";

/**
 * Reads a data science or AI/ML syllabus into Witness modules, the way the full stack track reads
 * a web one: no AI, on the device, the same answer every time. Colleges use textbook names, so
 * each module also carries the words a syllabus would use for it.
 */
const TERMS: Record<string, string> = {
  "zero-2": "variables data types operators expressions input output",
  "zero-3": "if else elif conditional statements",
  "zero-4": "for while loops iteration break continue",
  "zero-5": "list string tuple slicing",
  "zero-6": "functions recursion scope arguments lambda",
  "zero-7": "dictionary set mapping",
  "zero-10": "file handling read write",
  "tools-1": "linux shell command line terminal bash",
  "tools-2": "pip conda virtual environment package installation",
  "tools-3": "jupyter notebook colab ide",
  "tools-4": "git version control",
  "tools-5": "github pull request collaboration",
  "tools-6": "http json rest protocol",
  "tools-8": "unit testing pytest",
  "py-5": "exception handling assertion",
  "py-6": "object oriented programming oop class inheritance",
  "py-7": "iterator generator comprehension",
  "py-9": "vectorisation broadcasting",
  "mth-1": "linear algebra vector space vectors norm basis",
  "mth-2": "dot product cosine similarity projection orthogonal",
  "mth-3": "matrix matrices multiplication linear transformation",
  "mth-4": "inverse rank determinant system linear equations gaussian elimination",
  "mth-5":
    "eigenvalue eigenvector pca principal component analysis svd singular value decomposition dimensionality reduction",
  "mth-6": "calculus derivative differentiation limits",
  "mth-7": "partial derivative gradient chain rule jacobian hessian",
  "mth-8": "optimization gradient descent convex lagrange constrained",
  "mth-10": "information theory entropy kl divergence mutual information",
  "st-1": "descriptive statistics mean median mode variance standard deviation skewness kurtosis",
  "st-2": "probability conditional bayes theorem axioms",
  "st-3":
    "random variable distribution binomial poisson normal gaussian uniform exponential bernoulli",
  "st-4": "sampling central limit theorem law large numbers",
  "st-5": "estimation confidence interval maximum likelihood estimator",
  "st-6": "hypothesis testing t-test chi-square anova p-value z-test significance ab",
  "st-7": "correlation covariance regression",
  "st-9": "bayesian inference prior posterior map",
  "sql-1": "sql select where query database",
  "sql-2": "group by having aggregate",
  "sql-3": "join joins inner outer",
  "sql-4": "subquery nested cte view",
  "sql-5": "window function rank partition",
  "sql-8": "index indexing optimization explain",
  "sql-10": "er model normalization normalisation schema relational keys",
  "da-1": "numpy ndarray array",
  "da-2": "pandas series dataframe",
  "da-3": "data collection acquisition csv import",
  "da-4": "data cleaning preprocessing missing values outlier outliers duplicates wrangling",
  "da-5": "groupby merge join pivot reshape aggregation",
  "da-6": "eda exploratory data analysis",
  "da-7": "feature engineering feature selection scaling normalisation encoding one-hot",
  "viz-1": "data visualization visualisation charts",
  "viz-2": "matplotlib plot",
  "viz-3": "histogram box plot scatter seaborn heatmap",
  "viz-5": "dashboard tableau power bi",
  "viz-8": "plotly interactive",
  "ml-1":
    "machine learning introduction types supervised unsupervised reinforcement learning applications",
  "ml-2": "linear regression multiple polynomial least squares cost function",
  "ml-3": "logistic regression classification sigmoid softmax",
  "ml-4":
    "confusion matrix precision recall f1 roc auc accuracy cross validation evaluation metrics",
  "ml-5": "overfitting underfitting bias variance regularization ridge lasso elastic net",
  "ml-6":
    "decision tree id3 cart entropy gini random forest bagging boosting adaboost gradient boosting xgboost ensemble",
  "ml-7": "knn nearest neighbour neighbor svm support vector machine kernel instance-based",
  "ml-8":
    "clustering k-means hierarchical dbscan gaussian mixture em algorithm association rule apriori unsupervised",
  "ml-9": "pipeline hyperparameter tuning grid search model selection scikit-learn sklearn",
  "ml-10": "imbalanced smote calibration",
  "ml-11": "interpretability explainable xai shap lime feature importance",
  "ml-12": "naive bayes bayesian classifier probabilistic generative discriminative",
  "ml-13": "problem formulation project life cycle crisp-dm",
  "dl-1": "perceptron neuron artificial neural network ann activation function mcculloch",
  "dl-2": "multilayer perceptron mlp feedforward hidden layer universal approximation",
  "dl-3": "backpropagation back propagation",
  "dl-4":
    "sgd momentum adam rmsprop optimizer optimizers learning rate weight initialization vanishing exploding",
  "dl-5": "pytorch tensorflow keras tensor autograd",
  "dl-6": "dropout batch normalization early stopping regularization",
  "dl-7": "cnn convolutional pooling lenet alexnet vgg resnet",
  "dl-8": "rnn recurrent lstm gru sequence bptt",
  "dl-9": "attention transformer self-attention encoder decoder",
  "dl-10":
    "autoencoder variational vae gan generative adversarial diffusion boltzmann rbm deep belief",
  "dl-11": "quantization pruning distillation",
  "dl-13": "graph neural network gnn node embedding",
  "nlp-1":
    "text preprocessing tokenization stemming lemmatization stop words regular expression nltk spacy corpus",
  "nlp-2": "bag words tf-idf information retrieval vector space",
  "nlp-3": "word2vec glove fasttext embedding skip-gram cbow",
  "nlp-4": "n-gram language model smoothing perplexity",
  "nlp-5":
    "pos tagging part speech ner named entity recognition sentiment analysis hmm viterbi crf text classification",
  "nlp-6": "bert transformer machine translation seq2seq summarization",
  "nlp-7": "pretraining fine-tuning transfer hugging face",
  "nlp-8": "indian languages hindi multilingual transliteration",
  "nlp-9": "bleu rouge evaluation",
  "nlp-10": "semantic search question answering",
  "cv-1": "image digital pixel colour opencv representation histogram",
  "cv-2": "filter filtering edge detection canny sobel convolution smoothing corner sift hog",
  "cv-3": "image classification",
  "cv-4": "transfer learning resnet vgg",
  "cv-5": "augmentation",
  "cv-6": "object detection yolo rcnn face detection",
  "cv-7": "segmentation u-net mask",
  "cv-8": "vision transformer vit clip",
  "cv-9": "ocr document text recognition",
  "cv-10": "video tracking optical flow motion",
  "gen-1": "large language model llm gpt generative ai foundation decoding temperature",
  "gen-2": "prompt engineering few-shot chain thought zero-shot",
  "gen-3": "embeddings vector database faiss chroma pinecone",
  "gen-4": "rag retrieval augmented generation chunking",
  "gen-5": "fine-tuning lora qlora peft instruction",
  "gen-6": "hallucination evaluation",
  "gen-7": "multimodal image generation stable diffusion",
  "gen-8": "alignment rlhf safety",
  "gen-9": "inference serving vllm",
  "gen-11": "open source llama mistral ollama",
  "agt-1": "langchain application openai api",
  "agt-2": "function calling tool tools mcp model context protocol",
  "agt-3": "rag application langchain",
  "agt-5": "agent agents react langgraph planning intelligent",
  "agt-6": "memory state",
  "agt-7": "evaluation harness benchmark",
  "agt-8": "guardrails security",
  "agt-9": "multi-agent crewai autogen",
  "agt-10": "langsmith tracing observability",
  "ops-1": "mlflow experiment tracking reproducibility",
  "ops-2": "dvc versioning model registry",
  "ops-4": "fastapi flask rest api serving model deployment",
  "ops-5": "docker container",
  "ops-6": "ci cd continuous integration",
  "ops-7": "monitoring drift",
  "ops-8": "deployment canary blue-green",
  "ops-9": "llmops",
  "ts-1": "time series trend seasonality stationarity",
  "ts-4": "arima sarima exponential smoothing holt winters autoregressive moving average",
  "ts-8": "anomaly detection",
  "rec-1": "recommender recommendation system",
  "rec-2": "content-based filtering",
  "rec-3": "collaborative filtering matrix factorization",
  "rec-5": "ndcg map ranking",
  "rl-1": "reinforcement learning agent environment reward",
  "rl-2": "bandit exploration exploitation epsilon ucb thompson",
  "rl-3": "markov decision process mdp bellman",
  "rl-4": "dynamic programming policy iteration value iteration",
  "rl-5": "q-learning sarsa temporal difference monte carlo",
  "rl-6": "dqn deep q-network",
  "rl-7": "policy gradient reinforce",
  "rl-8": "actor critic a2c ppo",
  "de-1": "etl data pipeline data engineering",
  "de-3": "data warehouse star schema olap oltp dimensional",
  "de-5": "airflow orchestration scheduling",
  "de-6": "dbt",
  "de-7": "spark hadoop mapreduce hdfs hive big data pyspark",
  "de-8": "kafka streaming real-time",
  "llm-3": "bpe tokenizer byte pair",
  "llm-4": "self-attention query key value",
  "safe-1": "ethics ethical responsible ai risk",
  "safe-3": "privacy gdpr dpdp differential federated",
  "safe-4": "bias fairness discrimination",
  "cld-3": "docker compose",
  "cld-4": "kubernetes orchestration pods",
  "cld-7": "terraform infrastructure code",
  "cld-8": "prometheus grafana",
  "cld-9": "cloud aws azure gcp computing",
  "dlo-1": "gpu cuda hardware",
  "dlo-5": "distributed parallel training",
};

/** Words that say which course a unit is about. */
const HINTS: Partial<Record<CourseId, string[]>> = {
  python_zero: ["python programming", "programming fundamentals", "problem solving"],
  python_ml: ["python"],
  dev_tools: ["git", "github", "linux"],
  maths_ml: ["linear algebra", "calculus", "matrix", "matrices", "optimization", "eigen"],
  stats_ml: ["statistics", "probability", "statistical", "hypothesis"],
  sql_ds: ["sql", "database", "dbms"],
  data_analysis: ["numpy", "pandas", "data analysis", "data preprocessing", "data science"],
  data_viz: ["visualization", "visualisation", "matplotlib", "seaborn", "tableau", "power bi"],
  ml: ["machine learning", "supervised", "unsupervised", "regression", "classification", "svm"],
  dl: ["deep learning", "neural network", "neural networks", "cnn", "rnn", "pytorch", "keras"],
  nlp: ["natural language", "nlp", "text", "language model"],
  cv: ["computer vision", "image processing", "image", "images", "opencv"],
  genai: ["generative ai", "llm", "llms", "large language model", "prompt", "rag"],
  agents: ["agent", "agents", "agentic", "langchain", "langgraph", "mcp"],
  mlops: ["mlops", "mlflow", "deployment", "model serving"],
  time_series: ["time series", "forecasting"],
  recsys: ["recommender", "recommendation"],
  rl: ["reinforcement learning", "markov decision"],
  data_eng: ["big data", "hadoop", "spark", "kafka", "etl", "data warehouse", "data engineering"],
  cloud_devops: ["cloud", "docker", "kubernetes", "devops"],
  ai_safety: ["ethics", "responsible ai", "fairness"],
  llm_scratch: ["tokenizer", "build a gpt"],
};

let index: { entries: ModuleEntry[]; spread: Map<string, number> } | null = null;
function modules() {
  if (index) return index;
  const lessons = new Map(DESK_LESSONS.map((lesson) => [lesson.id, lesson.title]));
  const entries = DESK_COURSES.flatMap((course) =>
    course.levels.flatMap((level) =>
      level.modules.map((module) => ({
        id: module.id,
        courseId: course.id,
        title: `${course.title}: ${module.title}`,
        keys: new Set(
          words(
            [
              module.title,
              TERMS[module.id.replace(/^ai-/, "")] ?? "",
              ...module.lessonIds.map((id) => lessons.get(id) ?? ""),
            ].join(" "),
          ),
        ),
      })),
    ),
  );
  index = { entries, spread: spreadOf(entries) };
  return index;
}

export const isDeskModuleId = (id: string): boolean =>
  modules().entries.some((entry) => entry.id === id);

/** Words so common in a syllabus that sharing only them says nothing. */
const WEAK = new Set(
  words(
    "model models data learning method methods analysis system using ai problem application applications work build real good first",
  ),
);

/** The module that best teaches a topic, or null. One vague shared word isn't a match. */
export function matchDeskTopic(topic: string, order: CourseId[]): string | null {
  const { entries, spread } = modules();
  const strong = topic
    .split(/[\s/]+/)
    .filter((part) => words(part).some((word) => !WEAK.has(word)));
  if (strong.length === 0) return null;
  return matchIn(strong.join(" "), order, entries, spread);
}

/** A roadmap of AI modules from a syllabus. */
export function analyseDeskSyllabus(
  text: string,
  title?: string,
  track?: DeskTrackId,
): SyllabusReading {
  const everything = DESK_COURSES.map((course) => course.id).filter(
    (id) => !track || (isDeskCourseId(id) && DESK_COURSES_INFO[id].tracks.includes(track)),
  );
  const named = mentioned(text, HINTS);
  const courses = [...named, ...everything.filter((id) => !named.includes(id))];
  return {
    ...readUnits(text, title, courses, {
      order: (unit) => {
        const first = mentioned(unit, HINTS);
        return [...first, ...courses.filter((id) => !first.includes(id))];
      },
      match: matchDeskTopic,
    }),
    courses: named,
  };
}
