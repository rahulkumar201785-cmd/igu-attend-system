import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, orderBy, query, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { DashboardShell, StatCard } from "@/components/Sidebar";
import { Users, BookOpen, CheckCircle2, Percent, Download, Loader2 } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Admin Dashboard | IGU" }] }),
  component: () => (
    <ProtectedRoute requiredRole="admin">
      <AdminDashboard />
    </ProtectedRoute>
  ),
});

function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [s, c, a] = await Promise.all([
          getDocs(collection(db(), "students")),
          getDocs(collection(db(), "classes")),
          getDocs(
            query(collection(db(), "attendance"), orderBy("timestamp", "desc"), limit(200)),
          ),
        ]);
        setStudents(s.docs.map((d) => ({ id: d.id, ...d.data() })));
        setClasses(c.docs.map((d) => ({ id: d.id, ...d.data() })));
        setAttendance(a.docs.map((d) => ({ id: d.id, ...d.data() })));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const presentCount = attendance.filter((a) => a.status === "present").length;
  const totalPossible = students.length * Math.max(classes.length, 1);
  const percentage = totalPossible
    ? Math.round((presentCount / totalPossible) * 100)
    : 0;

  const byClass = useMemo(() => {
    const m = new Map<string, number>();
    attendance.forEach((a) => m.set(a.className, (m.get(a.className) ?? 0) + 1));
    return Array.from(m.entries()).map(([name, count]) => ({ name, count }));
  }, [attendance]);

  const pieData = [
    { name: "Present", value: presentCount, color: "#10b981" },
    {
      name: "Absent",
      value: Math.max(totalPossible - presentCount, 0),
      color: "#ef4444",
    },
  ];

  const exportCSV = () => {
    const rows = [
      ["Student", "Class", "Subject", "Distance(m)", "Lat", "Lng", "Time", "Status"],
      ...attendance.map((a) => [
        a.studentName ?? "",
        a.className ?? "",
        a.subjectName ?? "",
        a.distance ?? "",
        a.latitude ?? "",
        a.longitude ?? "",
        a.timestamp?.toDate?.()?.toISOString() ?? "",
        a.status ?? "",
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `igu-attendance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <DashboardShell variant="admin" title="Admin Dashboard">
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-blue-900" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      variant="admin"
      title="Admin Dashboard"
      subtitle="Real-time overview of classes, students, and attendance."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Students" value={students.length} icon={Users} />
        <StatCard
          label="Total Classes"
          value={classes.length}
          icon={BookOpen}
          accent="amber"
        />
        <StatCard
          label="Present Records"
          value={presentCount}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          label="Attendance %"
          value={`${percentage}%`}
          icon={Percent}
          accent="blue"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Attendance by Class
          </h2>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={byClass}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" fill="#1e3a8a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Present vs Absent
          </h2>
          <div className="h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pieData} dataKey="value" innerRadius={50} outerRadius={80}>
                  {pieData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Recent Attendance</h2>
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3 text-left">Student</th>
                <th className="px-6 py-3 text-left">Class</th>
                <th className="px-6 py-3 text-left">Distance</th>
                <th className="px-6 py-3 text-left">Time</th>
                <th className="px-6 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {attendance.slice(0, 10).map((r) => (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="px-6 py-3 font-medium text-slate-900">
                    {r.studentName}
                  </td>
                  <td className="px-6 py-3 text-slate-600">{r.className}</td>
                  <td className="px-6 py-3 text-slate-600">{r.distance}m</td>
                  <td className="px-6 py-3 text-slate-600">
                    {r.timestamp?.toDate?.()?.toLocaleString() ?? "—"}
                  </td>
                  <td className="px-6 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
              {attendance.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                    No attendance records yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}