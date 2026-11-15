import { IBankParser, ParsedBankMovement } from "./bank-parser.interface";

export class MercantilTxtParser implements IBankParser {
  readonly bankCode = "0105";
  readonly name = "Banco Mercantil (TXT)";

  parse(rawContent: string): ParsedBankMovement[] {
    const lines = rawContent.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const results: ParsedBankMovement[] = [];

    for (const line of lines) {
      if (
        line.toLowerCase().startsWith("fecha") ||
        line.toLowerCase().startsWith("saldo") ||
        line.startsWith("---") ||
        line.startsWith("===")
      ) {
        continue;
      }

      // Mercantil exports often use tab or semicolon
      let delimiter = "\t";
      if (!line.includes("\t") && line.includes(";")) {
        delimiter = ";";
      } else if (!line.includes("\t") && !line.includes(";") && line.includes(",")) {
        delimiter = ",";
      }

      const parts = line.split(delimiter).map((p) => p.trim());
      if (parts.length < 3) continue;

      const rawDate = parts[0];
      const reference = parts[1] || "";
      const description = parts[2] || "";
      const rawAmount = parts[3] || "0";
      const rawBalance = parts[4] || "";

      const normalizedDate = this.normalizeDate(rawDate);
      if (!normalizedDate) continue;

      const { amount, direction } = this.normalizeAmount(rawAmount);
      const balance = rawBalance ? this.normalizeAmount(rawBalance).amount : undefined;
      const category = this.categorizeMovement(description, direction);

      results.push({
        movementDate: normalizedDate,
        reference,
        description,
        amount,
        balance,
        direction,
        category,
      });
    }

    return results;
  }

  private normalizeDate(raw: string): string | null {
    const trimmed = raw.trim();
    const dmy = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (dmy) {
      const day = dmy[1].padStart(2, "0");
      const month = dmy[2].padStart(2, "0");
      const year = dmy[3];
      return `${year}-${month}-${day}`;
    }

    const ymd = trimmed.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
    if (ymd) {
      const year = ymd[1];
      const month = ymd[2].padStart(2, "0");
      const day = ymd[3].padStart(2, "0");
      return `${year}-${month}-${day}`;
    }

    return null;
  }

  private normalizeAmount(raw: string): { amount: string; direction: "credit" | "debit" } {
    let clean = raw.trim();
    let direction: "credit" | "debit" = "credit";

    if (clean.startsWith("-") || clean.endsWith("-") || clean.toUpperCase().includes("DB") || clean.toUpperCase().includes("D")) {
      direction = "debit";
    } else if (clean.startsWith("+") || clean.endsWith("+") || clean.toUpperCase().includes("CR") || clean.toUpperCase().includes("C")) {
      direction = "credit";
    }

    clean = clean.replace(/[+\-a-zA-Z]/g, "").trim();

    if (clean.includes(",") && clean.includes(".")) {
      clean = clean.replace(/\./g, "").replace(",", ".");
    } else if (clean.includes(",")) {
      clean = clean.replace(",", ".");
    }

    const num = Math.abs(parseFloat(clean) || 0);
    return {
      amount: num.toFixed(2),
      direction,
    };
  }

  private categorizeMovement(
    description: string,
    direction: "credit" | "debit"
  ): "mobile_payment" | "transfer" | "commission" | "service_charge" | "other" {
    const upper = description.toUpperCase();

    if (
      upper.includes("COMISION") ||
      upper.includes("COM.") ||
      upper.includes("TARIFA") ||
      upper.includes("MANTENIMIENTO") ||
      upper.includes("CARGO MENSUAL")
    ) {
      return "commission";
    }

    if (upper.includes("IMPUESTO") || upper.includes("ISLR") || upper.includes("DEBITO BANCARIO")) {
      return "service_charge";
    }

    if (upper.includes("PAGO MOVIL") || upper.includes("TPAGO") || upper.includes("C2P") || upper.includes("P2P")) {
      return "mobile_payment";
    }

    if (upper.includes("TRANSF") || upper.includes("TRANSFERENCIA") || upper.includes("DEPOSITO") || upper.includes("INTERBANCARIA")) {
      return "transfer";
    }

    return "other";
  }
}
