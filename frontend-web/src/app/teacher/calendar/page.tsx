"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "../../../components/DashboardLayout";
import { api } from "../../../lib/api";

interface TeacherClass {
  id: string;
  name: string;
  grade_level: string;
  term: string;
}

interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  source: 'local' | 'google';
  teacherName?: string;
  className?: string;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const MOCK_CLASSES: TeacherClass[] = [
  { id: "33333333-3333-3333-3333-333333333333", name: "Mathematics", grade_level: "Grade 10", term: "Fall 2026" },
  { id: "44444444-4444-4444-4444-444444444444", name: "AP Physics", grade_level: "Grade 11", term: "Fall 2026" },
  { id: "55555555-5555-5555-5555-555555555555", name: "Chemistry", grade_level: "Grade 9", term: "Fall 2026" },
];

export default function TeacherCalendarPage() {
  // Class selector
  const [classes, setClasses] = useState<TeacherClass[]>(MOCK_CLASSES);
  const [selectedClassId, setSelectedClassId] = useState<string>(MOCK_CLASSES[0].id);

  const [events, setEvents] = useState<CalendarEvent[]>([
    {
      id: "init-1",
      title: "📖 Limits Introduction",
      description: "Covering one-sided limits and limits at infinity.",
      date: "2026-07-06",
      source: "local",
      teacherName: "Ororo Munroe",
      className: "Mathematics"
    },
    {
      id: "init-2",
      title: "📅 AP Physics Prep Session",
      description: "Google Meet session covering force vectors.",
      date: "2026-07-20",
      source: "google",
      className: "AP Physics"
    }
  ]);

  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(6); // July (0-indexed 6)

  // Scheduling Form
  const [showModal, setShowModal] = useState(false);
  const [selectedDateStr, setSelectedDateStr] = useState("");
  const [eventTitle, setEventTitle] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [syncToGoogle, setSyncToGoogle] = useState(false);
  const [success, setSuccess] = useState("");
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [isBackendConnected, setIsBackendConnected] = useState(true);

  // Active Selected Event View
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  const selectedClass = classes.find(c => c.id === selectedClassId);

  useEffect(() => {
    fetchClasses();
    checkGoogleConnection();
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [selectedClassId]);

  const checkGoogleConnection = async () => {
    try {
      await api.get("/google-classroom/courses");
      setIsGoogleConnected(true);
      setIsBackendConnected(true);
    } catch (e: any) {
      if (e.message?.includes("not connected")) {
        setIsGoogleConnected(false);
      } else {
        setIsBackendConnected(false);
      }
    }
  };

  const fetchClasses = async () => {
    try {
      const data = await api.get("/classes");
      if (data && data.length > 0) {
        const mapped: TeacherClass[] = data.map((c: any) => ({
          id: c.id,
          name: c.name,
          grade_level: c.grade_level,
          term: c.term,
        }));
        setClasses(mapped);
        setSelectedClassId(mapped[0].id);
      }
    } catch (e) {
      // offline fallback — keep MOCK_CLASSES
    }
  };

  const fetchEvents = async () => {
    try {
      const data = await api.get(`/calendar/class/${selectedClassId}`);
      const mapped = data.map((e: any) => ({
        id: e.id,
        title: e.title,
        description: e.description,
        date: e.date,
        source: e.source,
        teacherName: e.teacherName,
        className: selectedClass?.name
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

  const handleDayClick = (dayNum: number) => {
    const monthPadded = String(currentMonth + 1).padStart(2, '0');
    const dayPadded = String(dayNum).padStart(2, '0');
    setSelectedDateStr(`${currentYear}-${monthPadded}-${dayPadded}`);
    setShowModal(true);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle || !selectedDateStr) return;

    if (isBackendConnected) {
      try {
        const created = await api.post("/calendar/event", {
          classId: selectedClassId,
          title: eventTitle,
          description: eventDescription,
          scheduledDate: selectedDateStr,
          syncToGoogle
        });
        const newEvent: CalendarEvent = {
          id: created.id,
          title: created.title,
          description: created.description || undefined,
          date: created.scheduled_date instanceof Date ? created.scheduled_date.toISOString().split("T")[0] : created.scheduled_date,
          source: created.google_event_id ? 'google' : 'local',
          teacherName: "Ororo Munroe",
          className: selectedClass?.name
        };
        setEvents((prev) => [newEvent, ...prev]);
        setSuccess("Syllabus event scheduled successfully!");
      } catch (err) {
        setSuccess("Failed to save event to server.");
      }
    } else {
      const newEvent: CalendarEvent = {
        id: Math.random().toString(),
        title: eventTitle,
        description: eventDescription,
        date: selectedDateStr,
        source: syncToGoogle ? 'google' : 'local',
        teacherName: "Ororo Munroe",
        className: selectedClass?.name
      };
      setEvents((prev) => [newEvent, ...prev]);
      setSuccess("Demo event added to class calendar!");
    }

    setEventTitle("");
    setEventDescription("");
    setSyncToGoogle(false);
    setTimeout(() => {
      setSuccess("");
      setShowModal(false);
    }, 1500);
  };

  // Calendar Math Helpers
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay(); // 0 is Sunday, 6 is Saturday
  
  const cells: { type: 'empty' | 'day'; value: number }[] = [];
  for (let i = 0; i < firstDayIndex; i++) {
    cells.push({ type: 'empty', value: 0 });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ type: 'day', value: d });
  }

  // Group events by day of the month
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
    <DashboardLayout role="teacher" title="Class Calendar & Syllabus Planner">
      <div className="flex flex-col gap-8">
        
        {/* Intro */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-white">Interactive Term Calendar</h2>
              <p className="text-xs text-gray-400">Click on any date cell to schedule syllabus topics and preparation guides.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 bg-primary/20 text-primary border border-primary/30 text-[10px] rounded-full font-semibold">Local Lessons</span>
              <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] rounded-full font-semibold">Google Synced</span>
            </div>
          </div>

          {/* Class Selector */}
          <div className="flex items-center gap-3 border-t border-white/5 pt-4">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">Viewing Class</label>
            <div className="relative flex-1 max-w-xs">
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white font-semibold focus:outline-none focus:border-primary/50 appearance-none cursor-pointer hover:border-white/20 transition-all pr-8"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.grade_level} — {cls.name} ({cls.term})
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
            <span className="text-[10px] text-gray-500 font-medium">{classes.length} class{classes.length !== 1 ? 'es' : ''}</span>
          </div>
        </div>

        {/* Calendar Header Controls */}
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
                  onClick={() => handleDayClick(cell.value)}
                  className="h-28 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-primary/30 rounded-xl p-2.5 cursor-pointer transition-all flex flex-col gap-1.5 overflow-hidden"
                >
                  <span className="text-xs font-bold text-gray-400">{cell.value}</span>
                  <div className="flex flex-col gap-1 overflow-y-auto max-h-[70px]">
                    {dayEvents.map((evt) => (
                      <div
                        key={evt.id}
                        onClick={(e) => {
                          e.stopPropagation(); // prevent opening form
                          setSelectedEvent(evt);
                        }}
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded truncate ${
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

      {/* SCHEDULE EVENT FORM MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreateEvent}
            className="glass-panel max-w-md w-full p-8 rounded-3xl flex flex-col gap-5 border border-white/10 relative shadow-2xl animate-in fade-in zoom-in-95 duration-200"
          >
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="absolute top-5 right-6 text-gray-400 hover:text-white text-xs font-bold bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-xl transition-all"
            >
              Cancel
            </button>

            <div>
              <span className="text-[10px] font-bold text-primary uppercase tracking-wider">Syllabus Planner</span>
              <h2 className="text-lg font-black text-white mt-1">Schedule Lesson Topic</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[9px] text-gray-500 font-semibold">Target Date: {selectedDateStr}</span>
                <span className="text-[9px] text-gray-600">•</span>
                <span className="text-[9px] text-primary font-semibold">{selectedClass ? `${selectedClass.grade_level} — ${selectedClass.name}` : 'No class selected'}</span>
              </div>
            </div>

            <div className="border-t border-white/5 pt-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Lesson Topic / Title</label>
                <input
                  type="text"
                  placeholder="e.g. Week 4: Newton's Third Law"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-primary/50"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Preparation Guidelines</label>
                <textarea
                  placeholder="Tell students what reading material or textbooks to prepare beforehand..."
                  value={eventDescription}
                  onChange={(e) => setEventDescription(e.target.value)}
                  rows={4}
                  className="bg-background border border-white/10 rounded-xl p-3.5 text-xs text-white placeholder-gray-600 focus:outline-none"
                />
              </div>

              {isGoogleConnected && (
                <label className="flex items-center gap-2.5 text-xs text-gray-300 cursor-pointer py-1 select-none">
                  <input
                    type="checkbox"
                    checked={syncToGoogle}
                    onChange={(e) => setSyncToGoogle(e.target.checked)}
                    className="rounded border-white/15 bg-background text-emerald-500 focus:ring-0"
                  />
                  <span className="flex items-center gap-1.5 font-semibold">
                    <img src="https://www.gstatic.com/images/branding/product/1x/classroom_48dp.png" className="w-4 h-4 object-contain" alt="" />
                    Sync onto Google Course Calendar
                  </span>
                </label>
              )}
            </div>

            {success && <p className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl">{success}</p>}

            <button
              type="submit"
              className="bg-primary text-white text-xs font-bold py-3.5 px-4 rounded-xl hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center"
            >
              Schedule Lesson
            </button>
          </form>
        </div>
      )}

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
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] text-gray-500 font-semibold">Date: {selectedEvent.date}</span>
                {selectedEvent.className && (
                  <>
                    <span className="text-[10px] text-gray-600">•</span>
                    <span className="text-[10px] text-primary font-semibold">📚 {selectedEvent.className}</span>
                  </>
                )}
              </div>
            </div>

            {selectedEvent.description && (
              <div className="border-t border-white/5 pt-4">
                <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Preparation Notes</span>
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
