import { GraphQLError } from "graphql";
import type { DiagnosisCatalogEntry } from "../../data/diagnoses.js";
import { diagnosisCatalog } from "../../data/diagnoses.js";
import { requireRoles } from "../../auth/session.js";
import type { IContext } from "../../../connectionResolver.js";

interface DiagnosisSearchArgs {
  search?: string;
  page?: number;
  perPage?: number;
}

const normalize = (value: string) => value.normalize("NFC").toLocaleLowerCase();

const matchingScore = (
  diagnosis: DiagnosisCatalogEntry,
  search: string,
): number | undefined => {
  const fields = [diagnosis.code, diagnosis.name, ...diagnosis.keywords].map(normalize);
  if (!search) return 0;
  if (fields.some((field) => field === search)) return 0;
  if (fields.some((field) => field.startsWith(search))) return 1;
  if (fields.some((field) => field.includes(search))) return 2;

  const terms = search.split(/\s+/).filter((term) => term.length > 1);
  if (!terms.length || !terms.some((term) => fields.some((field) => field.includes(term)))) {
    return undefined;
  }
  return 3;
};

export const findDiagnoses = (
  searchInput: string | undefined,
  requestedPage = 1,
  requestedPerPage = 12,
  catalog: DiagnosisCatalogEntry[] = diagnosisCatalog,
) => {
  const search = normalize(searchInput?.trim() ?? "");
  const page = Math.max(1, Math.floor(requestedPage));
  const perPage = Math.min(50, Math.max(1, Math.floor(requestedPerPage)));
  const matching = catalog
    .map((diagnosis) => ({
      diagnosis,
      score: matchingScore(diagnosis, search),
    }))
    .filter(
      (item): item is { diagnosis: DiagnosisCatalogEntry; score: number } =>
        item.score !== undefined,
    )
    .sort(
      (left, right) =>
        left.score - right.score ||
        left.diagnosis.code.localeCompare(right.diagnosis.code),
    );
  const totalCount = matching.length;

  return {
    list: matching
      .slice((page - 1) * perPage, page * perPage)
      .map(({ diagnosis }) => ({
        code: diagnosis.code,
        name: diagnosis.name,
        label: `${diagnosis.code} — ${diagnosis.name}`,
      })),
    totalCount,
    pageInfo: {
      totalPages: Math.ceil(totalCount / perPage),
      currentPage: page,
      hasNextPage: page * perPage < totalCount,
      hasPreviousPage: page > 1,
    },
  };
};

export const diagnosisQueries = {
  diagnoses: (
    _parent: unknown,
    args: DiagnosisSearchArgs,
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN", "RECEPTION", "DOCTOR");
    if (args.search && args.search.length > 100) {
      throw new GraphQLError("Онош хайх үг 100 тэмдэгтээс урт байж болохгүй.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }

    return findDiagnoses(args.search, args.page, args.perPage);
  },
};
