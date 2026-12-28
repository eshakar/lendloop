import type { Metadata } from "next";
import { AppPage } from "@/components/app/app-page";
import { LoanDetails } from "@/components/loans/loan-details";

export const metadata: Metadata = { title: "Loan details" };

export default async function Page({ params }: { params: Promise<{ loanId: string }> }) {
  const { loanId } = await params;
  return (
    <AppPage title="Loan details" backHref="/requests">
      <LoanDetails loanId={loanId} viewer="borrower" />
    </AppPage>
  );
}
