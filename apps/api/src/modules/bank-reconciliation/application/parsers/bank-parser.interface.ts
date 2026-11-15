export interface ParsedBankMovement {
  movementDate: string; // YYYY-MM-DD
  reference: string;
  description: string;
  amount: string; // Normalized string e.g. "105.00"
  balance?: string;
  direction: "credit" | "debit";
  category: "mobile_payment" | "transfer" | "commission" | "service_charge" | "other";
}

export interface IBankParser {
  readonly bankCode: string;
  readonly name: string;
  parse(rawContent: string): ParsedBankMovement[];
}
