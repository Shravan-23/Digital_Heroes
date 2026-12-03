import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DashboardNav } from "@/components/dashboard-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    const pathname = (await headers()).get("x-pathname") || "/dashboard";
    redirect(`/login?next=${encodeURIComponent(pathname)}`);
  }
  if (session.role === "admin") redirect("/admin");

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[220px_minmax(0,1fr)] md:px-6 md:py-12">
      <DashboardNav />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
