export const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"] as const;

type ProfileForCompletion = {
  blood_group: string | null;
  known_allergies: string | null;
  emergency_contacts: ReadonlyArray<{ full_name: string; phone_number: string }>;
};

export function isProfileComplete(profile: ProfileForCompletion): boolean {
  const bloodGroup = profile.blood_group?.trim();
  const allergies = profile.known_allergies?.trim();
  return Boolean(
    bloodGroups.some((group) => group === bloodGroup)
      && allergies
      && allergies.toLowerCase() !== "not recorded"
      && profile.emergency_contacts.some((contact) =>
        contact.full_name.trim() && /^[+()\-\s0-9]{7,32}$/.test(contact.phone_number.trim())),
  );
}
