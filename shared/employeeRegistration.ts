export type MongolianGender = "MALE" | "FEMALE";

export interface ParsedMongolianRegister {
  registerNumber: string;
  birthYear: number;
  month: number;
  day: number;
  dateOfBirth: Date;
  dateOfBirthText: string;
  age: number;
  gender: MongolianGender;
}

export const parseMongolianRegister = (
  registerNumber: string,
  today = new Date(),
): ParsedMongolianRegister | null => {
  const normalized = registerNumber.toUpperCase();
  const match = normalized.match(/^([А-ЯӨҮЁ]{2})(\d{8})$/u);
  if (!match) return null;

  const digits = match[2];
  const yearShort = Number(digits.slice(0, 2));
  const encodedMonth = Number(digits.slice(2, 4));

  // Encoded months above 20 indicate 2000-2099; months 01-12 indicate 1900-1999.
  const birthYear = encodedMonth > 20 ? 2000 + yearShort : 1900 + yearShort;
  const month =
    encodedMonth > 20 ? encodedMonth - 20 : encodedMonth;
  if (month < 1 || month > 12) return null;

  const day = Number(digits.slice(4, 6));
  const dateOfBirth = new Date(Date.UTC(birthYear, month - 1, day));
  if (
    dateOfBirth.getUTCFullYear() !== birthYear ||
    dateOfBirth.getUTCMonth() !== month - 1 ||
    dateOfBirth.getUTCDate() !== day
  ) {
    return null;
  }

  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1;
  const currentDay = today.getDate();
  if (
    birthYear > currentYear ||
    (birthYear === currentYear &&
      (month > currentMonth ||
        (month === currentMonth && day > currentDay)))
  ) {
    return null;
  }

  let age = currentYear - birthYear;
  if (
    currentMonth < month ||
    (currentMonth === month && currentDay < day)
  ) {
    age--;
  }

  // The seventh digit (index 8 in the full number) determines gender.
  const genderDigit = Number(digits[6]);
  const gender: MongolianGender =
    genderDigit % 2 === 0 ? "FEMALE" : "MALE";

  return {
    registerNumber: normalized,
    birthYear,
    month,
    day,
    dateOfBirth,
    dateOfBirthText: `${birthYear}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    age,
    gender,
  };
};
