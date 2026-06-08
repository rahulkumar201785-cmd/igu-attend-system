import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/AuthForm";

export const Route = createFileRoute("/student/login")({
  head: () => ({ meta: [{ title: "Student Login | IGU Attendance" }] }),
  component: () => <AuthForm variant="student" />,
});