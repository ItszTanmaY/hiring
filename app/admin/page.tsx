import { Suspense } from "react";
import { verifyAdminSession } from "@/lib/auth";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AdminLogin } from "@/components/AdminLogin";

async function AdminGate() {
  const isAuthenticated = await verifyAdminSession();

  if (!isAuthenticated) {
    return <AdminLogin />;
  }

  return <AdminDashboard />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0A0A0C] font-mono text-xs uppercase tracking-[0.2em] text-[#8E8B82]">
          Verifying session...
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}
