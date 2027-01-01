import type { CourseId } from "@witness/shared";

/** A skill as adverts and resumes write it, and the course here that teaches it. */
export type MatchSkill = {
  id: string;
  label: string;
  /** Any of these words names it. Longest and most exact first doesn't matter: each is a whole word. */
  words: string[];
  course: CourseId | null;
  /** Skills that are learned together: knowing one helps with the other. */
  near?: string[];
};
const skill = (
  id: string,
  label: string,
  words: string,
  course: CourseId | null,
  near?: string[],
): MatchSkill => ({
  id,
  label,
  words: words.split(",").map((word) => word.trim()),
  course,
  ...(near ? { near } : {}),
});

export const MATCH_SKILLS: readonly MatchSkill[] = [
  // The web
  skill("html", "HTML", "html, html5, semantic html", "html"),
  skill(
    "css",
    "CSS",
    "css, css3, tailwind, tailwindcss, bootstrap, sass, scss, responsive design",
    "css",
  ),
  skill("js", "JavaScript", "javascript, js, es6, typescript, ts, ecmascript", "javascript"),
  skill("react", "React", "react, reactjs, react.js, redux, react native", "react", [
    "angular",
    "vue",
    "next",
  ]),
  skill("next", "Next.js", "next.js, nextjs, next js", "nextjs", ["react"]),
  skill("angular", "Angular", "angular, angularjs, rxjs", "angular", ["react", "vue"]),
  skill("vue", "Vue", "vue, vuejs, vue.js, nuxt", "vue", ["react", "angular"]),
  skill(
    "node",
    "Node.js",
    "node, nodejs, node.js, express, expressjs, express.js, nestjs",
    "node_express",
    ["django", "spring", "fastapi"],
  ),
  skill(
    "spring",
    "Java and Spring Boot",
    "java, spring, spring boot, springboot, hibernate, j2ee",
    "spring_boot",
    ["aspnet", "node"],
  ),
  skill("django", "Django", "django, django rest framework, drf", "django", ["fastapi", "node"]),
  skill("fastapi", "FastAPI", "fastapi, flask", "fastapi", ["django", "node"]),
  skill("aspnet", "C# and ASP.NET", "c#, .net, asp.net, .net core, dotnet, csharp", "aspnet", [
    "spring",
  ]),
  skill("go", "Go", "golang, go language, go programming, go developer", "go"),
  skill(
    "api",
    "REST APIs",
    "rest, rest api, rest apis, restful, graphql, api development, apis, web services",
    "node_express",
  ),
  skill("git", "Git", "git, github, gitlab, bitbucket, version control", "git"),
  // Data stores
  skill(
    "sql",
    "SQL",
    "sql, postgres, postgresql, mysql, mssql, sql server, oracle, rdbms, sqlite",
    "postgresql",
  ),
  skill("mongo", "MongoDB", "mongodb, mongo, nosql, mongoose, dynamodb", "mongodb", ["sql"]),
  // Data and AI
  skill("python", "Python", "python, python3", "python_ml"),
  skill(
    "pandas",
    "pandas and NumPy",
    "pandas, numpy, data wrangling, data cleaning, data analysis",
    "data_analysis",
    ["excel"],
  ),
  skill(
    "excel",
    "Excel",
    "excel, ms excel, spreadsheets, google sheets, pivot tables, vlookup, xlookup",
    "excel",
  ),
  skill(
    "bi",
    "Power BI and dashboards",
    "power bi, powerbi, tableau, looker, dashboards, dashboard, dax",
    "power_bi",
  ),
  skill(
    "viz",
    "Data visualisation",
    "data visualization, data visualisation, matplotlib, seaborn, plotly, charts",
    "data_viz",
    ["bi"],
  ),
  skill(
    "stats",
    "Statistics",
    "statistics, statistical, hypothesis testing, regression analysis, statistical analysis",
    "stats_ml",
  ),
  skill(
    "ab",
    "Product analytics and A/B tests",
    "a/b testing, ab testing, a/b tests, a/b, product analytics, funnel, cohort, experimentation",
    "product_analytics",
  ),
  skill(
    "ml",
    "Machine learning",
    "machine learning, ml, scikit-learn, sklearn, xgboost, lightgbm, supervised learning, predictive modelling, predictive modeling",
    "ml",
  ),
  skill(
    "dl",
    "Deep learning",
    "deep learning, neural network, neural networks, pytorch, tensorflow, keras, cnn, rnn, transformers",
    "dl",
    ["ml"],
  ),
  skill(
    "cv",
    "Computer vision",
    "computer vision, opencv, image processing, object detection, yolo",
    "cv",
    ["dl"],
  ),
  skill(
    "nlp",
    "Language and text",
    "nlp, natural language processing, text classification, spacy, hugging face, huggingface, bert",
    "nlp",
    ["dl", "genai"],
  ),
  skill(
    "genai",
    "LLMs and RAG",
    "llm, llms, generative ai, genai, gen ai, rag, prompt engineering, langchain, llamaindex, openai, vector database, embeddings, fine-tuning",
    "genai",
    ["agents", "nlp"],
  ),
  skill(
    "agents",
    "AI agents",
    "ai agents, agentic, langgraph, crewai, autogen, mcp, tool calling",
    "agents",
    ["genai"],
  ),
  skill(
    "mlops",
    "MLOps",
    "mlops, mlflow, kubeflow, sagemaker, model deployment, model monitoring, feature store",
    "mlops",
    ["docker"],
  ),
  skill("ts", "Forecasting", "time series, forecasting, arima, prophet", "time_series", ["stats"]),
  skill(
    "recsys",
    "Recommendations",
    "recommender, recommender systems, recommendation systems, recommendation engine, personalization, personalisation",
    "recsys",
    ["ml"],
  ),
  skill("rl", "Reinforcement learning", "reinforcement learning, rlhf", "rl", ["ml"]),
  skill(
    "de",
    "Data engineering",
    "data engineering, etl, elt, airflow, spark, pyspark, kafka, data pipeline, data pipelines, data warehouse, snowflake, bigquery, databricks, dbt",
    "data_eng",
    ["sql", "python"],
  ),
  skill(
    "docker",
    "Docker and Kubernetes",
    "docker, kubernetes, k8s, containers, helm",
    "cloud_devops",
    ["cloud"],
  ),
  skill(
    "cloud",
    "Cloud",
    "aws, azure, gcp, google cloud, cloud computing, ec2, s3, lambda, terraform",
    "cloud_devops",
    ["docker"],
  ),
  skill(
    "ci",
    "CI/CD",
    "ci/cd, cicd, github actions, jenkins, gitlab ci, continuous integration, devops",
    "cloud_devops",
    ["git", "docker"],
  ),
  skill(
    "aicode",
    "Coding with AI",
    "copilot, github copilot, cursor, claude code, ai-assisted development, ai coding tools",
    "ai_coding",
    ["genai"],
  ),
  skill(
    "pm",
    "Product sense",
    "product management, product manager, roadmap, user stories, prd, stakeholder management",
    "ai_pm",
  ),
  // Fundamentals
  skill(
    "dsa",
    "Data structures and algorithms",
    "data structures, algorithms, dsa, leetcode, competitive programming, codeforces, codechef, problem solving, problem-solving",
    "dsa_basics",
  ),
  skill(
    "os",
    "Operating systems",
    "operating systems, operating system, multithreading, concurrency, threads, processes",
    "os",
  ),
  skill("linux", "Linux and the shell", "linux, unix, bash, shell scripting, shell", "dev_tools", [
    "os",
  ]),
  skill(
    "cn",
    "Computer networks",
    "computer networks, networking, tcp/ip, tcp, http, dns, socket programming",
    "cn",
  ),
  skill(
    "oop",
    "Object-oriented design",
    "oop, oops, object oriented, object-oriented, object oriented programming, design patterns, solid",
    "oop",
  ),
  skill(
    "dbms",
    "DBMS",
    "dbms, database design, normalization, normalisation, indexing, transactions, acid",
    "dbms",
    ["sql"],
  ),
  skill(
    "design",
    "System design",
    "system design, scalable, scalability, distributed systems, microservices, high availability, load balancing, caching, redis, high-level design, low-level design, hld, lld",
    "sys_design",
  ),
  skill("cpp", "C++", "c++, cpp, stl, modern c++", "hft_cpp"),
  skill(
    "lowlat",
    "Low latency",
    "low latency, low-latency, lock-free, performance engineering, kernel bypass",
    "hft_lowlat",
    ["cpp", "os"],
  ),
  skill(
    "prob",
    "Probability",
    "probability, stochastic, brain teasers, quantitative, quantitative aptitude",
    "hft_prob",
    ["stats"],
  ),
  skill(
    "markets",
    "Markets and trading",
    "trading, equities, derivatives, futures, market making, order book, market microstructure, capital markets",
    "hft_markets",
  ),
  skill(
    "options",
    "Options",
    "options pricing, options trading, black-scholes, volatility, greeks",
    "hft_options",
    ["markets", "prob"],
  ),
  // Nothing here teaches these as a course; the mock interviews practise them.
  skill(
    "testing",
    "Testing",
    "unit testing, unit tests, jest, pytest, junit, selenium, cypress, playwright, test cases, tdd",
    null,
    ["git"],
  ),
  skill(
    "talk",
    "Communication",
    "communication skills, communication, presentation skills, verbal and written",
    null,
  ),
  skill(
    "team",
    "Teamwork",
    "teamwork, team player, collaborate, collaboration, cross-functional, leadership",
    null,
  ),
];
