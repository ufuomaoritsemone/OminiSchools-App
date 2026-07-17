"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { api } from "../lib/api";
import { useTheme } from "./ThemeProvider";

interface DashboardLayoutProps {
  role: 'admin' | 'teacher' | 'student';
  title: string;
  children: React.ReactNode;
}

export default function DashboardLayout({ role, title, children }: DashboardLayoutProps) {
  const [schoolName, setSchoolName] = useState("Loading School...");
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    fetchSchoolInfo();
  }, []);

  const fetchSchoolInfo = async () => {
    if (typeof window !== "undefined") {
      const schoolId = localStorage.getItem("selected_school_id");
      if (!schoolId) {
        setSchoolName("Greenwood Academy (Demo)");
        return;
      }
      try {
        const data = await api.get(`/schools/${schoolId}`);
        setSchoolName(data.name);
      } catch (_) {
        if (schoolId === "11111111-1111-1111-1111-111111111111") {
          setSchoolName("Greenwood Academy (Demo)");
        } else if (schoolId === "22222222-2222-2222-2222-222222222222") {
          setSchoolName("Summit International (Demo)");
        } else {
          setSchoolName("Omni Schools Node");
        }
      }
    }
  };

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("selected_school_id");
      window.location.href = "/";
    }
  };

  const getSidebarLinks = () => {
    switch (role) {
      case "admin":
        return [
          { name: "Analytics Overview", path: "/admin" },
          { name: "Manage Teachers", path: "/admin" },
          { name: "Manage Students", path: "/admin" },
          { name: "Invoices & Billing", path: "/admin" },
          { name: "School Settings", path: "/admin" }
        ];
      case "teacher":
        return [
          { name: "My Classes", path: "/teacher" },
          { name: "Create Notes and Assignment", path: "/teacher/create-assignment" },
          { name: "Grading Center", path: "/teacher/grading" },
          { name: "Behavioral Merits", path: "/teacher/merits" },
          { name: "Chat Messages", path: "/teacher/chat" },
          { name: "Class Calendar", path: "/teacher/calendar" }
        ];
      case "student":
        return [
          { name: "My Class Coursework", path: "/student" },
          { name: "Class Calendar", path: "/student/calendar" },
          { name: "Submit Assignment", path: "/student" },
          { name: "Grade History", path: "/student" },
          { name: "Merits & Badges", path: "/student" },
          { name: "Tuition Invoice", path: "/student" }
        ];
    }
  };

  const links = getSidebarLinks();

  return (
    <div className="min-h-screen flex text-gray-100 bg-background relative overflow-hidden">
      <div className="absolute top-0 left-0 w-80 h-80 bg-primary/10 rounded-full blur-3xl -z-10"></div>
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-accent/5 rounded-full blur-3xl -z-10"></div>

      <aside className="w-64 glass-panel border-r border-white/5 flex flex-col justify-between hidden md:flex z-20">
        <div className="flex flex-col">
          <div className="p-6 border-b border-white/5 flex items-center gap-3">
            <span className="text-sm font-black tracking-widest bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent uppercase">
              OmniSchools
            </span>
          </div>

          <nav className="p-4 flex flex-col gap-1">
            {links.map((link, idx) => {
              const isActive = pathname === link.path;
              return (
                <Link
                  key={idx}
                  href={link.path}
                  className={`w-full text-left px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all block ${
                    isActive
                      ? "bg-primary text-white shadow-md shadow-primary/20"
                      : "text-gray-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/5 flex flex-col gap-2">
          <div className="px-4 py-2 rounded-lg bg-white/5 text-[11px] text-gray-400 text-center truncate font-medium">
            🏫 {schoolName}
          </div>
          <button
            onClick={handleLogout}
            className="w-full text-left px-4 py-3 rounded-xl text-xs font-bold text-red-400 hover:bg-red-500/10 transition-colors flex items-center gap-2"
          >
            ↩ Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 z-10">
        <header className="h-16 glass-panel border-b border-white/5 px-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-bold text-white tracking-wide">{title}</h2>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="md:hidden text-xs font-semibold px-3 py-1 bg-white/5 rounded-full text-gray-400">
              {schoolName}
            </div>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="relative h-9 w-9 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 hover:border-primary/30 flex items-center justify-center transition-all duration-300 group"
            >
              {/* Sun icon (shown in dark mode — click to go light) */}
              <svg
                className={`w-4 h-4 absolute transition-all duration-300 ${
                  theme === 'dark'
                    ? 'opacity-100 rotate-0 scale-100 text-amber-400'
                    : 'opacity-0 rotate-90 scale-50 text-amber-400'
                }`}
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              {/* Moon icon (shown in light mode — click to go dark) */}
              <svg
                className={`w-4 h-4 absolute transition-all duration-300 ${
                  theme === 'light'
                    ? 'opacity-100 rotate-0 scale-100 text-indigo-500'
                    : 'opacity-0 -rotate-90 scale-50 text-indigo-500'
                }`}
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            </button>

            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <span className="text-xs font-bold block text-white">Guest User</span>
                <span className="text-[9px] text-gray-500 font-semibold uppercase tracking-wider">{role} role</span>
              </div>
              <div className="h-9 w-9 rounded-full bg-white/10 border border-white/10 flex items-center justify-center font-bold text-xs text-primary">
                GU
              </div>
            </div>
          </div>
        </header>

        <main className="p-6 md:p-8 flex-1 overflow-y-auto max-w-[1400px]">
          {children}
        </main>
      </div>
    </div>
  );
}
