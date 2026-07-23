"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { api } from "../../lib/api";

interface Merit {
  id: string;
  title: string;
  points: number;
  description: string;
}

interface Resource {
  type: 'video' | 'pdf' | 'website';
  title: string;
  url: string;
}

interface StudentAssignment {
  id: string;
  title: string;
  dueDate: string;
  points: number;
  status: "pending" | "submitted" | "graded";
  score?: number;
  google_coursework_url?: string;
  description?: string;
  resources?: Resource[];
}

interface StudyNote {
  id: string;
  topic: string;
  content: string;
  class: string;
  teacher_name?: string;
  resources?: Resource[];
}

interface StudentQuiz {
  id: string;
  title: string;
  description?: string;
  google_responder_url?: string;
  total_points: number;
  due_date?: string;
}

export default function StudentDashboard() {
  const [activeTab, setActiveTab] = useState<"coursework" | "notes" | "quizzes">("coursework");
  const [selectedNote, setSelectedNote] = useState<StudyNote | null>(null);
  const [activeQuizModal, setActiveQuizModal] = useState<StudentQuiz | null>(null);

  const [quizzes, setQuizzes] = useState<StudentQuiz[]>([
    {
      id: "mock-q-1",
      title: "Newton's Laws & Kinematics Quiz",
      description: "Auto-graded test generated via Google Forms API",
      google_responder_url: "https://docs.google.com/forms",
      total_points: 50,
      due_date: "2026-08-01"
    }
  ]);

  const [merits] = useState<Merit[]>([
    { id: "1", title: "Outstanding Collaborator", points: 5, description: "Awarded by Mr. Smith for exceptional teamwork during the physics group experiment." },
    { id: "2", title: "Perfect Homework Run", points: 10, description: "Awarded by Mrs. Jones for submitting 10 consecutive math tasks with 100% scores." }
  ]);

  const [assignments, setAssignments] = useState<StudentAssignment[]>([
    { id: "1", title: "Algebra Midterm Review", dueDate: "2026-07-20", points: 100, status: "pending" },
    { id: "2", title: "Chemistry Lab Report 3", dueDate: "2026-07-24", points: 100, status: "submitted" },
    { 
      id: "3", 
      title: "Forces and Acceleration Lab Report", 
      dueDate: "2026-08-25", 
      points: 100, 
      status: "pending", 
      google_coursework_url: "https://classroom.google.com",
      description: "Perform simple home/classroom experiments demonstrating inertia, force acceleration, and action-reaction. Draft a detailed laboratory report mapping observations to math formulas.",
      resources: [
        { type: 'video', title: "Understanding Newton's Laws of Motion - CrashCourse Physics", url: "https://www.youtube.com/watch?v=kKKM8Y-g7lk" },
        { type: 'pdf', title: "AP Physics 1 Textbook - Chapter 4: Dynamics & Forces", url: "https://openstax.org/details/books/college-physics-ap-courses" },
        { type: 'website', title: "Interactive Forces Sandbox - PhET Simulations", url: "https://phet.colorado.edu/en/simulations/forces-and-motion-basics" }
      ]
    },
    { id: "4", title: "English Essay - Hamlet Analysis", dueDate: "2026-07-10", points: 50, status: "graded", score: 48 }
  ]);

  const [notes, setNotes] = useState<StudyNote[]>([
    {
      id: "note-1",
      topic: "Introduction to Calculus Limits",
      content: "Limits describe the behavior of a function as it approaches a certain value. In this study guide, we cover one-sided limits, limits at infinity, and continuous intervals. Make sure to review the squeeze theorem concepts.",
      class: "Grade 10 - Mathematics",
      teacher_name: "Ororo Munroe",
      resources: [
        { type: "website", title: "Visual Guide to Limits - GeoGebra", url: "https://geogebra.org" }
      ]
    }
  ]);

  const [selectedAsgn, setSelectedAsgn] = useState<string>("");
  const [submissionUrl, setSubmissionUrl] = useState("");
  const [success, setSuccess] = useState("");
  const [isBackendConnected, setIsBackendConnected] = useState(true);

  useEffect(() => {
    fetchNotes();
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    try {
      const data = await api.get("/google-forms/class/33333333-3333-3333-3333-333333333333");
      if (data && data.length > 0) {
        setQuizzes(data);
      }
    } catch (e) {
      // fallback
    }
  };

  const fetchNotes = async () => {
    try {
      const data = await api.get("/class-notes/class/33333333-3333-3333-3333-333333333333");
      const mapped = data.map((n: any) => ({
        id: n.id,
        topic: n.topic,
        content: n.content,
        class: "Grade 10 - Mathematics",
        teacher_name: n.teacher_name,
        resources: n.resources
      }));
      setNotes((prev) => [...mapped, ...prev.filter(n => n.id === "note-1")]);
      setIsBackendConnected(true);
    } catch (e) {
      setIsBackendConnected(false);
      if (typeof window !== "undefined") {
        const localNotes = localStorage.getItem("mock_class_notes");
        if (localNotes) {
          try {
            const parsed = JSON.parse(localNotes);
            setNotes((prev) => [...parsed, ...prev.filter(n => n.id === "note-1")]);
          } catch (_) {}
        }
      }
    }
  };

  const handleSubmitAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsgn || !submissionUrl) return;

    setAssignments((prev) =>
      prev.map((asgn) =>
        asgn.id === selectedAsgn ? { ...asgn, status: "submitted" } : asgn
      )
    );

    setSuccess("Your submission has been uploaded successfully!");
    setSubmissionUrl("");
    setSelectedAsgn("");
    setTimeout(() => setSuccess(""), 3000);
  };

  return (
    <DashboardLayout role="student" title="Student Portal">
      <div className="flex flex-col gap-8">
        
        {/* Statistics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="glass-card p-6 rounded-2xl flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">GPA Standing</span>
            <span className="text-3xl font-bold text-white">3.82</span>
            <span className="text-[10px] text-emerald-400 font-medium">Top 10% of Grade Level</span>
          </div>
          <div className="glass-card p-6 rounded-2xl flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Merits Awarded</span>
            <span className="text-3xl font-bold text-white">15 pts</span>
            <span className="text-[10px] text-accent font-medium">From 2 merit badges</span>
          </div>
          <div className="glass-card p-6 rounded-2xl flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Pending Tasks</span>
            <span className="text-3xl font-bold text-white">
              {assignments.filter(a => a.status === 'pending').length}
            </span>
            <span className="text-[10px] text-amber-400 font-medium">1 task due next</span>
          </div>
          <div className="glass-card p-6 rounded-2xl flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Study Notes Shared</span>
            <span className="text-3xl font-bold text-white">{notes.length}</span>
            <span className="text-[10px] text-emerald-400 font-medium">Teacher study guides</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Left Column (Tabbed Content Log) */}
          <div className="glass-panel p-6 rounded-2xl lg:col-span-2 flex flex-col gap-5">
            
            {/* Tabs Header */}
            <div className="flex items-center gap-6 border-b border-white/5 pb-2.5">
              <button
                onClick={() => setActiveTab("coursework")}
                className={`text-lg font-bold transition-colors pb-1 relative ${
                  activeTab === "coursework" ? "text-white font-black" : "text-gray-500 hover:text-white"
                }`}
              >
                My Academic Coursework
                {activeTab === "coursework" && (
                  <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary"></div>
                )}
              </button>
              <button
                onClick={() => setActiveTab("quizzes")}
                className={`text-lg font-bold transition-colors pb-1 relative ${
                  activeTab === "quizzes" ? "text-white font-black" : "text-gray-500 hover:text-white"
                }`}
              >
                Quizzes & Tests (Forms)
                {activeTab === "quizzes" && (
                  <div className="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-500"></div>
                )}
              </button>
              <button
                onClick={() => setActiveTab("notes")}
                className={`text-lg font-bold transition-colors pb-1 relative ${
                  activeTab === "notes" ? "text-white font-black" : "text-gray-500 hover:text-white"
                }`}
              >
                Class Study Notes
                {activeTab === "notes" && (
                  <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary"></div>
                )}
              </button>
            </div>

            {activeTab === "coursework" ? (
              // COURSEWORK LOG LIST
              <div className="flex flex-col gap-3">
                {assignments.map((asgn) => (
                  <div key={asgn.id} className="glass-card p-5 rounded-xl flex flex-col gap-3.5 hover:border-primary/20 transition-all">
                    
                    <div className="flex items-start justify-between w-full">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{asgn.title}</span>
                          {asgn.google_coursework_url && (
                            <a 
                              href={asgn.google_coursework_url} 
                              target="_blank" 
                              rel="noreferrer"
                              className="bg-emerald-500/20 text-emerald-400 text-[9px] px-2 py-0.5 rounded border border-emerald-500/30 hover:bg-emerald-500/30 flex items-center gap-1 font-semibold"
                            >
                              <img src="https://www.gstatic.com/images/branding/product/1x/classroom_48dp.png" className="w-3.5 h-3.5 object-contain" alt="" />
                              Google Task
                            </a>
                          )}
                        </div>
                        <span className="text-[10px] text-gray-500 font-semibold">Max Points: {asgn.points} &bull; Due: {asgn.dueDate}</span>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          {asgn.status === "pending" && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                              Pending
                            </span>
                          )}
                          {asgn.status === "submitted" && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                              Submitted
                          </span>
                          )}
                          {asgn.status === "graded" && (
                            <div className="flex flex-col items-end">
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Graded
                              </span>
                              <span className="text-xs text-white font-bold mt-1">
                                {asgn.score} / {asgn.points}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {asgn.description && (
                      <p className="text-xs text-gray-400 leading-relaxed bg-white/5 p-3 rounded-lg border border-white/5">
                        {asgn.description}
                      </p>
                    )}

                    {asgn.resources && asgn.resources.length > 0 && (
                      <div className="flex flex-col gap-2 pt-2 border-t border-white/5">
                        <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Suggested Reading & Media</span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {asgn.resources.map((res, idx) => (
                            <a 
                              key={idx} 
                              href={res.url} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="p-2.5 rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 hover:border-primary/20 transition-all flex items-center gap-2 text-[11px] text-gray-300 font-medium"
                            >
                              <span>{res.type === 'video' ? '🎥' : res.type === 'pdf' ? '📄' : '🌐'}</span>
                              <span className="truncate flex-grow text-left" title={res.title}>{res.title}</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                  </div>
                ))}
              </div>
            ) : activeTab === "quizzes" ? (
              // QUIZZES & GOOGLE FORMS VIEW
              <div className="flex flex-col gap-3">
                {quizzes.length === 0 ? (
                  <p className="text-xs text-gray-500 py-6 text-center">No assigned quizzes available right now.</p>
                ) : (
                  quizzes.map((quiz) => (
                    <div key={quiz.id} className="glass-card p-5 rounded-xl flex items-center justify-between border border-emerald-500/20 hover:border-emerald-500/40 transition-all">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">📑 {quiz.title}</span>
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            {quiz.total_points} Points
                          </span>
                        </div>
                        <p className="text-xs text-gray-400">{quiz.description || 'Auto-graded Google Forms Quiz Test'}</p>
                      </div>

                      <div>
                        <button
                          onClick={() => setActiveQuizModal(quiz)}
                          className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2"
                        >
                          <span>✍️</span> Take Test / Quiz
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              // STUDY NOTES LIST VIEW
              <div className="flex flex-col gap-3">
                {notes.map((note) => (
                  <div 
                    key={note.id} 
                    onClick={() => setSelectedNote(note)}
                    className="glass-card p-4 rounded-xl flex flex-col gap-1 cursor-pointer hover:border-primary/30 transition-all border border-white/5 relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-primary/5 to-transparent rounded-bl-full"></div>
                    <span className="text-sm font-bold text-white">📖 {note.topic}</span>
                    <span className="text-[10px] text-gray-500 font-semibold">Author: {note.teacher_name || 'Ororo Munroe'} &bull; Class: {note.class}</span>
                    <p className="text-xs text-gray-400 mt-2 line-clamp-2 leading-relaxed">{note.content}</p>
                    <span className="text-[10px] text-primary font-bold mt-1 block self-end hover:underline">Read Full Note &rarr;</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column (Behavior merits & submissions) */}
          <div className="flex flex-col gap-8">
            
            {assignments.some(a => a.status === 'pending') && (
              <div className="glass-panel p-6 rounded-2xl flex flex-col gap-4">
                <div>
                  <h3 className="text-md font-bold text-white">Submit Work</h3>
                  <p className="text-xs text-gray-400">Upload assignment link/S3 file reference.</p>
                </div>

                <form onSubmit={handleSubmitAssignment} className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Select Assignment</label>
                    <select
                      value={selectedAsgn}
                      onChange={(e) => setSelectedAsgn(e.target.value)}
                      className="bg-background border border-white/10 rounded-xl px-4 py-2 text-xs text-white focus:outline-none"
                    >
                      <option value="" className="bg-background text-white">-- Choose Task --</option>
                      {assignments
                        .filter((a) => a.status === "pending")
                        .map((a) => (
                          <option key={a.id} value={a.id} className="bg-background text-white">
                            {a.title}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Submission Link (S3/Drive)</label>
                    <input
                      type="text"
                      placeholder="https://drive.google.com/.../my-work"
                      value={submissionUrl}
                      onChange={(e) => setSubmissionUrl(e.target.value)}
                      className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-650 focus:outline-none"
                    />
                  </div>

                  {success && <p className="text-[10px] font-semibold text-emerald-400">{success}</p>}

                  <button
                    type="submit"
                    className="mt-1 bg-gradient-to-r from-primary to-primary-hover text-white text-xs font-semibold py-2.5 px-4 rounded-xl hover:opacity-90 transition-opacity active:scale-[0.98] transition-transform flex items-center justify-center"
                  >
                    Upload Submission
                  </button>
                </form>
              </div>
            )}

            <div className="glass-panel p-6 rounded-2xl flex flex-col gap-4">
              <div>
                <h3 className="text-md font-bold text-white">Merits & Badges</h3>
                <p className="text-xs text-gray-400">Awarded badges for exemplary school behavior.</p>
              </div>

              <div className="flex flex-col gap-3">
                {merits.map((m) => (
                  <div key={m.id} className="p-3 rounded-xl bg-white/5 border border-white/5 flex flex-col gap-1 relative overflow-hidden">
                    <div className="absolute top-0 right-0 px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-[9px] font-bold rounded-bl-lg">
                      +{m.points} pts
                    </div>
                    <span className="text-xs font-bold text-white pr-12">🏆 {m.title}</span>
                    <p className="text-[10px] text-gray-400 leading-relaxed mt-1">{m.description}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* READ STUDY NOTE MODAL VIEW */}
      {selectedNote && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="glass-panel max-w-2xl w-full p-8 rounded-3xl flex flex-col gap-5 border border-white/10 relative shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <button 
              onClick={() => setSelectedNote(null)}
              className="absolute top-5 right-6 text-gray-400 hover:text-white text-sm font-bold bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-xl transition-all"
            >
              Close Guide
            </button>

            <div>
              <span className="text-[10px] font-bold text-primary uppercase tracking-wider">Class Notes Summary</span>
              <h2 className="text-2xl font-black text-white mt-1">📖 {selectedNote.topic}</h2>
              <span className="text-[9px] text-gray-500 font-semibold mt-0.5 block">Course: {selectedNote.class} &bull; Shared by {selectedNote.teacher_name || 'Ororo Munroe'}</span>
            </div>

            <div className="border-t border-white/5 pt-4">
              <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap font-sans bg-white/5 p-4 rounded-2xl border border-white/5 max-h-[300px] overflow-y-auto">
                {selectedNote.content}
              </p>
            </div>

            {selectedNote.resources && selectedNote.resources.length > 0 && (
              <div className="flex flex-col gap-2 pt-2 border-t border-white/5">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Attachments & Further Reading</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedNote.resources.map((res, idx) => (
                    <a 
                      key={idx} 
                      href={res.url} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-primary/20 transition-all flex items-center gap-2 text-xs text-gray-300 font-semibold"
                    >
                      <span>{res.type === 'video' ? '🎥' : res.type === 'pdf' ? '📄' : '🌐'}</span>
                      <span className="truncate">{res.title}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* EMBEDDED GOOGLE FORMS QUIZ TEST MODAL */}
      {activeQuizModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="glass-panel max-w-4xl w-full h-[85vh] p-6 rounded-3xl flex flex-col border border-emerald-500/30 relative shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-gray-800">
              <div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Google Forms Integrated Quiz</span>
                <h2 className="text-xl font-bold text-white mt-0.5">{activeQuizModal.title}</h2>
              </div>

              <div className="flex items-center gap-3">
                {activeQuizModal.google_responder_url && (
                  <a
                    href={activeQuizModal.google_responder_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all"
                  >
                    Open Full Form ↗
                  </a>
                )}
                <button 
                  onClick={() => setActiveQuizModal(null)}
                  className="text-gray-400 hover:text-white text-xs font-bold bg-white/10 px-3 py-1.5 rounded-xl"
                >
                  Close Test
                </button>
              </div>
            </div>

            <div className="flex-1 pt-4 overflow-hidden rounded-2xl">
              {activeQuizModal.google_responder_url ? (
                <iframe
                  src={activeQuizModal.google_responder_url}
                  className="w-full h-full rounded-2xl border-0 bg-white"
                  title={activeQuizModal.title}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                  Test link unavailable.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </DashboardLayout>
  );
}
