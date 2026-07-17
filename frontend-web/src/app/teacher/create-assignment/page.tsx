"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "../../../components/DashboardLayout";
import { api } from "../../../lib/api";

interface GoogleCourse {
  id: string;
  name: string;
  section?: string;
}

interface Resource {
  type: 'video' | 'pdf' | 'website';
  title: string;
  url: string;
  selected: boolean;
}

export default function CreateAssignmentPage() {
  const [activeFormTab, setActiveFormTab] = useState<"assignment" | "note">("assignment");

  // Assignment states
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [className, setClassName] = useState("Grade 10 - Mathematics");
  const [description, setDescription] = useState("");
  const [maxPoints, setMaxPoints] = useState(100);
  const [syllabusWeek, setSyllabusWeek] = useState(1);
  const [success, setSuccess] = useState("");

  // AI & Resource States
  const [aiTopic, setAiTopic] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [recommendedResources, setRecommendedResources] = useState<Resource[]>([]);
  const [publishToGoogle, setPublishToGoogle] = useState(false);

  // Study Notes States
  const [noteTopic, setNoteTopic] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteSuccess, setNoteSuccess] = useState("");
  const [noteResources, setNoteResources] = useState<{ type: 'video' | 'pdf' | 'website'; title: string; url: string }[]>([]);
  const [newResourceUrl, setNewResourceUrl] = useState("");
  const [newResourceTitle, setNewResourceTitle] = useState("");
  const [newResourceType, setNewResourceType] = useState<'video' | 'pdf' | 'website'>("website");

  // Google Classroom integration
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [isBackendConnected, setIsBackendConnected] = useState(true);
  const [syncStatus, setSyncStatus] = useState("");

  useEffect(() => {
    checkGoogleConnection();
  }, []);

  const checkGoogleConnection = async () => {
    try {
      await api.get("/google-classroom/courses");
      setIsGoogleConnected(true);
      setIsBackendConnected(true);
    } catch (err: any) {
      if (err.message.includes("not connected") || err.status === 401) {
        setIsGoogleConnected(false);
      } else {
        setIsBackendConnected(false);
      }
    }
  };

  const handleAddNoteResource = () => {
    if (!newResourceTitle || !newResourceUrl) return;
    setNoteResources((prev) => [
      ...prev,
      { type: newResourceType, title: newResourceTitle, url: newResourceUrl }
    ]);
    setNewResourceTitle("");
    setNewResourceUrl("");
  };

  const handleRemoveNoteResource = (index: number) => {
    setNoteResources((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleGenerateAISuggestions = async () => {
    if (!aiTopic) return;
    setAiLoading(true);
    setSyncStatus("Querying AI Suggestions...");

    const parts = className.split(" - ");
    const gradeLevel = parts[0] || "Grade 10";
    const subject = parts[1] || "Mathematics";

    try {
      let suggestions;
      if (isBackendConnected) {
        suggestions = await api.post("/assignments/generate-suggestions", {
          topic: aiTopic,
          gradeLevel,
          subject,
          syllabusWeek,
        });
      } else {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        const topicLower = aiTopic.toLowerCase();
        if (topicLower.includes("force") || topicLower.includes("newton") || topicLower.includes("physic")) {
          suggestions = {
            title: `Lab Report: Newton's Laws of Motion in Action`,
            description: `Perform simple home/classroom experiments demonstrating inertia, force acceleration, and action-reaction. Draft a detailed laboratory report mapping observations to math formulas (F = ma) and explain the structural importance of mass.`,
            maxPoints: 100,
            resources: [
              { type: 'video', title: `Understanding Newton's Laws of Motion - CrashCourse Physics`, url: `https://www.youtube.com/watch?v=kKKM8Y-g7lk` },
              { type: 'pdf', title: `AP Physics 1 Textbook - Chapter 4: Dynamics & Forces`, url: `https://openstax.org/details/books/college-physics-ap-courses` },
              { type: 'website', title: `Interactive Forces Sandbox - PhET Simulations`, url: `https://phet.colorado.edu/en/simulations/forces-and-motion-basics` }
            ]
          };
        } else {
          suggestions = {
            title: `Project Research: Overview of ${aiTopic}`,
            description: `Draft a research paper detailing the foundational concepts, history, and real-world applications of "${aiTopic}" in ${subject}.`,
            maxPoints: 100,
            resources: [
              { type: 'video', title: `Introductory Seminar: ${aiTopic} Fundamentals`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(aiTopic)}` },
              { type: 'website', title: `Comprehensive Article & References: ${aiTopic}`, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(aiTopic)}` }
            ]
          };
        }
      }

      setTitle(suggestions.title);
      setDescription(suggestions.description);
      setMaxPoints(suggestions.maxPoints);
      setRecommendedResources((suggestions.resources || []).map((r: any) => ({ ...r, selected: true })));
      setSyncStatus("AI suggestions loaded!");
    } catch (err) {
      setSyncStatus("AI Suggestion failed.");
    }
    setAiLoading(false);
    setTimeout(() => setSyncStatus(""), 3000);
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !dueDate) return;

    const finalResources = recommendedResources
      .filter((r) => r.selected)
      .map((r) => ({ type: r.type, title: r.title, url: r.url }));

    if (isBackendConnected) {
      try {
        await api.post("/assignments", {
          classId: "33333333-3333-3333-3333-333333333333", 
          title,
          description,
          maxPoints,
          dueDate,
          syllabusWeek,
          resources: finalResources,
          publishToGoogle: publishToGoogle && isGoogleConnected,
        });
        setSuccess("Assignment posted and shared successfully!");
      } catch (err: any) {
        setSuccess("Failed to post coursework to server.");
      }
    } else {
      setSuccess("Demo Assignment distributed to students!");
    }

    setTitle("");
    setDescription("");
    setMaxPoints(100);
    setSyllabusWeek(1);
    setAiTopic("");
    setRecommendedResources([]);
    setTimeout(() => setSuccess(""), 3000);
  };

  const handlePublishNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTopic || !noteContent) return;

    // Auto-capture any unsaved resource input
    const finalNoteResources = [...noteResources];
    if (newResourceTitle && newResourceUrl) {
      finalNoteResources.push({
        type: newResourceType,
        title: newResourceTitle,
        url: newResourceUrl
      });
    }

    if (isBackendConnected) {
      try {
        await api.post("/class-notes", {
          classId: "33333333-3333-3333-3333-333333333333",
          topic: noteTopic,
          content: noteContent,
          resources: finalNoteResources
        });
        setNoteSuccess("Class note published successfully!");
      } catch (err) {
        setNoteSuccess("Failed to publish note to server.");
      }
    } else {
      // Offline fallback: save to localStorage under "mock_class_notes"
      const newMockNote = {
        id: `mock-note-${Date.now()}`,
        topic: noteTopic,
        content: noteContent,
        class: className,
        teacher_name: "Ororo Munroe",
        resources: finalNoteResources,
        created_at: new Date().toISOString()
      };
      
      try {
        const existingNotesStr = localStorage.getItem("mock_class_notes");
        const existingNotes = existingNotesStr ? JSON.parse(existingNotesStr) : [];
        const updatedNotes = [newMockNote, ...existingNotes];
        localStorage.setItem("mock_class_notes", JSON.stringify(updatedNotes));
        setNoteSuccess("Demo Study note shared with class!");
      } catch (err) {
        setNoteSuccess("Failed to save demo note locally.");
      }
    }

    setNoteTopic("");
    setNoteContent("");
    setNoteResources([]);
    setNewResourceTitle("");
    setNewResourceUrl("");
    setTimeout(() => setNoteSuccess(""), 3000);
  };

  return (
    <DashboardLayout role="teacher" title="Coursework & Notes Planner">
      <div className="max-w-3xl mx-auto flex flex-col gap-6">
        
        {/* Intro */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col gap-1.5">
          <h2 className="text-xl font-black text-white">Create & Distribute Materials</h2>
          <p className="text-xs text-gray-400">Design homework assignments using AI or share comprehensive study notes with resource attachments.</p>
        </div>

        {/* Tab Selection */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col gap-6">
          <div className="flex items-center gap-4 border-b border-white/5 pb-3">
            <button
              onClick={() => setActiveFormTab("assignment")}
              className={`text-sm font-bold transition-all px-4 py-2 rounded-xl ${
                activeFormTab === "assignment" ? "bg-primary text-white" : "text-gray-500 hover:text-white"
              }`}
            >
              📝 Create Homework Assignment
            </button>
            <button
              onClick={() => setActiveFormTab("note")}
              className={`text-sm font-bold transition-all px-4 py-2 rounded-xl ${
                activeFormTab === "note" ? "bg-primary text-white" : "text-gray-500 hover:text-white"
              }`}
            >
              📖 Share Study Note Guide
            </button>
          </div>

          {activeFormTab === "assignment" ? (
            <form onSubmit={handleCreateAssignment} className="flex flex-col gap-5">
              
              {/* AI suggestion inputs */}
              <div className="flex flex-col gap-2 p-4 bg-primary/5 rounded-xl border border-primary/20">
                <label className="text-[10px] font-bold text-primary uppercase tracking-wider">AI Coursework Generator</label>
                <p className="text-[11px] text-gray-400">Input a topic to get instant title, outline instructions, and attachments recommendation.</p>
                <div className="flex gap-2 mt-1">
                  <input
                    type="text"
                    placeholder="e.g. Newton's Second Law..."
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-650 focus:outline-none flex-grow"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateAISuggestions}
                    disabled={aiLoading}
                    className="bg-primary hover:bg-primary/80 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all disabled:opacity-50"
                  >
                    {aiLoading ? "Thinking..." : "AI Suggest"}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-300">Assignment Title</label>
                <input
                  type="text"
                  placeholder="Enter title..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-primary/50"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-300">Instructions / Description</label>
                <textarea
                  placeholder="Outline the steps and deliverables for the student..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                  className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-primary/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-300">Target Class</label>
                  <select
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  >
                    <option value="Grade 10 - Mathematics">Grade 10 - Mathematics</option>
                    <option value="Grade 11 - Science">Grade 11 - Science</option>
                    <option value="Grade 12 - Physics">Grade 12 - Physics</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-300">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-300">Max Points</label>
                  <input
                    type="number"
                    value={maxPoints}
                    onChange={(e) => setMaxPoints(Number(e.target.value))}
                    className="bg-background border border-white/10 rounded-xl px-4 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-300">Syllabus Week</label>
                  <input
                    type="number"
                    value={syllabusWeek}
                    onChange={(e) => setSyllabusWeek(Number(e.target.value))}
                    className="bg-background border border-white/10 rounded-xl px-4 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {recommendedResources.length > 0 && (
                <div className="flex flex-col gap-2 p-4 bg-white/5 rounded-xl border border-white/5">
                  <label className="text-xs font-bold text-gray-300">Suggested Media Attachments</label>
                  <div className="flex flex-col gap-2.5">
                    {recommendedResources.map((res, idx) => (
                      <label key={idx} className="flex items-start gap-2.5 text-xs text-white cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={res.selected}
                          onChange={(e) => {
                            const copy = [...recommendedResources];
                            copy[idx].selected = e.target.checked;
                            setRecommendedResources(copy);
                          }}
                          className="mt-0.5 rounded border-white/15 bg-background text-primary focus:ring-0"
                        />
                        <div>
                          <span className="font-bold text-gray-400">
                            {res.type === 'video' ? '🎥 Video: ' : res.type === 'pdf' ? '📄 PDF: ' : '🌐 Website: '}
                          </span>
                          <span className="hover:text-primary transition-colors">{res.title}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {isGoogleConnected && (
                <label className="flex items-center gap-2.5 text-xs text-gray-300 cursor-pointer py-1 select-none">
                  <input
                    type="checkbox"
                    checked={publishToGoogle}
                    onChange={(e) => setPublishToGoogle(e.target.checked)}
                    className="rounded border-white/15 bg-background text-emerald-500 focus:ring-0"
                  />
                  <span className="flex items-center gap-1.5 font-semibold">
                    <img src="https://www.gstatic.com/images/branding/product/1x/classroom_48dp.png" className="w-4 h-4 object-contain" alt="" />
                    Publish directly to Google Classroom coursework
                  </span>
                </label>
              )}

              {success && <p className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl">{success}</p>}

              <button
                type="submit"
                className="bg-gradient-to-r from-primary to-primary-hover text-white text-xs font-bold py-3.5 px-4 rounded-xl transition-all shadow-lg hover:opacity-90 active:scale-[0.99] flex items-center justify-center"
              >
                Distribute Assignment
              </button>
            </form>
          ) : (
            // STUDY NOTE FORM
            <form onSubmit={handlePublishNote} className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-300">Note Topic</label>
                <input
                  type="text"
                  placeholder="e.g. Introduction to Calculus Limits"
                  value={noteTopic}
                  onChange={(e) => setNoteTopic(e.target.value)}
                  className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-primary/50"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-300">Note Content (Markdown supported)</label>
                <textarea
                  placeholder="Write your main topics, formulas, or summaries..."
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  rows={8}
                  className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-primary/50 font-sans"
                  required
                />
              </div>

              {/* Attachments Section */}
              <div className="flex flex-col gap-3 p-4 bg-white/5 rounded-xl border border-white/5">
                <label className="text-xs font-bold text-gray-300">Note Attachments & Links</label>
                
                {noteResources.length > 0 && (
                  <div className="flex flex-col gap-2 mb-2 border-b border-white/5 pb-3">
                    {noteResources.map((res, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-background/50 px-3 py-2 rounded-xl border border-white/5 text-xs text-white">
                        <span className="truncate">
                          {res.type === 'video' ? '🎥 Video: ' : res.type === 'pdf' ? '📄 PDF: ' : '🌐 Website: '} {res.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveNoteResource(idx)}
                          className="text-red-400 hover:text-red-300 font-bold text-xs"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Attachment Title..."
                      value={newResourceTitle}
                      onChange={(e) => setNewResourceTitle(e.target.value)}
                      className="bg-background border border-white/10 rounded-xl px-4 py-2 text-xs text-white placeholder-gray-600 focus:outline-none"
                    />
                    <select
                      value={newResourceType}
                      onChange={(e) => setNewResourceType(e.target.value as any)}
                      className="bg-background border border-white/10 rounded-xl px-4 py-2 text-xs text-white focus:outline-none"
                    >
                      <option value="website">🌐 Website Link</option>
                      <option value="video">🎥 Video Link</option>
                      <option value="pdf">📄 PDF Document</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="URL Link (https://...)"
                      value={newResourceUrl}
                      onChange={(e) => setNewResourceUrl(e.target.value)}
                      className="bg-background border border-white/10 rounded-xl px-4 py-2 text-xs text-white placeholder-gray-600 focus:outline-none flex-grow"
                    />
                    <button
                      type="button"
                      onClick={handleAddNoteResource}
                      className="bg-primary hover:bg-primary/80 border border-primary/30 text-white text-xs font-bold px-4 py-2 rounded-xl"
                    >
                      Add Link
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-300">Share with Class</label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                >
                  <option value="Grade 10 - Mathematics">Grade 10 - Mathematics</option>
                  <option value="Grade 11 - Science">Grade 11 - Science</option>
                  <option value="Grade 12 - Physics">Grade 12 - Physics</option>
                </select>
              </div>

              {noteSuccess && <p className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl">{noteSuccess}</p>}

              <button
                type="submit"
                className="bg-gradient-to-r from-primary to-primary-hover text-white text-xs font-bold py-3.5 px-4 rounded-xl transition-all shadow-lg hover:opacity-90 active:scale-[0.99] flex items-center justify-center"
              >
                Share Study Note with Class
              </button>
            </form>
          )}

        </div>

      </div>
    </DashboardLayout>
  );
}
