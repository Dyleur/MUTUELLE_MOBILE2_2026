import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchLoans, fetchLoanById, createLoan, fetchRepayments, createRepayment, fetchPretEligibility } from "../services/loan.service";
import { Loan, Repayment } from "../types/loan.types";

export function useLoans(params?: Record<string, any>) {
  return useQuery<Loan[]>({
    queryKey: ["loans", params],
    queryFn: () => fetchLoans(params),
  });
}

/** Éligibilité calculée par le backend réel (aucun plafond recalculé côté mobile). */
export function usePretEligibility(memberId?: string) {
  return useQuery<any>({
    queryKey: ["pret-eligibility", memberId],
    queryFn: () => fetchPretEligibility(memberId as string),
    enabled: !!memberId,
  });
}

export function useLoanDetail(id: string) {
  return useQuery<Loan>({
    queryKey: ["loan", id],
    queryFn: () => fetchLoanById(id),
    enabled: !!id,
  });
}

export function useRepayments(params?: Record<string, any>) {
  return useQuery<Repayment[]>({
    queryKey: ["repayments", params],
    queryFn: () => fetchRepayments(params),
  });
}

export function useCreateLoan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => createLoan(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["loans"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
      queryClient.invalidateQueries({ queryKey: ["mutuelleAccount"] });
    },
  });
}

export function useCreateRepayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => createRepayment(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["repayments"] });
      queryClient.invalidateQueries({ queryKey: ["loans"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
      queryClient.invalidateQueries({ queryKey: ["mutuelleAccount"] });
    },
  });
}