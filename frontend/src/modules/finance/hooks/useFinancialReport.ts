import { useQuery } from "@apollo/client/react";
import { useDebouncedValue } from "../../app/hooks/useDebouncedValue";
import { GET_FINANCIAL_REPORT } from "../graphql/query/financialReport";
import type {
  FinancialReportFilters,
  FinancialReportQuery,
} from "../types/finance";

const dateBoundary = (date: string, endOfDay: boolean) => {
  if (!date) return null;
  const time = endOfDay ? "T23:59:59.999" : "T00:00:00";
  return new Date(`${date}${time}`).toISOString();
};

export const useFinancialReport = (filters: FinancialReportFilters) => {
  const search = useDebouncedValue(filters.search.trim(), 300);
  const invalidDateRange =
    !!filters.startDate &&
    !!filters.endDate &&
    filters.startDate > filters.endDate;
  const { data, loading, error, refetch } = useQuery<FinancialReportQuery>(
    GET_FINANCIAL_REPORT,
    {
      variables: {
        startDate: dateBoundary(filters.startDate, false),
        endDate: dateBoundary(filters.endDate, true),
        paymentStatus:
          filters.paymentStatus === "ALL" ? null : filters.paymentStatus,
        search: search || null,
      },
      skip: invalidDateRange,
    },
  );

  return {
    appointments: data?.financialReport ?? [],
    loading,
    error: error?.message ?? null,
    invalidDateRange,
    refetch,
  };
};
