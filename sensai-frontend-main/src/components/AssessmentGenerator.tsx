"use client";

import { useState } from "react";
import { generateAssessment, evaluateAnswer } from "@/lib/api";

interface SelectedAnswer {
  questionId: string;
  selectedOption: string;
  feedback?: any;
  isEvaluating?: boolean;
}

export default function AssessmentGenerator() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Map<string, SelectedAnswer>>(new Map());

  const handleGenerate = async () => {
    if (!input.trim()) {
      setError("Please enter a JD");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setSelectedAnswers(new Map());

    try {
      const res = await generateAssessment({
        input,
        source_type: "JD",
        difficulty: "medium",
      });
      setResult(res);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to generate assessment";
      setError(errorMessage);
      console.error("Assessment generation error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerClick = async (item: any, selectedOption: string) => {
    const questionId = item.id;
    const currentSelection = selectedAnswers.get(questionId);

    // If already evaluating, don't allow clicking
    if (currentSelection?.isEvaluating) return;

    // Update UI to show evaluating state
    const newSelectedAnswers = new Map(selectedAnswers);
    newSelectedAnswers.set(questionId, {
      questionId,
      selectedOption,
      isEvaluating: true,
    });
    setSelectedAnswers(newSelectedAnswers);

    try {
      // Call LLM evaluation endpoint
      const feedback = await evaluateAnswer({
        question: item.question,
        correct_answer: item.answer,
        user_answer: selectedOption,
        question_type: "multiple_choice",
      });

      // Update with feedback
      newSelectedAnswers.set(questionId, {
        questionId,
        selectedOption,
        feedback,
        isEvaluating: false,
      });
      setSelectedAnswers(newSelectedAnswers);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to evaluate answer";
      newSelectedAnswers.set(questionId, {
        questionId,
        selectedOption,
        feedback: { error: errorMessage },
        isEvaluating: false,
      });
      setSelectedAnswers(newSelectedAnswers);
      console.error("Answer evaluation error:", err);
    }
  };

  return (
    <div className="space-y-4">
      <textarea
        className="w-full border border-gray-300 dark:border-gray-700 p-3 rounded-lg bg-white dark:bg-[#1a1a1a] text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder="Paste JD or job description..."
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={5}
        disabled={loading}
      />

      <button
        onClick={handleGenerate}
        disabled={loading || !input.trim()}
        className={`w-full px-6 py-3 rounded-lg font-semibold transition-all ${
          loading || !input.trim()
            ? "bg-gray-400 text-gray-200 cursor-not-allowed"
            : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer active:bg-blue-800"
        }`}
      >
        {loading ? "Generating..." : "Generate Assessment"}
      </button>

      {error && (
        <div className="bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-gray-50 dark:bg-[#111111] border border-gray-300 dark:border-gray-700 rounded-lg overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
            <h3 className="text-2xl font-bold mb-2">Assessment Generated Successfully</h3>
            <div className="flex gap-6 text-sm">
              <div>
                <span className="opacity-80">Source:</span>
                <span className="ml-2 font-semibold">{result.meta?.source_type || "JD"}</span>
              </div>
              <div>
                <span className="opacity-80">Difficulty:</span>
                <span className="ml-2 font-semibold">{result.meta?.difficulty || "medium"}</span>
              </div>
              <div>
                <span className="opacity-80">Questions:</span>
                <span className="ml-2 font-semibold">{result.items?.length || 0}</span>
              </div>
            </div>
          </div>

          {/* Skills */}
          {result.skills && result.skills.length > 0 && (
            <div className="p-6 border-b border-gray-300 dark:border-gray-700">
              <h4 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">
                Identified Skills
              </h4>
              <div className="flex flex-wrap gap-2">
                {result.skills.map((skill: string, idx: number) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full text-sm font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Questions - Interactive */}
          {result.items && result.items.length > 0 && (
            <div className="p-6">
              <h4 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
                📝 Try Answering the Questions
              </h4>
              <div className="space-y-4">
                {result.items.map((item: any, idx: number) => {
                  const selection = selectedAnswers.get(item.id);
                  const feedback = selection?.feedback;

                  return (
                    <div
                      key={item.id || idx}
                      className="bg-white dark:bg-[#1a1a1a] border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <span className="inline-block px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-300 rounded text-sm font-semibold">
                          Q{idx + 1}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          ID: {item.id}
                        </span>
                      </div>

                      {item.question && (
                        <div className="mb-3">
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Question:
                          </p>
                          <p className="text-gray-900 dark:text-gray-100">
                            {item.question}
                          </p>
                        </div>
                      )}

                      {/* Interactive Options */}
                      {item.options && (
                        <div className="mb-4 space-y-2">
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Choose an answer:
                          </p>
                          {item.options.map((option: any, optIdx: number) => {
                            const isSelected = selection?.selectedOption === option;
                            const isWrong = isSelected && feedback && !feedback.is_correct;
                            const isCorrect = isSelected && feedback && feedback.is_correct;

                            return (
                              <button
                                key={optIdx}
                                onClick={() => handleAnswerClick(item, option)}
                                disabled={selection?.isEvaluating}
                                className={`w-full text-left p-3 rounded border-2 transition-all ${
                                  selection?.isEvaluating
                                    ? "opacity-50 cursor-not-allowed"
                                    : "cursor-pointer hover:border-blue-500"
                                } ${
                                  isCorrect
                                    ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                                    : isWrong
                                    ? "border-red-500 bg-red-50 dark:bg-red-900/20"
                                    : isSelected
                                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                                    : "border-gray-300 dark:border-gray-600"
                                }`}
                              >
                                <div className="text-sm text-gray-700 dark:text-gray-300">
                                  {String.fromCharCode(65 + optIdx)}) {option}
                                </div>
                                {selection?.isEvaluating && (
                                  <div className="text-xs text-gray-500 mt-1">
                                    Evaluating...
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Evaluation Feedback */}
                      {feedback && !feedback.isEvaluating && (
                        <div
                          className={`mt-4 p-4 rounded-lg border-l-4 ${
                            feedback.is_correct
                              ? "bg-green-50 dark:bg-green-900/20 border-green-500"
                              : "bg-red-50 dark:bg-red-900/20 border-red-500"
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-lg">
                              {feedback.is_correct ? "✅" : "❌"}
                            </span>
                            <span
                              className={`font-bold ${
                                feedback.is_correct
                                  ? "text-green-800 dark:text-green-200"
                                  : "text-red-800 dark:text-red-200"
                              }`}
                            >
                              Score: {feedback.score}/100
                            </span>
                          </div>

                          {/* Feedback */}
                          <div className="mb-2">
                            <p
                              className={`text-sm font-medium ${
                                feedback.is_correct
                                  ? "text-green-800 dark:text-green-300"
                                  : "text-red-800 dark:text-red-300"
                              }`}
                            >
                              {feedback.feedback}
                            </p>
                          </div>

                          {/* Explanation */}
                          <div className="bg-white/50 dark:bg-black/30 p-2 rounded text-xs text-gray-700 dark:text-gray-300">
                            <p className="font-medium mb-1">Explanation:</p>
                            <p>{feedback.explanation}</p>
                          </div>

                          {/* Show correct answer if wrong */}
                          {!feedback.is_correct && item.answer && (
                            <div className="mt-3 p-2 bg-green-100 dark:bg-green-900/30 rounded border border-green-300 dark:border-green-700">
                              <p className="text-xs font-medium text-green-800 dark:text-green-300 mb-1">
                                Correct Answer:
                              </p>
                              <p className="text-sm text-green-900 dark:text-green-200">
                                {item.answer}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Validation Stats */}
          {result.validation && (
            <div className="p-6 border-t border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-[#0a0a0a]">
              <h4 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">
                Validation
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(result.validation).map(([key, value]: [string, any]) => (
                  <div
                    key={key}
                    className="bg-white dark:bg-[#1a1a1a] p-3 rounded border border-gray-200 dark:border-gray-700"
                  >
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                      {key.replace(/_/g, " ").toUpperCase()}
                    </p>
                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                      {typeof value === "object" ? JSON.stringify(value) : String(value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Raw JSON Toggle */}
          <details className="border-t border-gray-300 dark:border-gray-700">
            <summary className="px-6 py-3 cursor-pointer font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1a1a1a]">
              📋 View Raw JSON
            </summary>
            <div className="p-4 bg-gray-900 text-gray-100 overflow-auto max-h-96">
              <pre className="text-xs font-mono">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          </details>
        </div>
      )}
    </div>
  );
}