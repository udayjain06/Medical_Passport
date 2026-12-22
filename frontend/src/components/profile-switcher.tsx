"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

type Profile = { id: string; full_name: string; is_primary: boolean; role: string };

export function ProfileSwitcher() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [active, setActive] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    const refreshProfiles = async () => {
      try {
        const items = await apiRequest<Profile[]>("/profiles");
        if (!mounted) return;
        setProfiles(items);
        setActive(sessionStorage.getItem("active_patient_profile") ?? "");
        setError("");
      } catch (caught) {
        if (mounted) setError(caught instanceof Error ? caught.message : "Could not load profiles");
      }
    };
    void refreshProfiles();
    window.addEventListener("medical-passport:profiles-updated", refreshProfiles);
    return () => {
      mounted = false;
      window.removeEventListener("medical-passport:profiles-updated", refreshProfiles);
    };
  }, []);

  if (profiles.length < 2) return error ? <span role="status">{error}</span> : null;
  return (
    <label className="profile-switcher">
      <span className="sr-only">Patient profile</span>
      <select
        aria-label="Switch patient profile"
        value={active}
        onChange={(event) => {
          const id = event.target.value;
          sessionStorage.setItem("active_patient_profile", id);
          setActive(id);
          router.refresh();
          window.location.reload();
        }}
      >
        <option value="">My profile</option>
        {profiles
          .filter((profile) => !profile.is_primary || profile.role !== "owner")
          .map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profile.full_name} · {profile.role}
            </option>
          ))}
      </select>
    </label>
  );
}
