import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ConfigService } from "@nestjs/config";
import { UsdVesExchangeProvider } from "./providers/usd-ves.exchange-provider";
import { ExchangeRateService } from "./exchange-rate.service";
import { ExchangeRateProvider, ExchangeRateQuote } from "./exchange-rate.interface";

describe("ExchangeRateService & UsdVesExchangeProvider (BR-005)", () => {
  let configMock: Partial<ConfigService>;
  let usdVesProvider: UsdVesExchangeProvider;
  let exchangeService: ExchangeRateService;

  beforeEach(() => {
    configMock = {
      get: vi.fn((key: string) => {
        if (key === "EXCHANGE_RATE_USD_VES_URL") return "http://86.48.21.164:5000/";
        if (key === "EXCHANGE_RATE_TIMEOUT_MS") return "5000";
        if (key === "EXCHANGE_RATE_CACHE_TTL_MS") return "60000";
        return undefined;
      }),
    };

    usdVesProvider = new UsdVesExchangeProvider(configMock as ConfigService);
    exchangeService = new ExchangeRateService(
      usdVesProvider,
      configMock as ConfigService
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("1. Proveedor USD/VES (http://86.48.21.164:5000/)", () => {
    it("debe obtener y parsear correctamente el payload del endpoint USD -> VES", async () => {
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          dolar: "889,57",
          moneda: "USD",
          success: true,
          valor_float: 889.57,
        }),
      } as Response);

      const quote = await exchangeService.getQuote("USD", "VES");

      expect(fetchSpy).toHaveBeenCalledWith(
        "http://86.48.21.164:5000/",
        expect.objectContaining({ method: "GET" })
      );
      expect(quote.fromCurrency).toBe("USD");
      expect(quote.toCurrency).toBe("VES");
      expect(quote.rate).toBe(889.57);
      expect(quote.rateFormatted).toBe("889.57");
      expect(quote.rawDisplay).toBe("889,57");
      expect(quote.isInverse).toBe(false);
      expect(quote.cached).toBe(false);
    });

    it("debe calcular la tasa inversa cuando se solicita VES -> USD", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          dolar: "889,57",
          moneda: "USD",
          success: true,
          valor_float: 889.57,
        }),
      } as Response);

      const quote = await exchangeService.getQuote("VES", "USD");

      expect(quote.fromCurrency).toBe("VES");
      expect(quote.toCurrency).toBe("USD");
      expect(quote.isInverse).toBe(true);
      expect(quote.rate).toBeCloseTo(1 / 889.57, 6);
    });

    it("debe extraer el valor numérico desde el string 'dolar' con coma si valor_float no viene", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          dolar: "889,57",
          moneda: "USD",
          success: true,
        }),
      } as Response);

      const quote = await exchangeService.getQuote("USD", "VES");
      expect(quote.rate).toBe(889.57);
      expect(quote.rateFormatted).toBe("889.57");
    });

    it("debe lanzar error si el API retorna success: false", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          dolar: "0,00",
          moneda: "USD",
          success: false,
        }),
      } as Response);

      await expect(exchangeService.getQuote("USD", "VES")).rejects.toThrow();
    });
  });

  describe("2. Caché, Resiliencia y Conversión de Montos", () => {
    it("debe reutilizar la cotización en caché y permitir forceRefresh", async () => {
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({
            dolar: "889,57",
            moneda: "USD",
            success: true,
            valor_float: 889.57,
          }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({
            dolar: "895,10",
            moneda: "USD",
            success: true,
            valor_float: 895.1,
          }),
        } as Response);

      const first = await exchangeService.getQuote("USD", "VES");
      const second = await exchangeService.getQuote("USD", "VES");

      expect(first.cached).toBe(false);
      expect(second.cached).toBe(true);
      expect(second.rate).toBe(889.57);
      expect(fetchSpy).toHaveBeenCalledTimes(1);

      const refreshed = await exchangeService.getQuote("USD", "VES", {
        forceRefresh: true,
      });
      expect(refreshed.cached).toBe(false);
      expect(refreshed.rate).toBe(895.1);
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it("debe convertir montos con precisión entre USD y VES", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          dolar: "889,57",
          moneda: "USD",
          success: true,
          valor_float: 889.57,
        }),
      } as Response);

      const conversion = await exchangeService.convert(10, "USD", "VES");

      expect(conversion.amount).toBe("10.00");
      expect(conversion.fromCurrency).toBe("USD");
      expect(conversion.toCurrency).toBe("VES");
      expect(conversion.exchangeRate).toBe("889.57");
      expect(conversion.convertedAmount).toBe("8895.70");
    });
  });

  describe("3. Escalabilidad Multi-Proveedor (Patrón Strategy)", () => {
    it("debe permitir registrar nuevos proveedores de tipo de cambio (ej. EUR/VES) dinámicamente", async () => {
      const customEurVesProvider: ExchangeRateProvider = {
        providerName: "eur-ves-custom-api",
        sourceLabel: "API EUR/VES",
        supports: (from, to) =>
          from.toUpperCase() === "EUR" && to.toUpperCase() === "VES",
        getSupportedPairs: () => [{ fromCurrency: "EUR", toCurrency: "VES" }],
        fetchRate: async (): Promise<ExchangeRateQuote> => ({
          fromCurrency: "EUR",
          toCurrency: "VES",
          rate: 960.25,
          rateFormatted: "960.25",
          rawDisplay: "960,25",
          source: "API EUR/VES",
          provider: "eur-ves-custom-api",
          fetchedAt: new Date().toISOString(),
        }),
      };

      exchangeService.registerProvider(customEurVesProvider);

      const pairs = exchangeService.getSupportedPairs();
      expect(pairs).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ fromCurrency: "USD", toCurrency: "VES" }),
          expect.objectContaining({ fromCurrency: "EUR", toCurrency: "VES" }),
        ])
      );

      const conversion = await exchangeService.convert(5, "EUR", "VES");
      expect(conversion.convertedAmount).toBe("4801.25");
      expect(conversion.provider).toBe("eur-ves-custom-api");
    });
  });
});
