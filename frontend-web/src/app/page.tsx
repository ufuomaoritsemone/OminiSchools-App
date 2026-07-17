"use client";

import { useEffect, useState } from "react";
import { api, setSelectedSchoolId, setAuthToken, clearAuth } from "../lib/api";
import { useTheme } from "../components/ThemeProvider";

interface School {
  id: string;
  name: string;
  domain?: string;
}

export default function Home() {
  const [schools, setSchools] = useState<School[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newSchoolName, setNewSchoolName] = useState("");
  const [newSchoolDomain, setNewSchoolDomain] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isBackendConnected, setIsBackendConnected] = useState(true);
  const { theme, toggleTheme } = useTheme();

  const mockSchools: School[] = [
    { id: "11111111-1111-1111-1111-111111111111", name: "Greenwood Academy", domain: "greenwood.edu" },
    { id: "22222222-2222-2222-2222-222222222222", name: "Summit International", domain: "summit.school" }
  ];

  useEffect(() => {
    // Clear previous sessions when hitting the login screen
    clearAuth();
    fetchSchools();
  }, []);

  const fetchSchools = async () => {
    try {
      const data = await api.get("/schools");
      setSchools(data);
      setIsBackendConnected(true);
    } catch (err) {
      console.log("Backend offline, using mock data:", err);
      setIsBackendConnected(false);
      setSchools(mockSchools);
    }
  };

  const handleRegisterSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!newSchoolName) {
      setError("School name is required");
      return;
    }

    try {
      const created = await api.post("/schools", {
        name: newSchoolName,
        domain: newSchoolDomain || undefined,
      });
      setSuccess(`Successfully registered ${created.name}!`);
      setNewSchoolName("");
      setNewSchoolDomain("");
      fetchSchools();
    } catch (err: any) {
      setError(err.message || "Failed to register school. Make sure backend is running.");
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!email) {
      setError("Please enter your email address");
      return;
    }

    if (isBackendConnected) {
      try {
        const data = await api.post("/auth/login", { email, password });
        setAuthToken(data.access_token);
        setSelectedSchoolId(data.user.schoolId);
        setSuccess(`Logging in as ${data.user.firstName}...`);
        setTimeout(() => {
          window.location.href = `/${data.user.role}`;
        }, 800);
      } catch (err: any) {
        setError(err.message || "Failed to log in. Please check your credentials.");
      }
    } else {
      // Demo Offline Mode Fallback
      const mockUsers = [
        { email: "admin@greenwood.edu", role: "admin", schoolId: "11111111-1111-1111-1111-111111111111", name: "Charles Xavier" },
        { email: "ororo.munroe@greenwood.edu", role: "teacher", schoolId: "11111111-1111-1111-1111-111111111111", name: "Ororo Munroe" },
        { email: "scott.summers@greenwood.edu", role: "student", schoolId: "11111111-1111-1111-1111-111111111111", name: "Scott Summers" },
        { email: "director@summit.school", role: "admin", schoolId: "22222222-2222-2222-2222-222222222222", name: "Bruce Wayne" },
        { email: "selina.kyle@summit.school", role: "teacher", schoolId: "22222222-2222-2222-2222-222222222222", name: "Selina Kyle" },
        { email: "dick.grayson@summit.school", role: "student", schoolId: "22222222-2222-2222-2222-222222222222", name: "Dick Grayson" },
      ];

      const matchedUser = mockUsers.find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase()
      );

      if (matchedUser) {
        setSelectedSchoolId(matchedUser.schoolId);
        setAuthToken("demo-token-12345");
        setSuccess(`Demo Logged in as ${matchedUser.name}!`);
        setTimeout(() => {
          window.location.href = `/${matchedUser.role}`;
        }, 800);
      } else {
        setError("Demo User not found. Try 'admin@greenwood.edu' or 'director@summit.school'.");
      }
    }
  };

  const handleGoogleSignIn = () => {
    setError("");
    setSuccess("");
    if (isBackendConnected) {
      window.location.href = `http://localhost:3000/api/google-classroom/auth-url`; 
    } else {
      // Offline fallback: auto-login as Ororo Munroe (Teacher)
      setSelectedSchoolId("11111111-1111-1111-1111-111111111111");
      setAuthToken("demo-token-12345");
      setSuccess("Logging in via Google SSO as Ororo Munroe...");
      setTimeout(() => {
        window.location.href = "/teacher";
      }, 800);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 sm:p-24 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl -z-10 animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl -z-10 animate-pulse" style={{ animationDelay: '2s' }}></div>

      {/* Floating Theme Toggle */}
      <button
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed top-5 right-5 z-50 h-10 w-10 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 hover:border-primary/30 flex items-center justify-center transition-all duration-300"
      >
        <svg
          className={`w-4.5 h-4.5 absolute transition-all duration-300 ${
            theme === 'dark'
              ? 'opacity-100 rotate-0 scale-100 text-amber-400'
              : 'opacity-0 rotate-90 scale-50 text-amber-400'
          }`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
        <svg
          className={`w-4.5 h-4.5 absolute transition-all duration-300 ${
            theme === 'light'
              ? 'opacity-100 rotate-0 scale-100 text-indigo-500'
              : 'opacity-0 -rotate-90 scale-50 text-indigo-500'
          }`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
      </button>

      <div className="w-full max-w-4xl flex flex-col gap-8 z-10">
        
        <div className="text-center flex flex-col items-center gap-2">
          <div className="mb-4">
            <img src="/logo.png" alt="Omni Schools Logo" className="h-32 w-auto object-contain" />
          </div>
          <p className="text-gray-400 max-w-md text-sm sm:text-base">
            The next-generation multi-tenant platform for schools, teachers, students, and parents.
          </p>
          
          {!isBackendConnected && (
            <div className="mt-4 px-4 py-2 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
              ⚡ Backend connection offline. Running in Demo Mode with mock data.
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          <div className="glass-panel p-8 rounded-3xl flex flex-col gap-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-primary/10 to-transparent rounded-bl-full"></div>
            <div>
              <h2 className="text-2xl font-bold text-white mb-1">Portal Sign In</h2>
              <p className="text-xs text-gray-400">Enter your credentials to access your school dashboard.</p>
            </div>

            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400 tracking-wider uppercase">Email Address</label>
                <input
                  type="email"
                  placeholder="e.g., admin@greenwood.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-background border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-650 focus:outline-none focus:border-primary/50 transition-colors"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400 tracking-wider uppercase">Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-background border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-650 focus:outline-none focus:border-primary/50 transition-colors"
                />
              </div>

              {error && <p className="text-xs font-semibold text-red-400 mt-1">{error}</p>}
              {success && <p className="text-xs font-semibold text-emerald-400 mt-1">{success}</p>}

              <button
                type="submit"
                className="mt-2 bg-gradient-to-r from-primary to-primary-hover text-white text-sm font-semibold py-3 px-6 rounded-xl hover:opacity-90 transition-opacity active:scale-[0.98] transition-transform duration-100 flex items-center justify-center gap-2"
              >
                Sign In
              </button>

              <div className="relative my-1.5 flex items-center justify-center">
                <div className="border-t border-white/10 w-full"></div>
                <span className="absolute bg-background/90 px-3 text-[10px] uppercase font-bold text-gray-500 tracking-wider">Or</span>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold py-3 px-6 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <img src="https://www.gstatic.com/images/branding/product/1x/gsa_48dp.png" className="w-4 h-4" alt="Google Logo" />
                Sign In with Google
              </button>
            </form>
          </div>

          <div className="glass-panel p-8 rounded-3xl flex flex-col gap-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-secondary/10 to-transparent rounded-bl-full"></div>
            <div>
              <h2 className="text-2xl font-bold text-white mb-1">Register School</h2>
              <p className="text-xs text-gray-400">Add a new tenant school node to the system database.</p>
            </div>

            <form onSubmit={handleRegisterSchool} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400 tracking-wider uppercase">School Name</label>
                <input
                  type="text"
                  placeholder="e.g., Summit International School"
                  value={newSchoolName}
                  onChange={(e) => setNewSchoolName(e.target.value)}
                  className="bg-background border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-secondary/50 transition-colors"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400 tracking-wider uppercase">Domain (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g., summit.school"
                  value={newSchoolDomain}
                  onChange={(e) => setNewSchoolDomain(e.target.value)}
                  className="bg-background border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-secondary/50 transition-colors"
                />
              </div>

              {error && <p className="text-xs font-semibold text-red-400 mt-1">{error}</p>}
              {success && <p className="text-xs font-semibold text-emerald-400 mt-1">{success}</p>}

              <button
                type="submit"
                className="mt-2 bg-gradient-to-r from-secondary to-secondary/80 text-white text-sm font-semibold py-3 px-6 rounded-xl hover:opacity-90 transition-opacity active:scale-[0.98] transition-transform duration-100 flex items-center justify-center gap-2"
              >
                Register School
              </button>
            </form>
          </div>

        </div>

        <div className="text-center text-xs text-gray-600 mt-4">
          Omni Schools Management Console &copy; 2026. Made with Advanced Agentic Coding.
        </div>
      </div>
    </main>
  );
}
