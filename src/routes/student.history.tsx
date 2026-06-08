import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  orderBy,
  query,
  where,
  limit,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { DashboardShell } from "@/components/Sidebar";
import { CheckCircle2, Loader2 } from "lucide-react";

export const Route = createFileRoute("/student/history")({
  head: () => ({ meta: [{ title: "Attendance History | IGU" }] }),
  component: () => (
    <ProtectedRoute requiredRole="student">
      <History />
    </ProtectedRoute>
  ),
});

function History() {
  const { user } = useAuth();
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const snap = await getDocs(
          query(
            collection(db(), "attendance"),
            where("studentId", "==", user.uid),
            orderBy("timestamp", "desc"),
            limit(200),
          ),
        );
        setRecords(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  return (
    <DashboardShell
      variant="student"
      title="Attendance History"
      subtitle="Complete record of your verified attendance."
    >
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3 text-left">Class</th>
                <th className="px-6 py-3 text-left">Subject</th>
                <th className="px-6 py-3 text-left">Distance</th>
                <th className="px-6 py-3 text-left">Coordinates</th>
                <th className="px-6 py-3 text-left">Time</th>
                <th className="px-6 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-blue-900" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No records yet.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="px-6 py-3 font-medium text-slate-900">{r.className}</td>
                    <td className="px-6 py-3 text-slate-600">{r.subjectName ?? "—"}</td>
                    <td className="px-6 py-3 text-slate-600">{r.distance}m</td>
                    <td className="px-6 py-3 text-xs text-slate-500">
                      {r.latitude?.toFixed(4)}, {r.longitude?.toFixed(4)}
                    </td>
                    <td className="px-6 py-3 text-slate-600">
                      {r.timestamp?.toDate?.()?.toLocaleString() ?? "—"}
                    </td>
                    <td className="px-6 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> {r.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}