import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { AdminNav } from "@/components/admin-nav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect("/dashboard");

  return (
    <>
      <SiteHeader />
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-[220px_1fr] md:px-6 md:py-12">
        <AdminNav />
        <div>{children}</div>
      </div>
    </>
  );
}
