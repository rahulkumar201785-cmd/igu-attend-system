import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { DashboardShell } from "@/components/Sidebar";
import { getCurrentPosition } from "@/lib/gps";
import { Plus, Trash2, MapPin, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/classes")({
  head: () => ({ meta: [{ title: "Manage Classes | IGU" }] }),
  component: () => (
    <ProtectedRoute requiredRole="admin">
      <ClassesPage />
    </ProtectedRoute>
  ),
});

function ClassesPage() {
  const { user } = useAuth();
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    className: "",
    subjectName: "",
    latitude: "",
    longitude: "",
    radius: "100",
    startTime: "",
    endTime: "",
  });

  const load = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db(), "classes"), orderBy("startTime", "desc")));
      setClasses(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const useCurrent = async () => {
    try {
      const pos = await getCurrentPosition();
      setForm((f) => ({
        ...f,
        latitude: pos.coords.latitude.toFixed(6),
        longitude: pos.coords.longitude.toFixed(6),
      }));
      toast.success("Using current location");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addDoc(collection(db(), "classes"), {
        className: form.className,
        subjectName: form.subjectName,
        latitude: parseFloat(form.latitude),
        longitude: parseFloat(form.longitude),
        radius: parseInt(form.radius, 10) || 100,
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
        createdBy: user?.uid,
        createdAt: serverTimestamp(),
      });
      toast.success("Class created");
      setForm({
        className: "",
        subjectName: "",
        latitude: "",
        longitude: "",
        radius: "100",
        startTime: "",
        endTime: "",
      });
      load();
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this class?")) return;
    await deleteDoc(doc(db(), "classes", id));
    toast.success("Deleted");
    load();
  };

  return (
    <DashboardShell
      variant="admin"
      title="Class Management"
      subtitle="Create geo-fenced class sessions for attendance."
    >
      <div className="grid gap-6 lg:grid-cols-5">
        <form
          onSubmit={submit}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
        >
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
            <Plus className="h-4 w-4" /> New Class
          </h2>
          <div className="space-y-3">
            <Input label="Class name" value={form.className} onChange={(v) => setForm({ ...form, className: v })} required />
            <Input label="Subject" value={form.subjectName} onChange={(v) => setForm({ ...form, subjectName: v })} required />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Latitude" value={form.latitude} onChange={(v) => setForm({ ...form, latitude: v })} required />
              <Input label="Longitude" value={form.longitude} onChange={(v) => setForm({ ...form, longitude: v })} required />
            </div>
            <button
              type="button"
              onClick={useCurrent}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <MapPin className="h-3.5 w-3.5" /> Use current location
            </button>
            <Input label="Radius (meters)" type="number" value={form.radius} onChange={(v) => setForm({ ...form, radius: v })} required />
            <Input label="Start time" type="datetime-local" value={form.startTime} onChange={(v) => setForm({ ...form, startTime: v })} required />
            <Input label="End time" type="datetime-local" value={form.endTime} onChange={(v) => setForm({ ...form, endTime: v })} required />
            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Create class
            </button>
          </div>
        </form>

        <div className="lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">All Classes</h2>
            </div>
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-blue-900" />
              </div>
            ) : classes.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-400">
                No classes yet.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {classes.map((c) => (
                  <li key={c.id} className="flex items-center justify-between px-6 py-4">
                    <div>
                      <div className="font-medium text-slate-900">{c.className}</div>
                      <div className="text-xs text-slate-500">
                        {c.subjectName} · {c.radius}m · {new Date(c.startTime).toLocaleString()}
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {c.latitude?.toFixed(4)}, {c.longitude?.toFixed(4)}
                      </div>
                    </div>
                    <button
                      onClick={() => remove(c.id)}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-slate-700">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        step={type === "number" ? "any" : undefined}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none ring-blue-200 focus:border-blue-500 focus:ring-2"
      />
    </label>
  );
}