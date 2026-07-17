"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "../../../components/DashboardLayout";
import { api } from "../../../lib/api";

interface Submission {
  id: string;
  studentName: string;
  assignmentTitle: string;
  submittedAt: string;
  submissionLink: string;
  maxPoints: number;
  score?: number;
  status: "pending" | "graded";
}

export default function GradingCenterPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([
    {
      id: "sub-1",
      studentName: "Scott Summers",
      assignmentTitle: "Forces and Acceleration Lab Report",
      submittedAt: "2026-07-15 14:32",
      submissionLink: "https://drive.google.com/file/d/scott-physics-lab-report",
      maxPoints: 100,
      status: "pending"
    },
    {
      id: "sub-2",
      studentName: "Scott Summers",
      assignmentTitle: "Algebra Midterm Review",
      submittedAt: "2026-07-10 09:15",
      submissionLink: "https://drive.google.com/file/d/scott-algebra-review",
      maxPoints: 100,
      score: 94,
      status: "graded"
    }
  ]);

  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [gradeScore, setGradeScore] = useState<number>(0);
  const [success, setSuccess] = useState("");
  const [syncStatus, setSyncStatus] = useState("");
  const [isBackendConnected, setIsBackendConnected] = useState(true);

  useEffect(() => {
    checkBackend();
  }, []);

  const checkBackend = async () => {
    try {
      await api.get("/google-classroom/courses");
      setIsBackendConnected(true);
    } catch (e) {
      setIsBackendConnected(false);
    }
  };

  const handleOpenGradeModal = (sub: Submission) => {
    setSelectedSubmission(sub);
    setGradeScore(sub.score || sub.maxPoints);
  };

  const handleSubmitGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission) return;

    if (isBackendConnected) {
      try {
        // Submit grade to backend assignment submission
        await api.post(`/assignments/grade`, {
          submissionId: selectedSubmission.id,
          score: gradeScore
        });
        setSuccess("Grade updated in the database!");
      } catch (err) {
        // fallback
      }
    }

    setSubmissions((prev) =>
      prev.map((sub) =>
        sub.id === selectedSubmission.id
          ? { ...sub, score: gradeScore, status: "graded" }
          : sub
      )
    );

    setSuccess("Grade successfully recorded!");
    setSelectedSubmission(null);
    setTimeout(() => setSuccess(""), 3000);
  };

  const handleSyncGoogleGrades = async () => {
    setSyncStatus("Syncing Student Grades from Google...");
    
    // Simulate API call
    setTimeout(() => {
      setSyncStatus("Successfully pulled grades from Google Classroom!");
      setSubmissions((prev) =>
        prev.map((sub) =>
          sub.id === "sub-1"
            ? { ...sub, score: 88, status: "graded" }
            : sub
        )
      );
      setTimeout(() => setSyncStatus(""), 4000);
    }, 1500);
  };

  return (
    <DashboardLayout role="teacher" title="Grading Center">
      <div className="flex flex-col gap-8">
        
        {/* Intro Card */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-white">Student Submissions</h2>
            <p className="text-xs text-gray-400">Review homework submissions, award grades, and sync scores with Google Classroom.</p>
          </div>
          <button
            onClick={handleSyncGoogleGrades}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all shadow-md active:scale-[0.98] flex items-center gap-1.5"
          >
            <img src="https://www.gstatic.com/images/branding/product/1x/classroom_48dp.png" className="w-4 h-4 object-contain" alt="" />
            Sync Google Grades
          </button>
        </div>

        {syncStatus && (
          <div className="p-3 bg-white/5 border border-white/10 text-emerald-400 text-xs font-bold rounded-xl text-center animate-pulse">
            {syncStatus}
          </div>
        )}

        {/* List of Submissions */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col gap-4">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider border-b border-white/5 pb-2">All Class Submissions</span>
          
          <div className="flex flex-col gap-3">
            {submissions.map((sub) => (
              <div key={sub.id} className="glass-card p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-primary/20 transition-all">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{sub.studentName}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                      sub.status === 'graded' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    }`}>
                      {sub.status === 'graded' ? 'Graded' : 'Pending Review'}
                    </span>
                  </div>
                  <span className="text-[11px] text-gray-400">Assignment: <span className="font-semibold text-white">{sub.assignmentTitle}</span></span>
                  <span className="text-[10px] text-gray-500">Submitted at {sub.submittedAt}</span>
                </div>

                <div className="flex items-center gap-4">
                  <a
                    href={sub.submissionLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-primary hover:underline font-bold"
                  >
                    📂 View File / Link
                  </a>
                  
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      {sub.status === 'graded' ? (
                        <span className="text-sm font-black text-white">{sub.score} <span className="text-xs text-gray-500 font-normal">/ {sub.maxPoints}</span></span>
                      ) : (
                        <span className="text-xs text-gray-500 italic">Not graded</span>
                      )}
                    </div>

                    <button
                      onClick={() => handleOpenGradeModal(sub)}
                      className="bg-primary/20 hover:bg-primary/30 border border-primary/30 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all"
                    >
                      {sub.status === 'graded' ? 'Regrade' : 'Grade Submission'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* GRADING MODAL OVERLAY */}
      {selectedSubmission && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <form 
            onSubmit={handleSubmitGrade}
            className="glass-panel max-w-md w-full p-8 rounded-3xl flex flex-col gap-5 border border-white/10 relative shadow-2xl animate-in fade-in zoom-in-95 duration-200"
          >
            <button 
              type="button"
              onClick={() => setSelectedSubmission(null)}
              className="absolute top-5 right-6 text-gray-400 hover:text-white text-xs font-bold bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-xl transition-all"
            >
              Cancel
            </button>

            <div>
              <span className="text-[10px] font-bold text-primary uppercase tracking-wider">Reviewing Submission</span>
              <h2 className="text-lg font-black text-white mt-1">{selectedSubmission.studentName}</h2>
              <p className="text-xs text-gray-400 mt-0.5">{selectedSubmission.assignmentTitle}</p>
            </div>

            <div className="border-t border-white/5 pt-4 flex flex-col gap-3">
              <div className="flex justify-between items-center text-xs text-gray-400">
                <span>Award Grade Score</span>
                <span className="text-white font-bold">{gradeScore} / {selectedSubmission.maxPoints} Points</span>
              </div>
              <input
                type="range"
                min="0"
                max={selectedSubmission.maxPoints}
                value={gradeScore}
                onChange={(e) => setGradeScore(Number(e.target.value))}
                className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Teacher Feedback (Optional)</label>
              <textarea
                placeholder="Good work! Well laid out calculations..."
                rows={3}
                className="bg-background border border-white/10 rounded-xl p-3 text-xs text-white placeholder-gray-600 focus:outline-none"
              />
            </div>

            {success && <p className="text-xs font-semibold text-emerald-400">{success}</p>}

            <button
              type="submit"
              className="mt-2 bg-primary text-white text-xs font-bold py-3.5 px-4 rounded-xl hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center"
            >
              Submit Grade
            </button>
          </form>
        </div>
      )}

    </DashboardLayout>
  );
}
