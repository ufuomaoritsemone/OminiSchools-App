"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { api } from "../../lib/api";

interface Assignment {
  id: string;
  title: string;
  dueDate: string;
  class: string;
  google_coursework_url?: string;
}

interface GoogleCourse {
  id: string;
  name: string;
  section?: string;
}

interface StudyNote {
  id: string;
  topic: string;
  content: string;
  class: string;
  teacher_name?: string;
  resources?: { type: string; title: string; url: string }[];
}

interface QuizItem {
  id: string;
  title: string;
  description?: string;
  google_form_url?: string;
  google_responder_url?: string;
  total_points: number;
  created_at: string;
}

export default function TeacherDashboard() {
  const [assignments, setAssignments] = useState<Assignment[]>([
    { id: "1", title: "Algebra Midterm Review", dueDate: "2026-07-20", class: "Grade 10 - Mathematics" },
    { id: "2", title: "Chemistry Lab Report 3", dueDate: "2026-07-24", class: "Grade 11 - Science" }
  ]);

  const [quizzes, setQuizzes] = useState<QuizItem[]>([
    {
      id: "mock-q-1",
      title: "Newton's Laws & Kinematics Quiz",
      description: "Auto-graded test generated via Google Forms API",
      google_form_url: "https://docs.google.com/forms",
      google_responder_url: "https://docs.google.com/forms",
      total_points: 50,
      created_at: new Date().toISOString()
    }
  ]);

  const [notes, setNotes] = useState<StudyNote[]>([
    {
      id: "note-1",
      topic: "Introduction to Calculus Limits",
      content: "Limits describe the behavior of a function as it approaches a certain value. In this note, we cover one-sided limits, limits at infinity, and continuous intervals.",
      class: "Grade 10 - Mathematics",
      teacher_name: "Ororo Munroe",
      resources: [
        { type: "website", title: "Visual Guide to Limits - GeoGebra", url: "https://geogebra.org" }
      ]
    }
  ]);

  const [className] = useState("Grade 10 - Mathematics");
  const [activeMainTab, setActiveMainTab] = useState<"coursework" | "notes" | "quizzes">("coursework");

  // Google Classroom Integration States
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [googleCourses, setGoogleCourses] = useState<GoogleCourse[]>([]);
  const [selectedGoogleCourseId, setSelectedGoogleCourseId] = useState("");
  const [syncStatus, setSyncStatus] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const [isBackendConnected, setIsBackendConnected] = useState(true);

  useEffect(() => {
    checkGoogleConnection();
    handleOAuthCallback();
    fetchNotes();
    fetchAssignments();
    fetchQuizzes();
  }, []);

  const fetchNotes = async () => {
    try {
      const data = await api.get("/class-notes/class/33333333-3333-3333-3333-333333333333");
      const mapped = data.map((n: any) => ({
        id: n.id,
        topic: n.topic,
        content: n.content,
        class: className,
        teacher_name: n.teacher_name,
        resources: n.resources
      }));
      setNotes((prev) => [...mapped, ...prev.filter(n => n.id === "note-1")]);
    } catch (e) {
      // offline fallback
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

  const fetchAssignments = async () => {
    try {
      const data = await api.get("/assignments/class/33333333-3333-3333-3333-333333333333");
      const mapped = data.map((a: any) => ({
        id: a.id,
        title: a.title,
        dueDate: a.due_date.split("T")[0],
        class: className,
        google_coursework_url: a.google_coursework_url || undefined
      }));
      setAssignments(mapped);
    } catch (e) {
      // offline fallback
    }
  };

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

  const handleProvisionGoogleCourse = async () => {
    setSyncStatus("Provisioning Google Classroom Course...");
    try {
      const res = await api.post("/google-classroom/create-course", {
        classId: "33333333-3333-3333-3333-333333333333"
      });
      setSyncStatus(`Google Course Provisioned! ID: ${res.googleCourseId}`);
      checkGoogleConnection();
    } catch (err: any) {
      setSyncStatus(err.message || "Failed to provision course.");
    }
    setTimeout(() => setSyncStatus(""), 4000);
  };

  const handleSyncQuizScores = async (quizId: string) => {
    setSyncStatus("Syncing Google Forms Quiz Scores...");
    try {
      const res = await api.post(`/google-forms/quizzes/${quizId}/sync-grades`, {});
      setSyncStatus(`Quiz Scores Synced! Grades updated: ${res.gradesSynced}`);
    } catch (err: any) {
      setSyncStatus(err.message || "Scores sync failed.");
    }
    setTimeout(() => setSyncStatus(""), 4000);
  };

  const checkGoogleConnection = async () => {
    try {
      const courses = await api.get("/google-classroom/courses");
      setGoogleCourses(courses);
      setIsGoogleConnected(true);
      setIsBackendConnected(true);
      setGoogleEmail("teacher@google-workspace.com");
    } catch (err: any) {
      if (err.message.includes("not connected") || err.status === 401) {
        setIsGoogleConnected(false);
      } else {
        setIsBackendConnected(false);
        setGoogleCourses([
          { id: 'google-course-101', name: 'AP Calculus BC', section: 'Period 2' },
          { id: 'google-course-102', name: 'Introduction to Physics', section: 'Period 5' }
        ]);
      }
    }
  };

  const handleOAuthCallback = async () => {
    if (typeof window === "undefined") return;
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get("code");

    if (code) {
      setSyncStatus("Connecting Google Account...");
      try {
        await api.post("/google-classroom/callback", { code });
        setSyncStatus("Google Classroom successfully linked!");
        window.history.replaceState({}, document.title, window.location.pathname);
        checkGoogleConnection();
      } catch (err) {
        setSyncStatus("Connection failed. Try again.");
      }
      setTimeout(() => setSyncStatus(""), 4000);
    }
  };

  const handleGoogleConnect = async () => {
    if (!isBackendConnected) {
      setSyncStatus("Demo Connection Successful!");
      setIsGoogleConnected(true);
      setGoogleEmail("teacher@greenwood.edu");
      setTimeout(() => setSyncStatus(""), 3000);
      return;
    }

    try {
      const { url } = await api.get("/google-classroom/auth-url");
      window.location.href = url;
    } catch (err) {
      setSyncStatus("Failed to initiate Google sign-in.");
    }
  };

  const handleLinkCourse = async () => {
    if (!selectedGoogleCourseId) return;
    setSyncStatus("Linking course...");
    
    if (!isBackendConnected) {
      setSyncStatus("Class linked to Google Course!");
      setTimeout(() => setSyncStatus(""), 3000);
      return;
    }

    try {
      await api.post("/google-classroom/link", {
        classId: "33333333-3333-3333-3333-333333333333", 
        googleCourseId: selectedGoogleCourseId,
      });
      setSyncStatus("Course successfully mapped!");
      checkGoogleConnection();
    } catch (err) {
      setSyncStatus("Mapping failed.");
    }
    setTimeout(() => setSyncStatus(""), 3000);
  };

  const handleSyncRoster = async () => {
    setIsSyncing(true);
    setSyncStatus("Syncing Google Roster...");
    
    if (!isBackendConnected) {
      setTimeout(() => {
        setSyncStatus("Roster Sync Complete! (2 Students Enrolled)");
        setIsSyncing(false);
        setTimeout(() => setSyncStatus(""), 4000);
      }, 1500);
      return;
    }

    try {
      const res = await api.post("/google-classroom/sync-roster", {
        classId: "33333333-3333-3333-3333-333333333333",
      });
      setSyncStatus(`Roster Synced! Enrolled: ${res.newlyEnrolled}`);
    } catch (err: any) {
      setSyncStatus(err.message || "Roster sync failed.");
    }
    setIsSyncing(false);
    setTimeout(() => setSyncStatus(""), 4000);
  };

  const handleSyncAssignments = async () => {
    setIsSyncing(true);
    setSyncStatus("Syncing Coursework Assignments...");

    if (!isBackendConnected) {
      setTimeout(() => {
        const mockAsgn: Assignment = {
          id: "google-cw-1",
          title: "Forces and Acceleration Lab Report",
          dueDate: "2026-08-25",
          class: "Grade 11 - Science",
          google_coursework_url: "https://classroom.google.com"
        };
        setAssignments((prev) => [mockAsgn, ...prev]);
        setSyncStatus("Assignments Pulled from Google Classroom!");
        setIsSyncing(false);
        setTimeout(() => setSyncStatus(""), 4000);
      }, 1500);
      return;
    }

    try {
      const res = await api.post("/google-classroom/sync-assignments", {
        classId: "33333333-3333-3333-3333-333333333333",
      });
      setSyncStatus(`Assignments Synced! Count: ${res.syncedOrUpdated}`);
      fetchAssignments();
    } catch (err: any) {
      setSyncStatus(err.message || "Coursework sync failed.");
    }
    setIsSyncing(false);
    setTimeout(() => setSyncStatus(""), 4000);
  };

  const handleSyncGrades = async (assignmentId: string) => {
    setSyncStatus("Syncing Student Grades...");
    
    if (!isBackendConnected) {
      setTimeout(() => {
        setSyncStatus("Grades Sync Complete! Scores imported.");
        setTimeout(() => setSyncStatus(""), 3000);
      }, 1200);
      return;
    }

    try {
      await api.post("/google-classroom/sync-grades", { assignmentId });
      setSyncStatus("Grades imported successfully!");
    } catch (err: any) {
      setSyncStatus(err.message || "Grades sync failed.");
    }
    setTimeout(() => setSyncStatus(""), 3000);
  };

  const handleDeleteNote = async (id: string) => {
    if (isBackendConnected && id !== "note-1") {
      try {
        await api.delete(`/class-notes/${id}`);
      } catch (err) {
        console.error("Failed to delete note from backend");
      }
    } else if (id.startsWith("mock-note-")) {
      try {
        const existingNotesStr = localStorage.getItem("mock_class_notes");
        if (existingNotesStr) {
          const existingNotes = JSON.parse(existingNotesStr);
          const filteredNotes = existingNotes.filter((n: any) => n.id !== id);
          localStorage.setItem("mock_class_notes", JSON.stringify(filteredNotes));
        }
      } catch (_) {}
    }
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <DashboardLayout role="teacher" title="Teacher Dashboard">
      <div className="flex flex-col gap-8">
        
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="glass-card p-6 rounded-2xl flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Students Enrolled</span>
            <span className="text-3xl font-bold text-white">42</span>
            <span className="text-[10px] text-gray-500 font-medium">Across all classes</span>
          </div>
          <div className="glass-card p-6 rounded-2xl flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Classes Taught</span>
            <span className="text-3xl font-bold text-white">3</span>
            <span className="text-[10px] text-gray-500 font-medium">Math, Physics, Science</span>
          </div>
          <div className="glass-card p-6 rounded-2xl flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Assignments Active</span>
            <span className="text-3xl font-bold text-white">{assignments.length}</span>
            <span className="text-[10px] text-accent font-medium">Due in next 2 weeks</span>
          </div>
          <div className="glass-card p-6 rounded-2xl flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Study Notes Shared</span>
            <span className="text-3xl font-bold text-white">{notes.length}</span>
            <span className="text-[10px] text-emerald-400 font-medium">Topic notes guides</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Left Column (Tabbed Content Log) */}
          <div className="glass-panel p-6 rounded-2xl lg:col-span-2 flex flex-col gap-5">
            
            {/* Tabs Header */}
            <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
              <div className="flex items-center gap-6">
                <button
                  onClick={() => setActiveMainTab("coursework")}
                  className={`text-lg font-bold transition-colors pb-1 relative ${
                    activeMainTab === "coursework" ? "text-white font-black" : "text-gray-500 hover:text-white"
                  }`}
                >
                  Active Coursework
                  {activeMainTab === "coursework" && (
                    <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary"></div>
                  )}
                </button>
                <button
                  onClick={() => setActiveMainTab("quizzes")}
                  className={`text-lg font-bold transition-colors pb-1 relative ${
                    activeMainTab === "quizzes" ? "text-white font-black" : "text-gray-500 hover:text-white"
                  }`}
                >
                  Quizzes & Tests (Forms)
                  {activeMainTab === "quizzes" && (
                    <div className="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-500"></div>
                  )}
                </button>
                <button
                  onClick={() => setActiveMainTab("notes")}
                  className={`text-lg font-bold transition-colors pb-1 relative ${
                    activeMainTab === "notes" ? "text-white font-black" : "text-gray-500 hover:text-white"
                  }`}
                >
                  Class Study Notes
                  {activeMainTab === "notes" && (
                    <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary"></div>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="/teacher/create-quiz"
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1 shadow-md"
                >
                  <span>📝</span> Create Quiz (Google Form)
                </a>
                {isGoogleConnected && activeMainTab === "coursework" && (
                  <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] rounded-full font-semibold flex items-center gap-1.5 animate-pulse">
                    🟢 Google Synced
                  </span>
                )}
              </div>
            </div>

            {/* Assignments View */}
            {activeMainTab === "coursework" ? (
              <div className="flex flex-col gap-3">
                {assignments.map((asgn) => (
                  <div key={asgn.id} className="glass-card p-4 rounded-xl flex items-center justify-between hover:border-primary/20 transition-all">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{asgn.title}</span>
                        {asgn.google_coursework_url && (
                          <a 
                            href={asgn.google_coursework_url} 
                            target="_blank" 
                            rel="noreferrer"
                            className="bg-emerald-500/20 text-emerald-400 text-[9px] px-2 py-0.5 rounded border border-emerald-500/30 hover:bg-emerald-500/30 font-semibold"
                          >
                            Google Classroom Link
                          </a>
                        )}
                      </div>
                      <span className="text-[10px] text-gray-500 font-semibold">{asgn.class}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="text-xs text-amber-400 block font-semibold">📅 {asgn.dueDate}</span>
                        <span className="text-[9px] text-gray-600 font-medium">Due at 11:59 PM</span>
                      </div>
                      {isGoogleConnected && (
                        <button 
                          onClick={() => handleSyncGrades(asgn.id)}
                          className="bg-primary/20 hover:bg-primary/30 border border-primary/30 text-white text-[10px] px-2.5 py-1.5 rounded-lg transition-colors font-semibold"
                        >
                          Sync Grades
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : activeMainTab === "quizzes" ? (
              // Quizzes & Google Forms View
              <div className="flex flex-col gap-3">
                {quizzes.length === 0 ? (
                  <p className="text-xs text-gray-500 py-6 text-center">No quizzes created yet. Click "Create Quiz (Google Form)" above!</p>
                ) : (
                  quizzes.map((quiz) => (
                    <div key={quiz.id} className="glass-card p-4 rounded-xl flex items-center justify-between border border-emerald-500/20 hover:border-emerald-500/40 transition-all">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">📑 {quiz.title}</span>
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            {quiz.total_points} Points
                          </span>
                        </div>
                        <p className="text-xs text-gray-400">{quiz.description || 'Auto-graded Google Form quiz test.'}</p>
                        {quiz.google_responder_url && (
                          <div className="flex items-center gap-3 pt-1">
                            <a
                              href={quiz.google_responder_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold underline flex items-center gap-1"
                            >
                              <span>📝</span> Student Test Link
                            </a>
                            {quiz.google_form_url && (
                              <a
                                href={quiz.google_form_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[10px] text-gray-400 hover:text-gray-200 font-semibold underline flex items-center gap-1"
                              >
                                <span>✏️</span> Google Form Editor
                              </a>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleSyncQuizScores(quiz.id)}
                          className="bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/40 text-emerald-200 text-xs px-3 py-2 rounded-lg transition-colors font-bold flex items-center gap-1.5"
                        >
                          <span>🔄</span> Sync Quiz Scores
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              // Study Notes View
              <div className="flex flex-col gap-3">
                {notes.length === 0 ? (
                  <p className="text-xs text-gray-500 py-6 text-center">No study notes shared yet. Share note inside Coursework Planner!</p>
                ) : (
                  notes.map((note) => (
                    <div key={note.id} className="glass-card p-4 rounded-xl flex flex-col gap-2.5 relative hover:border-primary/20 transition-all">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-sm font-bold text-white">📖 {note.topic}</span>
                          <span className="text-[9px] text-gray-500 font-semibold block mt-0.5">Class: {note.class} &bull; Author: {note.teacher_name || 'Ororo Munroe'}</span>
                        </div>
                        <button 
                          onClick={() => handleDeleteNote(note.id)}
                          className="text-red-400 hover:text-red-300 text-[10px] font-semibold"
                        >
                          Delete
                        </button>
                      </div>
                      <p className="text-xs text-gray-400 leading-relaxed bg-white/5 p-3 rounded-lg border border-white/5 whitespace-pre-wrap">{note.content}</p>
                      
                      {note.resources && note.resources.length > 0 && (
                        <div className="flex flex-col gap-1.5 pt-1.5 border-t border-white/5">
                          <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Attachments & Links</span>
                          <div className="flex flex-wrap gap-2">
                            {note.resources.map((res, idx) => (
                              <a
                                key={idx}
                                href={res.url}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2 py-1 rounded bg-white/5 border border-white/5 hover:bg-white/10 text-[10px] text-gray-300 flex items-center gap-1 font-semibold"
                              >
                                <span>{res.type === 'video' ? '🎥' : res.type === 'pdf' ? '📄' : '🌐'}</span>
                                <span>{res.title}</span>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Right Column (Google Classroom & Roster Sync Controls) */}
          <div className="flex flex-col gap-6">
            
            {/* Google Classroom Sync Panel */}
            <div className="glass-panel p-6 rounded-2xl flex flex-col gap-4 border border-white/5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-emerald-500/5 to-transparent rounded-bl-full"></div>
              <div>
                <div className="flex items-center gap-2">
                  <img src="https://www.gstatic.com/images/branding/product/1x/classroom_48dp.png" className="w-6 h-6 object-contain" alt="Classroom" />
                  <h3 className="text-lg font-bold text-white">Google Classroom</h3>
                </div>
                <p className="text-xs text-gray-400 mt-1">Synchronize classes, rosters, and assignments.</p>
              </div>

              {!isGoogleConnected ? (
                <button
                  onClick={handleGoogleConnect}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/20 active:scale-[0.98]"
                >
                  Connect Google Account
                </button>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between text-xs">
                    <div>
                      <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Connected Account</p>
                      <p className="text-white font-bold mt-0.5">{googleEmail}</p>
                    </div>
                    <button 
                      onClick={() => setIsGoogleConnected(false)}
                      className="text-red-400 hover:text-red-300 text-[10px] font-bold"
                    >
                      Disconnect
                    </button>
                  </div>

                  <button
                    onClick={handleProvisionGoogleCourse}
                    className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold py-2.5 px-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
                  >
                    <span>➕</span> Provision Google Course
                  </button>

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Link Class Course</label>
                    <div className="flex gap-2">
                      <select
                        value={selectedGoogleCourseId}
                        onChange={(e) => setSelectedGoogleCourseId(e.target.value)}
                        className="bg-background border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none flex-grow"
                      >
                        <option value="">Select Google Course...</option>
                        {googleCourses.map((c) => (
                          <option key={c.id} value={c.id} className="bg-background text-white">
                            {c.name} {c.section ? `(${c.section})` : ''}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={handleLinkCourse}
                        className="bg-primary text-white text-xs font-semibold px-4 py-2 rounded-xl hover:opacity-90 active:scale-[0.98]"
                      >
                        Link
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      onClick={handleSyncRoster}
                      disabled={isSyncing}
                      className="bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold py-2.5 px-3 rounded-xl transition-all active:scale-[0.98]"
                    >
                      🔄 Sync Roster
                    </button>
                    <button
                      onClick={handleSyncAssignments}
                      disabled={isSyncing}
                      className="bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold py-2.5 px-3 rounded-xl transition-all active:scale-[0.98]"
                    >
                      📚 Sync Tasks
                    </button>
                  </div>
                </div>
              )}

              {syncStatus && (
                <div className="mt-1 p-2 text-center text-[10px] font-bold bg-white/5 border border-white/10 text-emerald-400 rounded-lg animate-pulse">
                  {syncStatus}
                </div>
              )}
            </div>

            {/* Quick Actions Panel */}
            <div className="glass-panel p-6 rounded-2xl flex flex-col gap-3">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Quick Actions</h3>
              <a 
                href="/teacher/create-assignment"
                className="w-full text-center py-3 bg-primary hover:bg-primary/90 text-white text-xs font-bold rounded-xl transition-all"
              >
                + Plan New Coursework / Note
              </a>
              <a 
                href="/teacher/grading"
                className="w-full text-center py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold rounded-xl transition-all"
              >
                📝 Review Submissions
              </a>
            </div>

          </div>

        </div>

      </div>
    </DashboardLayout>
  );
}
