import { Injectable } from "@nestjs/common";
import { IBankParser } from "./bank-parser.interface";
import { BanescoTxtParser } from "./banesco.parser";
import { MercantilTxtParser } from "./mercantil.parser";

@Injectable()
export class BankParserRegistry {
  private readonly parsers = new Map<string, IBankParser>();

  constructor() {
    const banesco = new BanescoTxtParser();
    const mercantil = new MercantilTxtParser();

    // Register by code and by alias
    this.register("0134", banesco);
    this.register("banesco", banesco);

    this.register("0105", mercantil);
    this.register("mercantil", mercantil);

    // Fallback default is Banesco parser
    this.register("default", banesco);
  }

  register(key: string, parser: IBankParser): void {
    this.parsers.set(key.toLowerCase(), parser);
  }

  getParser(keyOrCode?: string): IBankParser {
    if (!keyOrCode) return this.parsers.get("default")!;
    const lower = keyOrCode.toLowerCase();
    return this.parsers.get(lower) || this.parsers.get("default")!;
  }

  listAvailableParsers(): { code: string; name: string }[] {
    return [
      { code: "0134", name: "Banesco Banco Universal (TXT)" },
      { code: "0105", name: "Banco Mercantil (TXT)" },
      { code: "0102", name: "Banco de Venezuela (TXT)" },
    ];
  }
}
