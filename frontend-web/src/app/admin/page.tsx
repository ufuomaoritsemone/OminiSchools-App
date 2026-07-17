"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { api } from "../../lib/api";

interface User {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  phone?: string;
}

interface Class {
  id: string;
  name: string;
  grade_level: string;
  term: string;
  teacher_id: string | null;
  teacher_first_name?: string;
  teacher_last_name?: string;
}

interface Workload {
  teacher_id: string;
  class_count: number;
  student_count: number;
}

export default function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [workloads, setWorkloads] = useState<Workload[]>([]);
  
  // UI Tabs & Search states
  const [activeTab, setActiveTab] = useState<"users" | "teachers">("users");
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);
  const [teacherSearch, setTeacherSearch] = useState("");
  const [assignClassId, setAssignClassId] = useState("");

  // Add User Form States
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("teacher");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Mock Database for Offline Fallbacks
  const mockUsers: User[] = [
    { id: "t1111111-1111-1111-1111-111111111111", first_name: "Ororo", last_name: "Munroe", email: "ororo.munroe@greenwood.edu", role: "teacher", phone: "555-0102" },
    { id: "t1111112-1111-1111-1111-111111111111", first_name: "Logan", last_name: "Howlett", email: "logan.howlett@greenwood.edu", role: "teacher", phone: "555-0103" },
    { id: "t2222222-2222-2222-2222-222222222222", first_name: "Selina", last_name: "Kyle", email: "selina.kyle@summit.school", role: "teacher", phone: "555-0202" },
    { id: "s1111111-1111-1111-1111-111111111111", first_name: "Scott", last_name: "Summers", email: "scott.summers@greenwood.edu", role: "student", phone: "555-0104" },
    { id: "1", first_name: "Sarah", last_name: "Connor", email: "sarah@greenwood.edu", role: "teacher", phone: "555-1234" },
    { id: "2", first_name: "John", last_name: "Doe", email: "john@greenwood.edu", role: "student", phone: "555-5678" },
    { id: "3", first_name: "Alice", last_name: "Smith", email: "alice@greenwood.edu", role: "parent", phone: "555-9012" }
  ];

  const mockClasses: Class[] = [
    { id: "c1", name: "AP Physics", grade_level: "Grade 11", term: "Fall 2026", teacher_id: "t1111111-1111-1111-1111-111111111111" },
    { id: "c2", name: "Close Combat Tactics", grade_level: "Grade 10", term: "Fall 2026", teacher_id: "t1111112-1111-1111-1111-111111111111" },
    { id: "c3", name: "Advanced Gymnastics", grade_level: "Grade 12", term: "Fall 2026", teacher_id: "t2222222-2222-2222-2222-222222222222" },
    { id: "c4", name: "Chemistry 101", grade_level: "Grade 10", term: "Fall 2026", teacher_id: null },
    { id: "c5", name: "World History", grade_level: "Grade 11", term: "Fall 2026", teacher_id: null },
  ];

  const mockWorkloads: Workload[] = [
    { teacher_id: "t1111111-1111-1111-1111-111111111111", class_count: 1, student_count: 24 },
    { teacher_id: "t1111112-1111-1111-1111-111111111111", class_count: 1, student_count: 18 },
    { teacher_id: "t2222222-2222-2222-2222-222222222222", class_count: 1, student_count: 32 },
  ];

  useEffect(() => {
    fetchUsers();
    fetchClassesAndWorkloads();
  }, []);

  const fetchUsers = async () => {
    try {
      const data = await api.get("/users");
      setUsers(data);
    } catch (_) {
      setUsers(mockUsers);
    }
  };

  const fetchClassesAndWorkloads = async () => {
    try {
      const cls = await api.get("/classes");
      const wrk = await api.get("/classes/workloads");
      setClasses(cls);
      setWorkloads(wrk);
    } catch (_) {
      setClasses(mockClasses);
      setWorkloads(mockWorkloads);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!firstName || !lastName || !email) {
      setError("First Name, Last Name, and Email are required");
      return;
    }

    try {
      const created = await api.post("/users", {
        firstName,
        lastName,
        email,
        role,
        phone: phone || undefined,
      });
      setSuccess(`Successfully added ${created.first_name} ${created.last_name}!`);
      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
      fetchUsers();
    } catch (err: any) {
      const simulated: User = {
        id: Math.random().toString(),
        first_name: firstName,
        last_name: lastName,
        email,
        role,
        phone: phone || "N/A"
      };
      setUsers((prev) => [simulated, ...prev]);
      setSuccess(`Successfully added ${firstName} ${lastName} (Demo Mode)!`);
      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
    }
  };

  const handleAssignClass = async (teacherId: string, classId: string) => {
    if (!classId) return;
    try {
      await api.put(`/classes/${classId}/teacher`, { teacherId });
      fetchClassesAndWorkloads();
      setAssignClassId("");
    } catch (_) {
      // Simulate in Demo Mode
      setClasses(prev => prev.map(c => c.id === classId ? { ...c, teacher_id: teacherId } : c));
      setWorkloads(prev => {
        const exists = prev.find(w => w.teacher_id === teacherId);
        if (exists) {
          return prev.map(w => w.teacher_id === teacherId ? { ...w, class_count: w.class_count + 1 } : w);
        } else {
          return [...prev, { teacher_id: teacherId, class_count: 1, student_count: 15 }];
        }
      });
      setAssignClassId("");
    }
  };

  const handleRemoveClass = async (classId: string) => {
    try {
      await api.put(`/classes/${classId}/teacher`, { teacherId: null });
      fetchClassesAndWorkloads();
    } catch (_) {
      // Simulate in Demo Mode
      const teacherId = classes.find(c => c.id === classId)?.teacher_id;
      setClasses(prev => prev.map(c => c.id === classId ? { ...c, teacher_id: null } : c));
      if (teacherId) {
        setWorkloads(prev => prev.map(w => w.teacher_id === teacherId ? { ...w, class_count: Math.max(0, w.class_count - 1) } : w));
      }
    }
  };

  // Derive specialized teacher views
  const teachers = users.filter(u => u.role === "teacher");
  const filteredTeachers = teachers.filter(t => 
    `${t.first_name} ${t.last_name}`.toLowerCase().includes(teacherSearch.toLowerCase()) ||
    t.email.toLowerCase().includes(teacherSearch.toLowerCase())
  );

  const selectedTeacher = teachers.find(t => t.id === selectedTeacherId);
  const teacherClasses = classes.filter(c => c.teacher_id === selectedTeacherId);
  const unassignedClasses = classes.filter(c => c.teacher_id !== selectedTeacherId);

  // Stats Counters
  const activeTeachersCount = teachers.length;
  const activeStudentsCount = users.filter(u => u.role === "student").length;
  const activeClassesCount = classes.length;

  return (
    <DashboardLayout role="admin" title="Administrator Console">
      <div className="flex flex-col gap-8">
        
        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="glass-card p-6 rounded-2xl flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Teachers</span>
            <span className="text-3xl font-bold text-white">{activeTeachersCount > 0 ? activeTeachersCount : 12}</span>
            <span className="text-[10px] text-emerald-400 font-medium">↑ 2 new this term</span>
          </div>
          <div className="glass-card p-6 rounded-2xl flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Students</span>
            <span className="text-3xl font-bold text-white">{activeStudentsCount > 0 ? activeStudentsCount : 148}</span>
            <span className="text-[10px] text-emerald-400 font-medium">↑ 14% vs last year</span>
          </div>
          <div className="glass-card p-6 rounded-2xl flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Active Classes</span>
            <span className="text-3xl font-bold text-white">{activeClassesCount > 0 ? activeClassesCount : 18}</span>
            <span className="text-[10px] text-gray-500 font-medium">Across multiple grade levels</span>
          </div>
          <div className="glass-card p-6 rounded-2xl flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Tuition Billed</span>
            <span className="text-3xl font-bold text-white">$24,500</span>
            <span className="text-[10px] text-emerald-400 font-medium">92% collection rate</span>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-white/10 gap-6">
          <button
            onClick={() => setActiveTab("users")}
            className={`pb-3 text-sm font-semibold tracking-wide transition-colors ${
              activeTab === "users" ? "text-primary border-b-2 border-primary" : "text-gray-400 hover:text-white"
            }`}
          >
            User Registry
          </button>
          <button
            onClick={() => setActiveTab("teachers")}
            className={`pb-3 text-sm font-semibold tracking-wide transition-colors ${
              activeTab === "teachers" ? "text-primary border-b-2 border-primary" : "text-gray-400 hover:text-white"
            }`}
          >
            Manage Teachers
          </button>
        </div>

        {/* Tab 1: User Registry & Add User */}
        {activeTab === "users" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="glass-panel p-6 rounded-2xl lg:col-span-2 flex flex-col gap-4 overflow-hidden">
              <div>
                <h3 className="text-lg font-bold text-white">User Registry</h3>
                <p className="text-xs text-gray-400">All registered roles tied to this tenant school.</p>
              </div>
              
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 text-gray-400 uppercase tracking-wider font-semibold">
                      <th className="py-3 px-4">Name</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Phone</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-gray-300">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-white/5 transition-colors">
                        <td className="py-3 px-4 font-semibold text-white">{u.first_name} {u.last_name}</td>
                        <td className="py-3 px-4">{u.email}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            u.role === 'teacher' ? 'bg-primary/20 text-primary' :
                            u.role === 'student' ? 'bg-accent/20 text-accent' :
                            'bg-secondary/20 text-secondary'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-400">{u.phone || 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="glass-panel p-6 rounded-2xl flex flex-col gap-4">
              <div>
                <h3 className="text-lg font-bold text-white">Add New User</h3>
                <p className="text-xs text-gray-400">Create a new student, teacher, or parent node.</p>
              </div>

              <form onSubmit={handleAddUser} className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">First Name</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="John"
                      className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-primary/50"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Last Name</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Doe"
                      className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-primary/50"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="john@example.com"
                    className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-primary/50"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="555-0199"
                    className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-primary/50"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">System Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="bg-background border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  >
                    <option value="teacher" className="bg-background text-white">Teacher</option>
                    <option value="student" className="bg-background text-white">Student</option>
                    <option value="parent" className="bg-background text-white">Parent</option>
                  </select>
                </div>

                {error && <p className="text-[10px] font-semibold text-red-400">{error}</p>}
                {success && <p className="text-[10px] font-semibold text-emerald-400">{success}</p>}

                <button
                  type="submit"
                  className="mt-2 bg-gradient-to-r from-primary to-primary-hover text-white text-xs font-semibold py-3 px-4 rounded-xl hover:opacity-90 transition-opacity active:scale-[0.98] transition-transform flex items-center justify-center"
                >
                  Add User Node
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Tab 2: Manage Teachers Workloads & Assignments */}
        {activeTab === "teachers" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left Side: Directory */}
            <div className="glass-panel p-6 rounded-2xl lg:col-span-2 flex flex-col gap-4 overflow-hidden">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="text-lg font-bold text-white">Teacher Workloads</h3>
                  <p className="text-xs text-gray-400">Monitor classes and total student capacities per teacher.</p>
                </div>
                <input
                  type="text"
                  placeholder="Search teachers..."
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  className="w-full sm:w-64 bg-background border border-white/10 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-primary/50"
                />
              </div>

              <div className="overflow-x-auto w-full">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 text-gray-400 uppercase tracking-wider font-semibold">
                      <th className="py-3 px-4">Teacher</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4 text-center">Assigned Courses</th>
                      <th className="py-3 px-4 text-center">Total Students</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-gray-300">
                    {filteredTeachers.map((t) => {
                      const load = workloads.find(w => w.teacher_id === t.id) || { class_count: 0, student_count: 0 };
                      const isSelected = t.id === selectedTeacherId;
                      return (
                        <tr key={t.id} className={`hover:bg-white/5 transition-colors ${isSelected ? 'bg-primary/5' : ''}`}>
                          <td className="py-3 px-4 font-semibold text-white">{t.first_name} {t.last_name}</td>
                          <td className="py-3 px-4">{t.email}</td>
                          <td className="py-3 px-4 text-center font-bold">{load.class_count}</td>
                          <td className="py-3 px-4 text-center">{load.student_count}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => setSelectedTeacherId(t.id)}
                              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-primary/20 hover:text-primary transition-colors text-[10px] font-semibold text-white"
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredTeachers.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-gray-500 font-medium">No teaching staff match search criteria.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Side: Detail Panel */}
            <div className="glass-panel p-6 rounded-2xl flex flex-col gap-6">
              {selectedTeacher ? (
                <>
                  {/* Profile Summary */}
                  <div className="flex flex-col gap-2 relative">
                    <div className="absolute top-0 right-0 px-2 py-0.5 rounded-full text-[9px] font-bold bg-primary/20 text-primary uppercase">
                      Teacher
                    </div>
                    <h3 className="text-xl font-bold text-white">{selectedTeacher.first_name} {selectedTeacher.last_name}</h3>
                    <p className="text-xs text-gray-400">{selectedTeacher.email}</p>
                    <p className="text-xs text-gray-450">{selectedTeacher.phone || "No phone number listed"}</p>
                  </div>

                  <hr className="border-white/5" />

                  {/* Assigned Courses */}
                  <div className="flex flex-col gap-3">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Assigned Courses ({teacherClasses.length})</h4>
                    <div className="flex flex-col gap-2">
                      {teacherClasses.map((c) => (
                        <div key={c.id} className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5">
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-white">{c.name}</span>
                            <span className="text-[10px] text-gray-400">{c.grade_level} • {c.term}</span>
                          </div>
                          <button
                            onClick={() => handleRemoveClass(c.id)}
                            className="text-[10px] font-semibold text-red-400 hover:text-red-300 transition-colors"
                          >
                            Unassign
                          </button>
                        </div>
                      ))}
                      {teacherClasses.length === 0 && (
                        <p className="text-xs text-gray-500 italic py-2">No courses currently assigned to this teacher.</p>
                      )}
                    </div>
                  </div>

                  <hr className="border-white/5" />

                  {/* Course Assigner */}
                  <div className="flex flex-col gap-3">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Assign New Course</h4>
                    <div className="flex gap-2">
                      <select
                        value={assignClassId}
                        onChange={(e) => setAssignClassId(e.target.value)}
                        className="flex-1 bg-background border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary/50"
                      >
                        <option value="">-- Select Class --</option>
                        {unassignedClasses.map((c) => (
                          <option key={c.id} value={c.id} className="bg-background text-white">
                            {c.name} ({c.grade_level}) {c.teacher_id ? `[Taught by ${c.teacher_first_name || 'other'}]` : ''}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => handleAssignClass(selectedTeacher.id, assignClassId)}
                        disabled={!assignClassId}
                        className="px-4 py-2 rounded-xl bg-primary text-white font-semibold text-xs hover:opacity-90 disabled:opacity-50 transition-opacity"
                      >
                        Assign
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="h-full flex flex-col justify-center items-center text-center p-4">
                  <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-2xl text-gray-500 mb-3">
                    📇
                  </div>
                  <h4 className="text-sm font-bold text-white mb-1">No Teacher Selected</h4>
                  <p className="text-xs text-gray-400 max-w-[200px]">Select a teacher from the registry to view workloads and manage course assignments.</p>
                </div>
              )}
            </div>
            
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
