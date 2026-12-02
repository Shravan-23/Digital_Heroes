import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { mapProfile } from "@/lib/mappers";
import { createAdminClient } from "@/lib/supabase/admin";
import { Badge } from "@/components/ui";
import { format } from "date-fns";

export default async function AdminUsersPage() {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/login");

  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });
  const users = (data || []).map(mapProfile);

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Users</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Role-separated access — customers never see production files or other
        accounts. Backed by Supabase Auth + profiles.
      </p>

      <div className="mt-6 overflow-x-auto border border-line">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper-2 text-xs uppercase tracking-[0.1em] text-ink-soft">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-line bg-surface/70">
                <td className="px-4 py-3 font-semibold">{u.fullName}</td>
                <td className="px-4 py-3 text-ink-soft">{u.email}</td>
                <td className="px-4 py-3 text-ink-soft">{u.company || "—"}</td>
                <td className="px-4 py-3">
                  <Badge tone={u.role === "admin" ? "accent" : "neutral"}>
                    {u.role}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-ink-soft">
                  {format(new Date(u.createdAt), "dd MMM yyyy")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
