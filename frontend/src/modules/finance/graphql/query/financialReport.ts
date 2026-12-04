import { gql, type TypedDocumentNode } from "@apollo/client";
import type {
  FinancialReportQuery,
  FinancialReportQueryVariables,
} from "../../types/finance";

export const GET_FINANCIAL_REPORT: TypedDocumentNode<
  FinancialReportQuery,
  FinancialReportQueryVariables
> = gql`
  query GetFinancialReport(
    $startDate: DateTime
    $endDate: DateTime
    $paymentStatus: PaymentStatus
    $search: String
  ) {
    financialReport(
      startDate: $startDate
      endDate: $endDate
      paymentStatus: $paymentStatus
      search: $search
    ) {
      _id
      startTime
      endTime
      patientName
      doctorName
      services {
        serviceId
        name
        price
      }
      totalAmount
      paymentStatus
    }
  }
`;
