import type { LabId } from "@witness/shared";
import { lazy, type ComponentType, type LazyExoticComponent } from "react";

/**
 * Every lab the website draws, by the id content names it with. Each file of labs is its own
 * download, fetched when a lesson or a Lab module first shows one of them.
 */
const files = {
  maths: () => import("./maths"),
  stats: () => import("./stats"),
  models: () => import("./models"),
  deep: () => import("./deep"),
  learning: () => import("./learning"),
  networks: () => import("./networks"),
  language: () => import("./language"),
  agents: () => import("./agents"),
  production: () => import("./production"),
  curves: () => import("./curves"),
};

const from = <M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M) =>
  lazy(async () => ({ default: (await load())[name] as ComponentType }));

type Entry = { title: string; view: LazyExoticComponent<ComponentType> };

export const LABS: Record<LabId, Entry> = {
  vectors: { title: "Adding Vectors", view: from(files.maths, "VectorsLab") },
  "matrix-transform": {
    title: "A Matrix Moves the Plane",
    view: from(files.maths, "MatrixTransformLab"),
  },
  "dot-product": { title: "The Dot Product as a Shadow", view: from(files.maths, "DotProductLab") },
  derivative: { title: "From Secant to Tangent", view: from(files.maths, "DerivativeLab") },
  "gradient-descent": { title: "Gradient Descent", view: from(files.maths, "GradientDescentLab") },
  "linear-fit": { title: "Fitting a Line", view: from(files.stats, "LinearFitLab") },
  distribution: { title: "The Normal Distribution", view: from(files.stats, "DistributionLab") },
  "central-limit": {
    title: "The Central Limit Theorem",
    view: from(files.stats, "CentralLimitLab"),
  },
  bayes: { title: "Bayes on 1,000 People", view: from(files.stats, "BayesLab") },
  threshold: { title: "Thresholds, Precision and Recall", view: from(files.stats, "ThresholdLab") },
  "bias-variance": {
    title: "Underfitting and Overfitting",
    view: from(files.models, "BiasVarianceLab"),
  },
  logistic: { title: "Logistic Regression", view: from(files.models, "LogisticLab") },
  knn: { title: "k-Nearest Neighbours", view: from(files.models, "KnnLab") },
  kmeans: { title: "k-Means, Step by Step", view: from(files.models, "KmeansLab") },
  pca: { title: "Principal Components", view: from(files.models, "PcaLab") },
  regularization: { title: "Ridge Regularisation", view: from(files.models, "RegularizationLab") },
  neuron: { title: "One Neuron", view: from(files.deep, "NeuronLab") },
  softmax: { title: "Softmax and Temperature", view: from(files.deep, "SoftmaxLab") },
  attention: { title: "Attention for One Word", view: from(files.deep, "AttentionLab") },
  convolution: { title: "A Convolution Kernel", view: from(files.deep, "ConvolutionLab") },
  "momentum-race": {
    title: "Three Optimisers Race",
    view: from(files.learning, "MomentumRaceLab"),
  },
  "descent-3d": { title: "Rolling Down a Hill", view: from(files.learning, "Descent3dLab") },
  "tree-split": { title: "A Decision Tree Grows", view: from(files.learning, "TreeSplitLab") },
  "random-forest": { title: "A Forest Votes", view: from(files.learning, "RandomForestLab") },
  boosting: { title: "Boosting Fixes Mistakes", view: from(files.learning, "BoostingLab") },
  "svm-margin": { title: "The Widest Street", view: from(files.learning, "SvmMarginLab") },
  "loop-trace": { title: "Follow the Loop", view: from(files.learning, "LoopTraceLab") },
  "forward-pass": {
    title: "Numbers Through a Network",
    view: from(files.networks, "ForwardPassLab"),
  },
  backprop: { title: "Blame Walks Backwards", view: from(files.networks, "BackpropLab") },
  "vanishing-gradient": {
    title: "The Vanishing Gradient",
    view: from(files.networks, "VanishingGradientLab"),
  },
  dropout: { title: "Dropout", view: from(files.networks, "DropoutLab") },
  "batch-norm": { title: "Batch Normalisation", view: from(files.networks, "BatchNormLab") },
  lora: { title: "LoRA Fine-Tuning", view: from(files.networks, "LoraLab") },
  preferences: { title: "Learning From Preferences", view: from(files.networks, "PreferencesLab") },
  quantization: { title: "Quantisation", view: from(files.networks, "QuantizationLab") },
  "mixture-of-experts": {
    title: "Mixture of Experts",
    view: from(files.networks, "MixtureOfExpertsLab"),
  },
  autoencoder: { title: "Autoencoder", view: from(files.networks, "AutoencoderLab") },
  diffusion: { title: "Diffusion", view: from(files.networks, "DiffusionLab") },
  "vit-patches": {
    title: "Vision Transformer Patches",
    view: from(files.networks, "VitPatchesLab"),
  },
  tokenizer: { title: "Letters Become Tokens", view: from(files.language, "TokenizerLab") },
  embeddings: { title: "A Map of Words", view: from(files.language, "EmbeddingsLab") },
  "attention-matrix": {
    title: "The Attention Table",
    view: from(files.language, "AttentionMatrixLab"),
  },
  "transformer-block": {
    title: "Inside a Transformer Block",
    view: from(files.language, "TransformerBlockLab"),
  },
  sampling: { title: "Choosing the Next Word", view: from(files.language, "SamplingLab") },
  "kv-cache": { title: "The KV Cache", view: from(files.language, "KvCacheLab") },
  chunking: { title: "Cutting a Document", view: from(files.language, "ChunkingLab") },
  "vector-search": { title: "Vector Search", view: from(files.language, "VectorSearchLab") },
  rerank: { title: "Reranking", view: from(files.language, "RerankLab") },
  "agent-loop": { title: "The Agent Loop", view: from(files.agents, "AgentLoopLab") },
  "agent-memory": { title: "Agent Memory", view: from(files.agents, "AgentMemoryLab") },
  mcp: { title: "MCP: Apps Meet Tools", view: from(files.agents, "McpLab") },
  "multi-agent": { title: "One Agent or a Team", view: from(files.agents, "MultiAgentLab") },
  bandit: { title: "Which Chai Stall?", view: from(files.agents, "BanditLab") },
  "q-learning": { title: "A Robot Learns a Maze", view: from(files.agents, "QLearningLab") },
  "policy-gradient": { title: "Learning to Aim", view: from(files.agents, "PolicyGradientLab") },
  "matrix-factorization": {
    title: "Filling the Ratings Table",
    view: from(files.agents, "MatrixFactorizationLab"),
  },
  backtest: { title: "Testing a Forecast", view: from(files.agents, "BacktestLab") },
  "data-leakage": { title: "Data Leakage", view: from(files.production, "DataLeakageLab") },
  "ci-pipeline": { title: "From Push to Release", view: from(files.production, "CiPipelineLab") },
  autoscaling: { title: "Autoscaling", view: from(files.production, "AutoscalingLab") },
  "feature-store": { title: "The Feature Store", view: from(files.production, "FeatureStoreLab") },
  drift: { title: "Data Drift", view: from(files.production, "DriftLab") },
  "ab-test": { title: "An A/B Test", view: from(files.production, "AbTestLab") },
  canary: { title: "A Canary Release", view: from(files.production, "CanaryLab") },
  "gpu-memory": { title: "Will It Fit on the GPU?", view: from(files.production, "GpuMemoryLab") },
  batching: { title: "Continuous Batching", view: from(files.production, "BatchingLab") },
  growth: { title: "Growth That Multiplies", view: from(files.curves, "GrowthLab") },
  "log-scale": { title: "What a Logarithm Counts", view: from(files.curves, "LogScaleLab") },
  "expected-value": {
    title: "Is This Game Worth It?",
    view: from(files.curves, "ExpectedValueLab"),
  },
  poisson: { title: "Busy Minutes and Quiet Ones", view: from(files.curves, "PoissonLab") },
  correlation: { title: "Moving Together", view: from(files.curves, "CorrelationLab") },
  "confidence-interval": {
    title: "Give or Take",
    view: from(files.curves, "ConfidenceIntervalLab"),
  },
  "p-value": { title: "Could It Be Chance?", view: from(files.curves, "PValueLab") },
  entropy: { title: "How Surprising Is a Coin?", view: from(files.curves, "EntropyLab") },
  "cross-entropy": {
    title: "The Price of Being Sure",
    view: from(files.curves, "CrossEntropyLab"),
  },
  "kl-divergence": {
    title: "How Wrong Is a Guess About Chances?",
    view: from(files.curves, "KlDivergenceLab"),
  },
  "learning-curve": {
    title: "More Data or a Larger Model?",
    view: from(files.curves, "LearningCurveLab"),
  },
  "lr-schedule": { title: "Warm Up, Then Slow Down", view: from(files.curves, "LrScheduleLab") },
  "class-imbalance": {
    title: "When Bad Ones Are Rare",
    view: from(files.curves, "ClassImbalanceLab"),
  },
  calibration: { title: "Does 90% Mean 90%?", view: from(files.curves, "CalibrationLab") },
  "expected-cost": { title: "Draw the Line by Price", view: from(files.curves, "ExpectedCostLab") },
  activations: { title: "What a Neuron Lets Through", view: from(files.curves, "ActivationsLab") },
  "weight-init": {
    title: "A Signal Through Fifty Layers",
    view: from(files.curves, "WeightInitLab"),
  },
  "gradient-clipping": {
    title: "Shorten the Wild Steps",
    view: from(files.curves, "GradientClippingLab"),
  },
  "conv-size": { title: "What Size Comes Out?", view: from(files.curves, "ConvSizeLab") },
  "positional-encoding": {
    title: "Where Is This Word?",
    view: from(files.curves, "PositionalEncodingLab"),
  },
  perplexity: {
    title: "How Many Words Was It Torn Between?",
    view: from(files.curves, "PerplexityLab"),
  },
  "context-cost": {
    title: "Why Long Chats Get Expensive",
    view: from(files.curves, "ContextCostLab"),
  },
  "speculative-decoding": {
    title: "Guess Ahead, Check at Once",
    view: from(files.curves, "SpeculativeDecodingLab"),
  },
  "scaling-law": {
    title: "What Ten Times the Computing Buys",
    view: from(files.curves, "ScalingLawLab"),
  },
  "queue-wait": { title: "Why 95% Busy Is Too Busy", view: from(files.curves, "QueueWaitLab") },
  "cache-hit": { title: "The Average That Hides People", view: from(files.curves, "CacheHitLab") },
  "error-budget": { title: "How Much May Break?", view: from(files.curves, "ErrorBudgetLab") },
  "model-routing": { title: "Small Model First", view: from(files.curves, "ModelRoutingLab") },
};
