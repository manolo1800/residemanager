import { Injectable } from "@nestjs/common";
import ExcelJS from "exceljs";

export interface ColumnDefinition {
  header: string;
  key: string;
  width?: number;
}

@Injectable()
export class ExportGeneratorService {
  /**
   * Generates a beautifully styled Excel workbook buffer
   */
  async generateExcel(
    title: string,
    columns: ColumnDefinition[],
    rows: any[],
    meta?: { condominiumName?: string; generatedAt?: string; subtitle?: string }
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "SGC ResidManager";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet(title.slice(0, 31));

    // 1. Condominium / Brand Title
    sheet.mergeCells("A1", `${this.getColumnLetter(columns.length)}1`);
    const titleCell = sheet.getCell("A1");
    titleCell.value = meta?.condominiumName
      ? `${meta.condominiumName.toUpperCase()} — ${title.toUpperCase()}`
      : title.toUpperCase();
    titleCell.font = { name: "Arial", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
    titleCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E293B" }, // Slate 800
    };
    titleCell.alignment = { vertical: "middle", horizontal: "center" };
    sheet.getRow(1).height = 32;

    // 2. Subtitle / Generation Metadata
    sheet.mergeCells("A2", `${this.getColumnLetter(columns.length)}2`);
    const metaCell = sheet.getCell("A2");
    metaCell.value = `Generado el: ${new Date().toLocaleString("es-ES")} | Sistema de Gestión de Condominios`;
    metaCell.font = { name: "Arial", size: 9, italic: true, color: { argb: "FF64748B" } };
    metaCell.alignment = { vertical: "middle", horizontal: "center" };
    sheet.getRow(2).height = 18;

    sheet.addRow([]); // Blank row

    // 3. Table Headers
    const headerRow = sheet.addRow(columns.map((c) => c.header));
    headerRow.height = 24;
    headerRow.eachCell((cell) => {
      cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF3B82F6" }, // Blue 500
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "medium", color: { argb: "FF1D4ED8" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
    });

    // 4. Data Rows
    rows.forEach((row, rowIndex) => {
      const rowValues = columns.map((c) => {
        const val = row[c.key];
        return val !== undefined && val !== null ? val : "";
      });
      const dataRow = sheet.addRow(rowValues);
      dataRow.height = 20;

      const isEven = rowIndex % 2 === 0;
      dataRow.eachCell((cell, colIndex) => {
        cell.font = { name: "Arial", size: 9 };
        cell.border = {
          top: { style: "thin", color: { argb: "FFF1F5F9" } },
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
          left: { style: "thin", color: { argb: "FFF1F5F9" } },
          right: { style: "thin", color: { argb: "FFF1F5F9" } },
        };
        if (!isEven) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFF8FAFC" },
          };
        }

        // Align numbers to right, strings to left
        const rawVal = rowValues[colIndex - 1];
        if (typeof rawVal === "number" || (!isNaN(Number(rawVal)) && rawVal !== "")) {
          cell.alignment = { vertical: "middle", horizontal: "right" };
        } else {
          cell.alignment = { vertical: "middle", horizontal: "left" };
        }
      });
    });

    // 5. Adjust column widths
    columns.forEach((col, i) => {
      sheet.getColumn(i + 1).width = col.width || Math.max(col.header.length + 4, 15);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  /**
   * Generates a CSV string
   */
  generateCsv(columns: ColumnDefinition[], rows: any[]): string {
    const headers = columns.map((c) => `"${c.header.replace(/"/g, '""')}"`).join(",");
    const dataLines = rows.map((row) =>
      columns
        .map((c) => {
          const val = row[c.key];
          const str = val !== undefined && val !== null ? String(val) : "";
          return `"${str.replace(/"/g, '""')}"`;
        })
        .join(",")
    );
    return [headers, ...dataLines].join("\r\n");
  }

  private getColumnLetter(colIndex: number): string {
    let letter = "";
    while (colIndex > 0) {
      const rem = (colIndex - 1) % 26;
      letter = String.fromCharCode(65 + rem) + letter;
      colIndex = Math.floor((colIndex - 1) / 26);
    }
    return letter || "A";
  }
}
