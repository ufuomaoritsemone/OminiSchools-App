"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "../../../components/DashboardLayout";
import { api } from "../../../lib/api";

interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  source: 'local' | 'google';
  teacherName?: string;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export default function StudentCalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([
    {
      id: "init-1",
      title: "📖 Limits Introduction",
      description: "Covering one-sided limits and limits at infinity.",
      date: "2026-07-06",
      source: "local",
      teacherName: "Ororo Munroe"
    },
    {
      id: "init-2",
      title: "📅 AP Physics Prep Session",
      description: "Online Google Meet revision session covering force vectors.",
      date: "2026-07-20",
      source: "google"
    }
  ]);

  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(6); // July
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const data = await api.get("/calendar/class/33333333-3333-3333-3333-333333333333");
      const mapped = data.map((e: any) => ({
        id: e.id,
        title: e.title,
        description: e.description,
        date: e.date,
        source: e.source,
        teacherName: e.teacherName
      }));
      setEvents((prev) => {
        const unique = [...mapped];
        prev.forEach(item => {
          if (!unique.some(u => u.id === item.id)) {
            unique.push(item);
          }
        });
        return unique;
      });
    } catch (e) {
      // offline fallback
    }
  };

  // Calendar Math Helpers
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();

  const cells: { type: 'empty' | 'day'; value: number }[] = [];
  for (let i = 0; i < firstDayIndex; i++) {
    cells.push({ type: 'empty', value: 0 });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ type: 'day', value: d });
  }

  const getEventsForDate = (dayNum: number) => {
    const monthPadded = String(currentMonth + 1).padStart(2, '0');
    const dayPadded = String(dayNum).padStart(2, '0');
    const dateStr = `${currentYear}-${monthPadded}-${dayPadded}`;
    return events.filter(e => e.date === dateStr);
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  return (
    <DashboardLayout role="student" title="Class Calendar">
      <div className="flex flex-col gap-8">
        
        {/* Intro */}
        <div className="glass-panel p-6 rounded-2xl">
          <h2 className="text-xl font-black text-white">My Academic Calendar</h2>
          <p className="text-xs text-gray-400">Track scheduled course sessions, syllabus outlines, and Google Classroom calendar milestones.</p>
        </div>

        {/* Calendar Grid */}
        <div className="glass-panel p-6 rounded-2xl">
          <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6">
            <h3 className="text-lg font-black text-white">{MONTH_NAMES[currentMonth]} {currentYear}</h3>
            <div className="flex gap-2">
              <button
                onClick={handlePrevMonth}
                className="bg-white/5 hover:bg-white/10 text-white font-bold px-4 py-2 rounded-xl text-xs transition-all"
              >
                &larr; Prev
              </button>
              <button
                onClick={handleNextMonth}
                className="bg-white/5 hover:bg-white/10 text-white font-bold px-4 py-2 rounded-xl text-xs transition-all"
              >
                Next &rarr;
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-gray-500 uppercase tracking-wider mb-2.5">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Grid Cells */}
          <div className="grid grid-cols-7 gap-2">
            {cells.map((cell, idx) => {
              if (cell.type === 'empty') {
                return <div key={`empty-${idx}`} className="h-28 bg-white/[0.01] rounded-xl border border-transparent"></div>;
              }

              const dayEvents = getEventsForDate(cell.value);

              return (
                <div
                  key={`day-${cell.value}`}
                  className="h-28 bg-white/5 border border-white/5 rounded-xl p-2.5 flex flex-col gap-1.5 overflow-hidden"
                >
                  <span className="text-xs font-bold text-gray-400">{cell.value}</span>
                  <div className="flex flex-col gap-1 overflow-y-auto max-h-[70px]">
                    {dayEvents.map((evt) => (
                      <div
                        key={evt.id}
                        onClick={() => setSelectedEvent(evt)}
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded truncate cursor-pointer hover:opacity-80 transition-opacity ${
                          evt.source === 'google' 
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20' 
                            : 'bg-primary/20 text-primary border border-primary/20'
                        }`}
                      >
                        {evt.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* EVENT DETAIL VIEW MODAL */}
      {selectedEvent && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="glass-panel max-w-md w-full p-8 rounded-3xl flex flex-col gap-5 border border-white/10 relative shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setSelectedEvent(null)}
              className="absolute top-5 right-6 text-gray-400 hover:text-white text-xs font-bold bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-xl"
            >
              Close
            </button>

            <div>
              <span className={`px-2 py-0.5 rounded text-[9px] font-bold inline-block border ${
                selectedEvent.source === 'google' 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                  : 'bg-primary/10 text-primary border-primary/20'
              }`}>
                {selectedEvent.source === 'google' ? 'Google Calendar Sync' : 'Local Syllabus Schedule'}
              </span>
              <h2 className="text-lg font-black text-white mt-2">{selectedEvent.title}</h2>
              <span className="text-[10px] text-gray-500 font-semibold block mt-0.5">Date: {selectedEvent.date}</span>
            </div>

            {selectedEvent.description && (
              <div className="border-t border-white/5 pt-4">
                <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Preparation Instructions</span>
                <p className="text-xs text-gray-300 leading-relaxed bg-white/5 p-3.5 rounded-xl border border-white/5 mt-1">
                  {selectedEvent.description}
                </p>
              </div>
            )}

            {selectedEvent.teacherName && (
              <span className="text-[10px] text-gray-500 font-semibold">Scheduled by {selectedEvent.teacherName}</span>
            )}
          </div>
        </div>
      )}

    </DashboardLayout>
  );
}
