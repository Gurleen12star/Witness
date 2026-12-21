import type { LabId } from "@witness/shared";
import type { ComponentType } from "react";
import {
  BiasVarianceLab,
  KmeansLab,
  KnnLab,
  LogisticLab,
  PcaLab,
  RegularizationLab,
} from "./models";
import { AttentionLab, ConvolutionLab, NeuronLab, SoftmaxLab } from "./deep";
import {
  DerivativeLab,
  DotProductLab,
  GradientDescentLab,
  MatrixTransformLab,
  VectorsLab,
} from "./maths";
import { BayesLab, CentralLimitLab, DistributionLab, LinearFitLab, ThresholdLab } from "./stats";

/** Every lab the website draws, by the id content names it with. */
export const LABS: Record<LabId, { title: string; view: ComponentType }> = {
  vectors: { title: "Adding vectors", view: VectorsLab },
  "matrix-transform": { title: "A matrix moves the plane", view: MatrixTransformLab },
  "dot-product": { title: "The dot product as a shadow", view: DotProductLab },
  derivative: { title: "From secant to tangent", view: DerivativeLab },
  "gradient-descent": { title: "Gradient descent", view: GradientDescentLab },
  "linear-fit": { title: "Fitting a line", view: LinearFitLab },
  distribution: { title: "The normal distribution", view: DistributionLab },
  "central-limit": { title: "The central limit theorem", view: CentralLimitLab },
  bayes: { title: "Bayes on 1,000 people", view: BayesLab },
  "bias-variance": { title: "Underfitting and overfitting", view: BiasVarianceLab },
  logistic: { title: "Logistic regression", view: LogisticLab },
  knn: { title: "k-nearest neighbours", view: KnnLab },
  kmeans: { title: "k-means, step by step", view: KmeansLab },
  pca: { title: "Principal components", view: PcaLab },
  regularization: { title: "Ridge regularisation", view: RegularizationLab },
  threshold: { title: "Thresholds, precision and recall", view: ThresholdLab },
  neuron: { title: "One neuron", view: NeuronLab },
  softmax: { title: "Softmax and temperature", view: SoftmaxLab },
  attention: { title: "Attention for one word", view: AttentionLab },
  convolution: { title: "A convolution kernel", view: ConvolutionLab },
};
