import { readCustomRoadmap } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { analyseDeskSyllabus, isDeskModuleId, matchDeskTopic } from "./syllabus.js";

const SYLLABUS = `Machine Learning (CS-601)
Unit 1: Introduction to machine learning, types of learning, linear regression, gradient descent
Unit 2: Decision trees, random forest, support vector machines, k-nearest neighbour, naive bayes
Unit 3: K-means clustering, hierarchical clustering, principal component analysis
Unit 4: Perceptron, backpropagation, convolutional neural networks, LSTM
Unit 5: Confusion matrix, ROC curve, cross validation, quantum annealing
Experiment 6: Build a RAG chatbot with LangChain; tool calling with MCP`;

const ids = (index: number) => analyseDeskSyllabus(SYLLABUS).roadmap.steps[index]?.moduleIds ?? [];

describe("reading an AI/ML syllabus", () => {
  it("matches each unit to the modules that teach it", () => {
    expect(ids(0)).toEqual(expect.arrayContaining(["ai-ml-1", "ai-ml-2"]));
    expect(ids(1)).toEqual(expect.arrayContaining(["ai-ml-6", "ai-ml-7", "ai-ml-12"]));
    expect(ids(2)).toEqual(expect.arrayContaining(["ai-ml-8", "ai-mth-5"]));
    expect(ids(3)).toEqual(expect.arrayContaining(["ai-dl-1", "ai-dl-3", "ai-dl-7", "ai-dl-8"]));
    expect(ids(4)).toEqual(["ai-ml-4"]);
    expect(ids(5)).toContain("ai-agt-2");
  });

  it("keeps what Witness doesn't teach, and names the roadmap", () => {
    const { roadmap, topics, matched } = analyseDeskSyllabus(SYLLABUS);
    expect(roadmap.title).toBe("Machine Learning (CS-601)");
    expect(roadmap.steps[4]?.missing).toEqual(["quantum annealing"]);
    expect(topics - matched).toBe(1);
    expect(readCustomRoadmap(roadmap, isDeskModuleId).ok).toBe(true);
  });

  it("matches textbook names", () => {
    const all = analyseDeskSyllabus(SYLLABUS).courses;
    expect(matchDeskTopic("Viterbi algorithm", ["nlp", ...all])).toBe("ai-nlp-5");
    expect(matchDeskTopic("MapReduce", ["data_eng"])).toBe("ai-de-7");
    expect(matchDeskTopic("learning models", all)).toBeNull();
  });
});
