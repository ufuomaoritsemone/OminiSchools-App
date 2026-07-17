"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "../../../components/DashboardLayout";
import { api } from "../../../lib/api";

interface MeritLog {
  id: string;
  studentName: string;
  badgeTitle: string;
  points: number;
  description: string;
  awardedAt: string;
}

export default function BehavioralMeritsPage() {
  const [meritLogs, setMeritLogs] = useState<MeritLog[]>([
    {
      id: "merit-1",
      studentName: "Scott Summers",
      badgeTitle: "Outstanding Collaborator",
      points: 5,
      description: "Awarded by Mrs. Jones for exceptional teamwork during the chemistry group experiment.",
      awardedAt: "2026-07-15"
    },
    {
      id: "merit-2",
      studentName: "Dick Grayson",
      badgeTitle: "Perfect Homework Run",
      points: 10,
      description: "Awarded for submitting 10 consecutive math tasks with 100% scores.",
      awardedAt: "2026-07-10"
    }
  ]);

  const [studentName, setStudentName] = useState("Scott Summers");
  const [badgeTitle, setBadgeTitle] = useState("Inquisitive Mind");
  const [points, setPoints] = useState(5);
  const [description, setDescription] = useState("");
  const [success, setSuccess] = useState("");

  const handleAwardMerit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName || !badgeTitle || !description) return;

    // Simulate API posting
    const newLog: MeritLog = {
      id: Math.random().toString(),
      studentName,
      badgeTitle,
      points,
      description,
      awardedAt: new Date().toISOString().split("T")[0]
    };

    setMeritLogs((prev) => [newLog, ...prev]);
    setSuccess("Merit badge successfully awarded to student!");

    // Clear form
    setDescription("");
    setTimeout(() => setSuccess(""), 3000);
  };

  return (
    <DashboardLayout role="teacher" title="Behavioral Merits">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Award Merit Form */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col gap-4">
          <div>
            <h3 className="text-md font-bold text-white">Award Merit Badge</h3>
            <p className="text-xs text-gray-400">Praise exemplary behavior by awarding point-backed merit badges.</p>
          </div>

          <form onSubmit={handleAwardMerit} className="flex flex-col gap-4 border-t border-white/5 pt-4">
            
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Select Student</label>
              <select
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
              >
                <option value="Scott Summers">Scott Summers (Grade 10)</option>
                <option value="Dick Grayson">Dick Grayson (Grade 10)</option>
                <option value="Jean Grey">Jean Grey (Grade 11)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Badge Title</label>
              <select
                value={badgeTitle}
                onChange={(e) => setBadgeTitle(e.target.value)}
                className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
              >
                <option value="Inquisitive Mind">🏆 Inquisitive Mind</option>
                <option value="Outstanding Collaborator">🏆 Outstanding Collaborator</option>
                <option value="Helpful Peer Helper">🏆 Helpful Peer Helper</option>
                <option value="Exceptional Resilience">🏆 Exceptional Resilience</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Merit Points</label>
              <select
                value={points}
                onChange={(e) => setPoints(Number(e.target.value))}
                className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
              >
                <option value={5}>5 Points (Praise/Helpful)</option>
                <option value={10}>10 Points (Outstanding Work)</option>
                <option value={15}>15 Points (Exemplary Leadership)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Praise Description</label>
              <textarea
                placeholder="Describe what the student did to earn this badge..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="bg-background border border-white/10 rounded-xl p-3.5 text-xs text-white placeholder-gray-600 focus:outline-none"
                required
              />
            </div>

            {success && <p className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl">{success}</p>}

            <button
              type="submit"
              className="bg-primary hover:bg-primary/95 text-white text-xs font-bold py-3 px-4 rounded-xl shadow-lg transition-all active:scale-[0.98] flex items-center justify-center"
            >
              Award Merit Points
            </button>
          </form>
        </div>

        {/* History Log */}
        <div className="glass-panel p-6 rounded-2xl lg:col-span-2 flex flex-col gap-4">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider border-b border-white/5 pb-2">Recent Award Log</span>
          
          <div className="flex flex-col gap-3.5">
            {meritLogs.map((log) => (
              <div key={log.id} className="glass-card p-4 rounded-xl flex flex-col gap-1.5 relative hover:border-primary/20 transition-all border border-white/5">
                <div className="absolute top-4 right-4 px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-[10px] font-black rounded-full border border-yellow-500/30">
                  +{log.points} pts
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">{log.studentName}</span>
                  <span className="text-[10px] text-gray-500">{log.awardedAt}</span>
                </div>
                <span className="text-xs font-bold text-amber-400">{log.badgeTitle}</span>
                <p className="text-xs text-gray-400 leading-relaxed bg-white/5 p-2.5 rounded-lg border border-white/5 mt-0.5">{log.description}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
}
