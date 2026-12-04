import { gql, type TypedDocumentNode } from "@apollo/client";
import type {
  DiagnosisSearchQuery,
  DiagnosisSearchQueryVariables,
} from "../../types/patient";

export const GET_DIAGNOSES: TypedDocumentNode<
  DiagnosisSearchQuery,
  DiagnosisSearchQueryVariables
> = gql`
  query GetDiagnoses($search: String, $page: Int, $perPage: Int) {
    diagnoses(search: $search, page: $page, perPage: $perPage) {
      list {
        code
        name
        label
      }
      totalCount
      pageInfo {
        totalPages
        currentPage
        hasNextPage
        hasPreviousPage
      }
    }
  }
`;
