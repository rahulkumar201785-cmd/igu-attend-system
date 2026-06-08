import { type ReactNode, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { Loader2 } from "lucide-react";

export function ProtectedRoute({
  children,
  requiredRole,
}: {
  children: ReactNode;
  requiredRole: "student" | "admin";
}) {
  const { user, role, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: requiredRole === "admin" ? "/admin/login" : "/student/login" });
    } else if (role && role !== requiredRole) {
      navigate({ to: role === "admin" ? "/admin" : "/student" });
    }
  }, [user, role, loading, requiredRole, navigate]);

  if (loading || !user || (role && role !== requiredRole)) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-blue-900" />
      </div>
    );
  }
  return <>{children}</>;
}