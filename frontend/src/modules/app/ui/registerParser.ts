import { parseMongolianRegister } from "../../../../../shared/employeeRegistration";

export { parseMongolianRegister } from "../../../../../shared/employeeRegistration";

export const parseRegisterNumber = (register: string) => {
  const parsed = parseMongolianRegister(register);
  if (!parsed) return null;

  return {
    age: parsed.age,
    sex: parsed.gender,
    birthYear: parsed.birthYear,
    month: parsed.month,
    day: parsed.day,
  };
};

export const parseEmployeeRegisterNumber = (register: string) => {
  const parsed = parseMongolianRegister(register);
  if (!parsed) return null;

  return {
    age: parsed.age,
    gender: parsed.gender,
    registerNumber: parsed.registerNumber,
    dateOfBirth: parsed.dateOfBirth,
    dateOfBirthText: parsed.dateOfBirthText,
  };
};