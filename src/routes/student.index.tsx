import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  query,
  where,
  addDoc,
  serverTimestamp,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { DashboardShell, StatCard } from "@/components/Sidebar";
import { getCurrentPosition, haversineMeters } from "@/lib/gps";
import { MapPin, Clock, CheckCircle2, Loader2, Calendar } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/student/")({
  head: () => ({ meta: [{ title: "Student Dashboard | IGU" }] }),
  component: () => (
    <ProtectedRoute requiredRole="student">
      <StudentDashboard />
    </ProtectedRoute>
  ),
});

interface ClassDoc {
  id: string;
  className: string;
  subjectName: string;
  latitude: number;
  longitude: number;
  radius: number;
  startTime: string; // ISO
  endTime: string;
}

function StudentDashboard() {
  const { user, profile } = useAuth();
  const [classes, setClasses] = useState<ClassDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState<string | null>(null);
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<"idle" | "ok" | "denied">("idle");
  const [recent, setRecent] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const snap = await getDocs(collection(db(), "classes"));
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as ClassDoc[];
        setClasses(list);

        if (user) {
          const aSnap = await getDocs(
            query(
              collection(db(), "attendance"),
              where("studentId", "==", user.uid),
              orderBy("timestamp", "desc"),
              limit(50),
            ),
          );
          const items = aSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setRecent(items);
          setMarked(new Set(items.map((i: any) => i.classId)));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  const requestLocation = async () => {
    try {
      const pos = await getCurrentPosition();
      setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      setGpsStatus("ok");
      toast.success("Location captured");
    } catch (e: any) {
      setGpsStatus("denied");
      toast.error(e?.message ?? "Could not get location");
    }
  };

  const markAttendance = async (cls: ClassDoc) => {
    if (!user || !profile) return;
    setMarking(cls.id);
    try {
      const pos = await getCurrentPosition();
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      setPosition({ lat, lng });
      setGpsStatus("ok");

      const now = new Date();
      const start = new Date(cls.startTime);
      const end = new Date(cls.endTime);
      if (now < start || now > end) {
        toast.error("Class is not active right now");
        return;
      }

      const distance = haversineMeters(lat, lng, cls.latitude, cls.longitude);
      const within = distance <= (cls.radius ?? 100);

      // duplicate check
      const dup = await getDocs(
        query(
          collection(db(), "attendance"),
          where("studentId", "==", user.uid),
          where("classId", "==", cls.id),
        ),
      );
      if (!dup.empty) {
        toast.error("Attendance already marked for this class");
        setMarked((s) => new Set(s).add(cls.id));
        return;
      }

      if (!within) {
        toast.error(
          `You are ${Math.round(distance)}m away — must be within ${cls.radius}m`,
        );
        return;
      }

      await addDoc(collection(db(), "attendance"), {
        studentId: user.uid,
        studentName: profile.name ?? user.email,
        classId: cls.id,
        className: cls.className,
        subjectName: cls.subjectName,
        latitude: lat,
        longitude: lng,
        distance: Math.round(distance),
        timestamp: serverTimestamp(),
        status: "present",
      });
      toast.success(`Marked present for ${cls.className}`);
      setMarked((s) => new Set(s).add(cls.id));
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to mark attendance");
    } finally {
      setMarking(null);
    }
  };

  const today = new Date();
  const todayKey = today.toDateString();
  const todayClasses = classes.filter(
    (c) => new Date(c.startTime).toDateString() === todayKey,
  );

  return (
    <DashboardShell
      variant="student"
      title={`Welcome, ${profile?.name ?? "Student"}`}
      subtitle="Mark your attendance with live GPS verification."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Classes" value={classes.length} icon={Calendar} />
        <StatCard
          label="Attended"
          value={recent.length}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          label="Today"
          value={todayClasses.length}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          label="GPS Status"
          value={gpsStatus === "ok" ? "Active" : gpsStatus === "denied" ? "Denied" : "Idle"}
          icon={MapPin}
          accent={gpsStatus === "ok" ? "green" : gpsStatus === "denied" ? "red" : "blue"}
        />
      </div>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Live Location</h2>
            <p className="text-sm text-slate-500">
              Required before marking attendance.
            </p>
          </div>
          <button
            onClick={requestLocation}
            className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Verify GPS
          </button>
        </div>
        {position ? (
          <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Lat {position.lat.toFixed(5)}, Lng {position.lng.toFixed(5)}
          </div>
        ) : (
          <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-500">
            Click "Verify GPS" to grant location permission.
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Available Classes</h2>
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-blue-900" />
          </div>
        ) : classes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No classes scheduled yet. Ask your faculty to create one.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {classes.map((c) => {
              const isMarked = marked.has(c.id);
              const isActive =
                new Date() >= new Date(c.startTime) && new Date() <= new Date(c.endTime);
              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-base font-semibold text-slate-900">
                        {c.className}
                      </div>
                      <div className="text-sm text-slate-500">{c.subjectName}</div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        isActive
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isActive ? "Live" : "Scheduled"}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(c.startTime).toLocaleString()} —{" "}
                      {new Date(c.endTime).toLocaleTimeString()}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" />
                      Radius {c.radius}m
                    </div>
                  </div>
                  <button
                    onClick={() => markAttendance(c)}
                    disabled={isMarked || marking === c.id}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    {marking === c.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isMarked ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Marked
                      </>
                    ) : (
                      <>
                        <MapPin className="h-4 w-4" /> Mark Attendance
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Recent Attendance</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3 text-left">Class</th>
                <th className="px-6 py-3 text-left">Subject</th>
                <th className="px-6 py-3 text-left">Distance</th>
                <th className="px-6 py-3 text-left">Time</th>
                <th className="px-6 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {recent.slice(0, 8).map((r) => (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="px-6 py-3 font-medium text-slate-900">{r.className}</td>
                  <td className="px-6 py-3 text-slate-600">{r.subjectName ?? "—"}</td>
                  <td className="px-6 py-3 text-slate-600">{r.distance}m</td>
                  <td className="px-6 py-3 text-slate-600">
                    {r.timestamp?.toDate?.()?.toLocaleString() ?? "—"}
                  </td>
                  <td className="px-6 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> {r.status}
                    </span>
                  </td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                    No attendance records yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </DashboardShell>
  );
}
