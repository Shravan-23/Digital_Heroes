import { getProfile, getSession } from "@/lib/auth";
import { ProfileSettingsForm } from "@/components/profile-settings-form";

export default async function SettingsPage() {
  const session = await getSession();
  const profile = await getProfile();

  return (
    <div>
      <p className="page-kicker">Account</p>
      <h1 className="page-title">Profile & settings</h1>
      <p className="page-lede">
        Keep your contact details current for order confirmations and proofs.
      </p>

      <div className="mt-7 max-w-lg">
        <ProfileSettingsForm
          initial={{
            email: profile?.email || session!.email,
            fullName: profile?.fullName || session!.fullName,
            company: profile?.company || "",
            phone: profile?.phone || "",
          }}
        />
      </div>
    </div>
  );
}
