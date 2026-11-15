import { IBankParser, ParsedBankMovement } from "./bank-parser.interface";

export class BanescoTxtParser implements IBankParser {
  readonly bankCode = "0134";
  readonly name = "Banesco Banco Universal (TXT)";

  parse(rawContent: string): ParsedBankMovement[] {
    const lines = rawContent.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const results: ParsedBankMovement[] = [];

    for (const line of lines) {
      // Skip header lines or summary rows
      if (
        line.toLowerCase().startsWith("fecha") ||
        line.toLowerCase().startsWith("saldo") ||
        line.toLowerCase().startsWith("cuenta") ||
        line.startsWith("---") ||
        line.startsWith("===")
      ) {
        continue;
      }

      // Detect delimiter: prefer ';', then '\t', then ','
      let delimiter = ";";
      if (!line.includes(";") && line.includes("\t")) {
        delimiter = "\t";
      } else if (!line.includes(";") && !line.includes("\t") && line.includes(",")) {
        // Only use comma if count of commas > 3
        if ((line.match(/,/g) || []).length >= 3) {
          delimiter = ",";
        }
      }

      const parts = line.split(delimiter).map((p) => p.trim());
      if (parts.length < 3) continue;

      // Typical columns:
      // Index 0: Date
      // Index 1: Reference
      // Index 2: Description
      // Index 3: Amount
      // Index 4: Balance (optional)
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
    // Match DD/MM/YYYY or DD-MM-YYYY
    const dmy = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (dmy) {
      const day = dmy[1].padStart(2, "0");
      const month = dmy[2].padStart(2, "0");
      const year = dmy[3];
      return `${year}-${month}-${day}`;
    }

    // Match YYYY-MM-DD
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

    if (clean.startsWith("-") || clean.endsWith("-") || clean.toUpperCase().includes("DB")) {
      direction = "debit";
    } else if (clean.startsWith("+") || clean.endsWith("+") || clean.toUpperCase().includes("CR")) {
      direction = "credit";
    }

    // Remove signs and letters
    clean = clean.replace(/[+\-a-zA-Z]/g, "").trim();

    // BR-018: Handle thousands (.) and decimals (,)
    // e.g. "39.500,00" -> "39500.00"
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

    // Commissions (BR-022)
    if (
      upper.includes("COMISION") ||
      upper.includes("COM.") ||
      upper.includes("COM ") ||
      upper.includes("TARIFA") ||
      upper.includes("MANTENIMIENTO") ||
      upper.includes("IVA COM") ||
      upper.includes("COSTO SERVICIO")
    ) {
      return "commission";
    }

    // Service charges & Taxes
    if (
      upper.includes("IMPUESTO") ||
      upper.includes("ISLR") ||
      upper.includes("DEB.BANCARIO") ||
      upper.includes("CARGO POR") ||
      upper.includes("REPOSICION")
    ) {
      return "service_charge";
    }

    // Mobile payment (Pago Móvil C2P, P2P, etc.)
    if (
      upper.includes("PAGO MOVIL") ||
      upper.includes("PAGOMOVIL") ||
      upper.includes("P2P") ||
      upper.includes("P2C") ||
      upper.includes("C2P") ||
      upper.includes("PAGO ELECTRONICO") ||
      upper.includes("PAGOMOV")
    ) {
      return "mobile_payment";
    }

    // Transfers
    if (
      upper.includes("TRANSF") ||
      upper.includes("TRANSFERENCIA") ||
      upper.includes("TRF") ||
      upper.includes("CTA. TERCEROS") ||
      upper.includes("INTERBANCARIO") ||
      upper.includes("DEPOSITO") ||
      upper.includes("ABONO EN CUENTA")
    ) {
      return "transfer";
    }

    return "other";
  }
}
