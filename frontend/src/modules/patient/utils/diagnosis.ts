const diagnosisCodePattern = /^([A-Z]\d{2}(?:\.\d{1,2})?)\s*[—–-]\s*(.+)$/u;

export const getDiagnosisParts = (
  diagnosisCode?: string | null,
  diagnosisName?: string | null,
  diagnosis?: string | null,
) => {
  const legacyMatch = diagnosis?.trim().match(diagnosisCodePattern);
  return {
    code: diagnosisCode?.trim() || legacyMatch?.[1] || "",
    name: diagnosisName?.trim() || legacyMatch?.[2]?.trim() || diagnosis?.trim() || "",
  };
};

export const formatDiagnosisLabel = (
  diagnosisCode?: string | null,
  diagnosisName?: string | null,
  diagnosis?: string | null,
) => {
  const { code, name } = getDiagnosisParts(
    diagnosisCode,
    diagnosisName,
    diagnosis,
  );
  return code && name ? `${code} — ${name}` : name;
};
