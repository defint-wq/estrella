export const formatStaffName = (value?: string | null) => {
  const normalized = value?.trim().replace(/\s+/gu, " ") ?? "";
  if (!normalized) return "—";
  if (/^\p{L}\.\s+\S/u.test(normalized)) return normalized;

  const [familyName, ...givenNameParts] = normalized.split(" ");
  const givenName = givenNameParts.join(" ");
  const initial = Array.from(familyName)[0];
  return givenName
    ? `${initial.toLocaleUpperCase()}. ${givenName}`
    : normalized;
};
