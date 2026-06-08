import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { GraduationCap, MapPin, Shield, Sparkles } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "IGU Attendance — GPS Based Smart Attendance" },
      {
        name: "description",
        content:
          "AI-powered GPS based attendance system for Indira Gandhi University students and faculty.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user, role, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user && role) {
      navigate({ to: role === "admin" ? "/admin" : "/student" });
    }
  }, [user, role, loading, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-white/10 p-2">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-wide">IGU</div>
            <div className="text-xs text-blue-200">Attendance System</div>
          </div>
        </div>
        <nav className="flex gap-2">
          <Link
            to="/student/login"
            className="rounded-md px-4 py-2 text-sm font-medium text-blue-100 hover:bg-white/10"
          >
            Student
          </Link>
          <Link
            to="/admin/login"
            className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-blue-900 shadow hover:bg-blue-50"
          >
            Admin
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-20 pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs text-blue-100">
            <Sparkles className="h-3 w-3" /> Indira Gandhi University
          </div>
          <h1 className="text-5xl font-bold leading-tight md:text-6xl">
            GPS Based Smart Attendance
          </h1>
          <p className="mt-5 text-lg text-blue-100">
            Verify presence with real-time geolocation, eliminate proxy attendance, and
            track classroom analytics in one modern dashboard.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/student/login"
              className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-blue-900 shadow-lg transition-transform hover:scale-105"
            >
              Student Login
            </Link>
            <Link
              to="/admin/login"
              className="rounded-lg border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Admin Login
            </Link>
          </div>
        </div>

        <div className="mt-20 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: MapPin,
              title: "GPS Verification",
              desc: "Haversine-based 100m radius check verifies students are physically in class.",
            },
            {
              icon: Shield,
              title: "Anti-Proxy",
              desc: "Live location capture, time-windowed sessions, and duplicate prevention.",
            },
            {
              icon: Sparkles,
              title: "Smart Analytics",
              desc: "Real-time charts, exportable CSV reports, and classroom monitoring maps.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur"
            >
              <f.icon className="mb-3 h-6 w-6 text-blue-300" />
              <div className="text-base font-semibold">{f.title}</div>
              <p className="mt-2 text-sm text-blue-100">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
