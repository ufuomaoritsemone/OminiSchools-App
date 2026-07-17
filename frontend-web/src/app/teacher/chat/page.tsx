"use client";

import { useState } from "react";
import DashboardLayout from "../../../components/DashboardLayout";

interface ChatThread {
  id: string;
  name: string;
  role: string;
  unread?: boolean;
  avatar: string;
  messages: { sender: string; text: string; time: string }[];
}

export default function ChatMessagesPage() {
  const [threads, setThreads] = useState<ChatThread[]>([
    {
      id: "thread-1",
      name: "Scott Summers",
      role: "Student (Grade 10)",
      unread: true,
      avatar: "SS",
      messages: [
        { sender: "student", text: "Hello Ms. Munroe, I had a question about the Newton's Laws assignment resources.", time: "14:02" },
        { sender: "teacher", text: "Hi Scott! Sure, what was the issue?", time: "14:15" },
        { sender: "student", text: "I can't seem to open the AP Physics 1 Chapter 4 textbook PDF. Is there a mirror link?", time: "14:18" }
      ]
    },
    {
      id: "thread-2",
      name: "Charles Xavier",
      role: "Administrator",
      avatar: "CX",
      messages: [
        { sender: "admin", text: "Ms. Munroe, could you submit your workload sync verification checklist by Friday?", time: "09:30" },
        { sender: "teacher", text: "Yes, I will sync everything to Google Classroom today.", time: "10:12" }
      ]
    }
  ]);

  const [activeThreadId, setActiveThreadId] = useState("thread-1");
  const [inputMessage, setInputMessage] = useState("");

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    setThreads((prev) =>
      prev.map((thread) =>
        thread.id === activeThreadId
          ? {
              ...thread,
              messages: [
                ...thread.messages,
                { sender: "teacher", text: inputMessage, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
              ]
            }
          : thread
      )
    );

    setInputMessage("");
  };

  return (
    <DashboardLayout role="teacher" title="School Messaging Center">
      <div className="glass-panel rounded-3xl border border-white/5 overflow-hidden flex h-[620px]">
        
        {/* Left Column - Thread List */}
        <div className="w-80 border-r border-white/5 flex flex-col h-full bg-black/25">
          <div className="p-4 border-b border-white/5">
            <input
              type="text"
              placeholder="Search chat threads..."
              className="w-full bg-background border border-white/10 rounded-xl px-4 py-2 text-xs text-white placeholder-gray-650 focus:outline-none"
            />
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 flex flex-col gap-1.5">
            {threads.map((t) => {
              const isSelected = t.id === activeThreadId;
              const lastMsg = t.messages[t.messages.length - 1];
              return (
                <div
                  key={t.id}
                  onClick={() => {
                    setActiveThreadId(t.id);
                    // clear unread
                    setThreads((prev) => prev.map((th) => th.id === t.id ? { ...th, unread: false } : th));
                  }}
                  className={`p-3 rounded-2xl flex items-center gap-3 cursor-pointer transition-all border ${
                    isSelected
                      ? "bg-primary border-primary/20"
                      : "bg-white/5 hover:bg-white/10 border-transparent"
                  }`}
                >
                  <div className="h-10 w-10 rounded-full bg-white/10 border border-white/10 flex items-center justify-center font-bold text-sm text-white relative">
                    {t.avatar}
                    {t.unread && (
                      <span className="absolute top-0 right-0 h-3 w-3 bg-accent border-2 border-background rounded-full"></span>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white block truncate">{t.name}</span>
                      <span className="text-[9px] text-gray-500 font-semibold">{lastMsg?.time}</span>
                    </div>
                    <span className="text-[10px] text-gray-400 block truncate">{t.role}</span>
                    <p className="text-[10px] text-gray-300 truncate mt-1 leading-snug">{lastMsg?.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column - Chat View */}
        <div className="flex-1 flex flex-col h-full">
          {/* Header */}
          <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/10">
            <div>
              <span className="text-xs font-bold text-white block">{activeThread.name}</span>
              <span className="text-[10px] text-gray-500 font-semibold">{activeThread.role}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 bg-emerald-400 rounded-full"></span>
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Online</span>
            </div>
          </div>

          {/* Messages List */}
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
            {activeThread.messages.map((m, idx) => {
              const isTeacher = m.sender === 'teacher';
              return (
                <div
                  key={idx}
                  className={`flex flex-col max-w-[70%] ${
                    isTeacher ? "self-end items-end" : "self-start items-start"
                  }`}
                >
                  <div
                    className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                      isTeacher
                        ? "bg-primary text-white rounded-tr-none shadow-md shadow-primary/10"
                        : "bg-white/5 text-gray-200 border border-white/5 rounded-tl-none"
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[9px] text-gray-500 font-semibold mt-1.5 px-1">{m.time}</span>
                </div>
              );
            })}
          </div>

          {/* Input Area */}
          <form onSubmit={handleSendMessage} className="p-4 border-t border-white/5 flex gap-2 bg-black/10">
            <input
              type="text"
              placeholder="Type message here..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              className="bg-background border border-white/10 rounded-xl px-4 py-3 text-xs text-white placeholder-gray-600 focus:outline-none flex-grow"
            />
            <button
              type="submit"
              className="bg-primary hover:bg-primary/90 text-white font-bold text-xs px-5 py-3 rounded-xl transition-all shadow-md active:scale-[0.98]"
            >
              Send Message
            </button>
          </form>
        </div>

      </div>
    </DashboardLayout>
  );
}
