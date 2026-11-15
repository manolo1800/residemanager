import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthService } from "../modules/identity/application/services/auth.service";
import { TokenService } from "../common/security/token.service";
import { PasswordService } from "../common/security/password.service";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { BadRequestException } from "@nestjs/common";

describe("Password Recovery (8-character code, 15m TTL, Resend email)", () => {
  let authService: AuthService;
  let tokenService: TokenService;
  let passwordService: PasswordService;
  let mockUserRepo: any;
  let mockSessionRepo: any;
  let mockTenantRepo: any;
  let mockEmailService: any;

  let activeTokenStore: any = null;

  beforeEach(() => {
    activeTokenStore = null;
    const configService = new ConfigService({
      JWT_ACCESS_SECRET: "test-secret",
      JWT_ACCESS_TTL: "15m",
      RESEND_API_KEY: "re_test_key",
      EMAIL: "noreplay@residemanager.com",
    });
    tokenService = new TokenService(new JwtService(), configService);
    passwordService = new PasswordService();

    mockUserRepo = {
      findByEmail: vi.fn().mockResolvedValue({
        id: "11111111-1111-1111-1111-111111111111",
        email: "admin@sgc.app",
        fullName: "Administrador Principal",
        status: "active",
      }),
      createPasswordResetToken: vi.fn().mockImplementation(async (params) => {
        activeTokenStore = {
          id: "22222222-2222-2222-2222-222222222222",
          ...params,
          usedAt: null,
          attempts: 0,
        };
        return activeTokenStore;
      }),
      findLatestActivePasswordResetToken: vi.fn().mockImplementation(async () => {
        if (activeTokenStore && !activeTokenStore.usedAt) {
          return activeTokenStore;
        }
        return null;
      }),
      incrementPasswordResetAttempts: vi
        .fn()
        .mockImplementation(async (_id, current) => {
          if (activeTokenStore) {
            activeTokenStore.attempts = current + 1;
            if (activeTokenStore.attempts >= 5) {
              activeTokenStore.usedAt = new Date();
            }
          }
        }),
      markPasswordResetTokenUsed: vi.fn().mockImplementation(async () => {
        if (activeTokenStore) {
          activeTokenStore.usedAt = new Date();
        }
      }),
      updatePassword: vi.fn().mockResolvedValue(undefined),
    };

    mockSessionRepo = {
      deleteAllForUser: vi.fn().mockResolvedValue(undefined),
    };

    mockTenantRepo = {};

    mockEmailService = {
      sendPasswordResetEmail: vi
        .fn()
        .mockResolvedValue({ id: "resend_msg_123", sent: true }),
    };

    authService = new AuthService(
      mockUserRepo,
      mockSessionRepo,
      mockTenantRepo,
      passwordService,
      tokenService,
      {} as any,
      undefined,
      undefined,
      undefined,
      undefined,
      mockEmailService
    );
  });

  it("generates an 8-character code with 15-minute validity and sends it via EmailService (Resend)", async () => {
    const result = await authService.forgotPassword(
      { email: "admin@sgc.app" },
      "127.0.0.1",
      "Vitest"
    );

    expect(result.email).toBe("admin@sgc.app");
    expect(result.expiresInSeconds).toBe(900); // 15 minutes
    expect(new Date(result.expiresAt).getTime()).toBeGreaterThan(Date.now());

    expect(mockEmailService.sendPasswordResetEmail).toHaveBeenCalledTimes(1);
    const emailCall = mockEmailService.sendPasswordResetEmail.mock.calls[0][0];
    expect(emailCall.to).toBe("admin@sgc.app");
    expect(emailCall.expiresInMinutes).toBe(15);
    expect(emailCall.code).toHaveLength(8);
    expect(emailCall.code).toMatch(/^[A-Z0-9]{8}$/);
  });

  it("verifies a valid 8-character code and returns remaining validity seconds", async () => {
    await authService.forgotPassword({ email: "admin@sgc.app" });
    const sentCode =
      mockEmailService.sendPasswordResetEmail.mock.calls[0][0].code;

    const verifyRes = await authService.verifyResetCode({
      email: "admin@sgc.app",
      code: sentCode.toLowerCase(), // Case-insensitive check
    });

    expect(verifyRes.valid).toBe(true);
    expect(verifyRes.remainingSeconds).toBeGreaterThan(890);
    expect(verifyRes.remainingSeconds).toBeLessThanOrEqual(900);
  });

  it("rejects an expired code after 15 minutes", async () => {
    await authService.forgotPassword({ email: "admin@sgc.app" });
    const sentCode =
      mockEmailService.sendPasswordResetEmail.mock.calls[0][0].code;

    // Simulate token expired 1 second ago
    activeTokenStore.expiresAt = new Date(Date.now() - 1000);

    await expect(
      authService.resetPassword({
        email: "admin@sgc.app",
        code: sentCode,
        newPassword: "NewSecurePassword123!",
      })
    ).rejects.toThrow(BadRequestException);
  });

  it("resets the password with a valid 8-character code and revokes active sessions", async () => {
    await authService.forgotPassword({ email: "admin@sgc.app" });
    const sentCode =
      mockEmailService.sendPasswordResetEmail.mock.calls[0][0].code;

    const resetRes = await authService.resetPassword({
      email: "admin@sgc.app",
      code: sentCode,
      newPassword: "NewSecurePassword123!",
    });

    expect(resetRes.message).toContain("actualizada exitosamente");
    expect(mockUserRepo.updatePassword).toHaveBeenCalledTimes(1);
    expect(mockUserRepo.markPasswordResetTokenUsed).toHaveBeenCalledTimes(1);
    expect(mockSessionRepo.deleteAllForUser).toHaveBeenCalledWith(
      "11111111-1111-1111-1111-111111111111"
    );
  });
});
