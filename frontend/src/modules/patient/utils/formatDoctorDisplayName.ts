export const formatDoctorDisplayName = (value: string) => {
  const normalized = value.trim().replace(/\s+/gu, " ");
  if (!normalized) return "—";
  if (/^\p{L}\.\s+\S/u.test(normalized)) return normalized;

  const [lastName, ...firstNameParts] = normalized.split(" ");
  const firstName = firstNameParts.join(" ");
  const initial = Array.from(lastName)[0];
  return firstName
    ? `${initial.toLocaleUpperCase()}. ${firstName}`
    : normalized;
};
