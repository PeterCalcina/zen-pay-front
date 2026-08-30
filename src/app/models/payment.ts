export type Payment = {
  id: string;
  debtId: string;
  amountPaid: number;
  paymentDate: string;
  notes: string | null;
  installmentNumber: number | null;
};
