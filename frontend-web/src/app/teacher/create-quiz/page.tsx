"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "../../../components/DashboardLayout";
import { api } from "../../../lib/api";

interface Question {
  title: string;
  type: 'MULTIPLE_CHOICE' | 'CHECKBOX' | 'TEXT';
  options: string[];
  correctAnswer: string;
  points: number;
}

interface ClassItem {
  id: string;
  name: string;
  grade_level: string;
  term: string;
}

export default function CreateQuizPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [questions, setQuestions] = useState<Question[]>([
    {
      title: "What is the result of 15 * 4?",
      type: "MULTIPLE_CHOICE",
      options: ["45", "50", "60", "75"],
      correctAnswer: "60",
      points: 25,
    },
    {
      title: "Select all prime numbers below 10:",
      type: "CHECKBOX",
      options: ["2", "3", "4", "5", "9"],
      correctAnswer: "2, 3, 5",
      points: 25,
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [createdQuizUrls, setCreatedQuizUrls] = useState<{ editUrl?: string; responderUrl?: string }>({});

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      const data = await api.get("/classes");
      setClasses(data || []);
      if (data && data.length > 0) {
        setSelectedClassId(data[0].id);
      }
    } catch (err: any) {
      console.warn("Could not fetch classes, using default fallback mock class.");
      setClasses([
        { id: "mock-class-1", name: "AP Calculus BC", grade_level: "Grade 12", term: "Fall 2026" },
        { id: "mock-class-2", name: "Introduction to Physics", grade_level: "Grade 11", term: "Fall 2026" },
      ]);
      setSelectedClassId("mock-class-1");
    }
  };

  const handleAddQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        title: "",
        type: "MULTIPLE_CHOICE",
        options: ["Option 1", "Option 2"],
        correctAnswer: "Option 1",
        points: 10,
      },
    ]);
  };

  const handleRemoveQuestion = (index: number) => {
    setQuestions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleQuestionChange = (index: number, field: keyof Question, value: any) => {
    setQuestions((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddOption = (qIndex: number) => {
    setQuestions((prev) => {
      const updated = [...prev];
      const newOption = `Option ${updated[qIndex].options.length + 1}`;
      updated[qIndex].options.push(newOption);
      return updated;
    });
  };

  const handleOptionChange = (qIndex: number, optIndex: number, value: string) => {
    setQuestions((prev) => {
      const updated = [...prev];
      updated[qIndex].options[optIndex] = value;
      return updated;
    });
  };

  const handleRemoveOption = (qIndex: number, optIndex: number) => {
    setQuestions((prev) => {
      const updated = [...prev];
      updated[qIndex].options = updated[qIndex].options.filter((_, idx) => idx !== optIndex);
      return updated;
    });
  };

  const totalPoints = questions.reduce((acc, q) => acc + (Number(q.points) || 0), 0);

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !selectedClassId || questions.length === 0) {
      setErrorMsg("Please fill out the quiz title, select a class, and include at least one question.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await api.post("/google-forms/create-quiz", {
        classId: selectedClassId,
        title,
        description,
        totalPoints,
        dueDate: dueDate || undefined,
        questions,
      });

      if (res.success && res.quiz) {
        setSuccessMsg(`Quiz "${res.quiz.title}" successfully created and generated via Google Forms API!`);
        setCreatedQuizUrls({
          editUrl: res.quiz.google_form_url,
          responderUrl: res.quiz.google_responder_url,
        });
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create Google Forms quiz.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout role="teacher" title="Create Quiz & Test">
      <div className="max-w-4xl mx-auto space-y-8 pb-12">
        {/* Header Banner */}
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between border border-emerald-500/20 bg-emerald-950/20">
          <div>
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-semibold text-xs rounded-full uppercase tracking-wider">
                Google Forms API Integrated
              </span>
              <span className="text-xs text-gray-400">Deep Test & Quiz Creator</span>
            </div>
            <h1 className="text-3xl font-bold text-white mt-2">Create Quiz & Test (Google Forms)</h1>
            <p className="text-sm text-gray-300 mt-1">
              Build auto-graded quizzes in OminiSchools that automatically provision Google Forms, attach to Google Classroom coursework, and track student scores.
            </p>
          </div>
        </div>

        {successMsg && (
          <div className="p-6 rounded-xl bg-emerald-900/40 border border-emerald-500/40 text-emerald-200 space-y-3">
            <div className="font-semibold text-lg flex items-center gap-2">
              <span>✅</span> {successMsg}
            </div>
            {createdQuizUrls.responderUrl && (
              <div className="flex flex-wrap gap-4 pt-2">
                <a
                  href={createdQuizUrls.responderUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm rounded-lg transition-all shadow-lg flex items-center gap-2"
                >
                  <span>📝</span> Preview Student Form
                </a>
                {createdQuizUrls.editUrl && (
                  <a
                    href={createdQuizUrls.editUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-200 font-medium text-sm rounded-lg border border-gray-600 transition-all flex items-center gap-2"
                  >
                    <span>✏️</span> Edit in Google Forms
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-900/40 border border-rose-500/40 text-rose-200 text-sm">
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmitQuiz} className="space-y-6">
          {/* Section 1: Quiz Details */}
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <h2 className="text-xl font-bold text-white mb-4 border-b border-gray-800 pb-2">
              1. General Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 uppercase mb-1">Target Class</label>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg p-3 focus:outline-none focus:border-emerald-500"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} ({cls.grade_level})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 uppercase mb-1">Due Date</label>
                <input
                  type="datetime-local"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg p-3 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 uppercase mb-1">Quiz Title</label>
              <input
                type="text"
                placeholder="e.g. Mid-Term Physics & Acceleration Test"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg p-3 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 uppercase mb-1">Instructions / Description</label>
              <textarea
                placeholder="Provide directions for students taking this test..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg p-3 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-900/60 rounded-xl border border-gray-800">
              <span className="text-sm text-gray-300 font-medium">Calculated Total Points:</span>
              <span className="text-xl font-bold text-emerald-400">{totalPoints} Points</span>
            </div>
          </div>

          {/* Section 2: Questions Builder */}
          <div className="glass-card p-6 rounded-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h2 className="text-xl font-bold text-white">2. Quiz Questions Builder</h2>
              <button
                type="button"
                onClick={handleAddQuestion}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1 shadow-md"
              >
                <span>+</span> Add Question
              </button>
            </div>

            {questions.map((q, qIndex) => (
              <div key={qIndex} className="p-5 rounded-xl bg-gray-900/80 border border-gray-800 space-y-4 relative">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    Question #{qIndex + 1}
                  </span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(qIndex)}
                      className="text-xs text-rose-400 hover:text-rose-300 font-medium"
                    >
                      Delete
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-400 mb-1">Question Prompt</label>
                    <input
                      type="text"
                      value={q.title}
                      onChange={(e) => handleQuestionChange(qIndex, "title", e.target.value)}
                      placeholder="Type your question here..."
                      className="w-full bg-gray-950 border border-gray-700 text-white rounded-lg p-2.5 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Question Type</label>
                    <select
                      value={q.type}
                      onChange={(e) => handleQuestionChange(qIndex, "type", e.target.value as any)}
                      className="w-full bg-gray-950 border border-gray-700 text-white rounded-lg p-2.5 text-sm focus:outline-none focus:border-emerald-500"
                    >
                      <option value="MULTIPLE_CHOICE">Multiple Choice</option>
                      <option value="CHECKBOX">Checkboxes</option>
                      <option value="TEXT">Short Answer / Text</option>
                    </select>
                  </div>
                </div>

                {/* Answer Options if MC or Checkbox */}
                {q.type !== "TEXT" && (
                  <div className="space-y-2 pt-2">
                    <label className="block text-xs font-medium text-gray-400">Answer Options & Correct Key</label>
                    {q.options.map((opt, optIndex) => (
                      <div key={optIndex} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct-${qIndex}`}
                          checked={q.correctAnswer === opt}
                          onChange={() => handleQuestionChange(qIndex, "correctAnswer", opt)}
                          title="Mark as correct answer"
                        />
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => handleOptionChange(qIndex, optIndex, e.target.value)}
                          className="flex-1 bg-gray-950 border border-gray-700 text-white rounded-lg p-2 text-xs focus:outline-none focus:border-emerald-500"
                        />
                        {q.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveOption(qIndex, optIndex)}
                            className="text-xs text-gray-500 hover:text-rose-400 px-1"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleAddOption(qIndex)}
                      className="text-xs text-emerald-400 hover:text-emerald-300 font-medium pt-1 block"
                    >
                      + Add Option
                    </button>
                  </div>
                )}

                <div className="w-32 pt-2">
                  <label className="block text-xs font-medium text-gray-400 mb-1">Points</label>
                  <input
                    type="number"
                    min={1}
                    value={q.points}
                    onChange={(e) => handleQuestionChange(qIndex, "points", Number(e.target.value))}
                    className="w-full bg-gray-950 border border-gray-700 text-white rounded-lg p-2 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Submit Action */}
          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-base rounded-xl transition-all shadow-xl disabled:opacity-50 flex items-center gap-3"
            >
              {loading ? (
                <>
                  <span className="animate-spin">⏳</span> Generating Google Form & Classroom Coursework...
                </>
              ) : (
                <>
                  <span>🚀</span> Generate Google Form Quiz
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
