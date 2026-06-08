import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { toast } from "sonner";
import { GraduationCap, Loader2, ShieldCheck } from "lucide-react";

interface Props {
  variant: "student" | "admin";
}

export function AuthForm({ variant }: Props) {
  const isAdmin = variant === "admin";
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [course, setCourse] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth(), email, password);
        const uid = cred.user.uid;
        if (isAdmin) {
          await setDoc(doc(db(), "admins", uid), {
            uid,
            name,
            email,
            role: "admin",
          });
        } else {
          await setDoc(doc(db(), "students", uid), {
            uid,
            name,
            rollNumber,
            email,
            course,
          });
        }
        toast.success("Account created");
        navigate({ to: isAdmin ? "/admin" : "/student" });
      } else {
        const cred = await signInWithEmailAndPassword(auth(), email, password);
        // verify role matches
        const targetCol = isAdmin ? "admins" : "students";
        const snap = await getDoc(doc(db(), targetCol, cred.user.uid));
        if (!snap.exists()) {
          toast.error(`This account is not registered as ${isAdmin ? "an admin" : "a student"}.`);
          setLoading(false);
          return;
        }
        toast.success("Welcome back");
        navigate({ to: isAdmin ? "/admin" : "/student" });
      }
    } catch (err: any) {
      toast.error(err?.message ?? "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2 text-blue-100">
          <GraduationCap className="h-5 w-5" />
          <span className="text-sm font-semibold tracking-wide">IGU Attendance</span>
        </Link>
        <div className="rounded-2xl bg-white p-8 shadow-2xl">
          <div className="mb-6 flex items-center gap-3">
            <div
              className={`rounded-lg p-2 ${
                isAdmin ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"
              }`}
            >
              {isAdmin ? (
                <ShieldCheck className="h-5 w-5" />
              ) : (
                <GraduationCap className="h-5 w-5" />
              )}
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {isAdmin ? "Admin" : "Student"} {mode === "login" ? "Login" : "Signup"}
              </h1>
              <p className="text-xs text-slate-500">
                {mode === "login" ? "Sign in to continue" : "Create a new account"}
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" && (
              <>
                <Field
                  label="Full name"
                  value={name}
                  onChange={setName}
                  placeholder="Your name"
                  required
                />
                {!isAdmin && (
                  <>
                    <Field
                      label="Roll number"
                      value={rollNumber}
                      onChange={setRollNumber}
                      placeholder="e.g. IGU/2024/0123"
                      required
                    />
                    <Field
                      label="Course"
                      value={course}
                      onChange={setCourse}
                      placeholder="e.g. B.Tech CSE"
                      required
                    />
                  </>
                )}
              </>
            )}
            <Field
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@igu.ac.in"
              required
            />
            <Field
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="••••••••"
              required
            />

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-blue-800 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
            <button
              onClick={() => setMode(mode === "login" ? "signup" : "login")}
              className="font-medium text-blue-700 hover:underline"
            >
              {mode === "login" ? "Need an account? Sign up" : "Have an account? Sign in"}
            </button>
            <Link
              to={isAdmin ? "/student/login" : "/admin/login"}
              className="hover:text-blue-700"
            >
              {isAdmin ? "Student login" : "Admin login"} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-slate-700">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-blue-200 transition focus:border-blue-500 focus:ring-2"
      />
    </label>
  );
}