import { z } from "zod";
import { uuidSchema } from "./common.schema";

export const loginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  condominiumId: uuidSchema.optional(),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const authTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number(),
  tokenType: z.literal("Bearer"),
});

export type AuthTokens = z.infer<typeof authTokensSchema>;

export const loginResponseSchema = z.object({
  tokens: authTokensSchema,
  user: z.object({
    id: uuidSchema,
    email: z.string().email(),
    fullName: z.string(),
    locale: z.string(),
    isSuperAdmin: z.boolean(),
  }),
  tenant: z.object({
    id: uuidSchema,
    name: z.string(),
    slug: z.string(),
  }),
  condominium: z
    .object({
      id: uuidSchema,
      name: z.string(),
      code: z.string(),
      type: z.string(),
      timezone: z.string(),
      baseCurrency: z.string(),
    })
    .nullable(),
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
});

export type LoginResponse = z.infer<typeof loginResponseSchema>;

export const refreshTokenRequestSchema = z.object({
  refreshToken: z.string(),
});

export type RefreshTokenRequest = z.infer<typeof refreshTokenRequestSchema>;

export const switchCondominiumRequestSchema = z.object({
  condominiumId: uuidSchema,
});

export type SwitchCondominiumRequest = z.infer<typeof switchCondominiumRequestSchema>;

export const checkEmailRequestSchema = z.object({
  email: z.string().email(),
});

export type CheckEmailRequest = z.infer<typeof checkEmailRequestSchema>;

export const checkEmailResponseSchema = z.object({
  exists: z.boolean(),
  email: z.string().email(),
});

export type CheckEmailResponse = z.infer<typeof checkEmailResponseSchema>;

export const registerCondominiumRequestSchema = z.preprocess(
  (val: any) => {
    if (val && typeof val === "object") {
      const admin = val.admin || {};
      const condo = val.condominium || {};
      const hasCondoData = Boolean(
        val.condoName ||
        condo.name ||
        val.createCondo === true ||
        (val.createCondo !== false && (val.condoName || condo.name))
      );
      return {
        adminEmail: val.adminEmail ?? admin.email,
        adminPassword: val.adminPassword ?? admin.password,
        adminFullName: val.adminFullName ?? admin.fullName,
        adminPhone: val.adminPhone ?? admin.phone,
        tenantName: val.tenantName ?? val.adminTenantName ?? admin.tenantName,
        createCondo: val.createCondo !== undefined ? Boolean(val.createCondo) : hasCondoData,
        condoName: val.condoName ?? condo.name,
        condoCode: val.condoCode ?? condo.code,
        condoType: val.condoType ?? condo.type ?? "buildings",
        condoAddress: val.condoAddress ?? condo.address ?? "",
        baseCurrency: val.baseCurrency ?? condo.currency ?? condo.baseCurrency ?? "USD",
      };
    }
    return val;
  },
  z.object({
    adminEmail: z.string().email(),
    adminPassword: z.string().min(8),
    adminFullName: z.string().min(2),
    adminPhone: z.string().optional().nullable(),
    tenantName: z.string().optional().nullable(),
    createCondo: z.boolean().optional().default(false),
    condoName: z.string().min(2).max(255).optional().nullable(),
    condoCode: z.string().max(50).optional().nullable(),
    condoType: z.enum(["buildings", "houses"]).optional().default("buildings"),
    condoAddress: z.string().optional().default(""),
    baseCurrency: z.string().optional().default("USD"),
  })
);

export type RegisterCondominiumRequest = z.infer<typeof registerCondominiumRequestSchema>;

export const registerResidentRequestSchema = z.object({
  fullName: z.string().min(2).max(255),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().optional().nullable(),
  documentType: z.string().min(1).max(20).default("V"),
  documentNumber: z.string().min(1).max(50),
  condominiumId: uuidSchema.optional().nullable(),
  unitCode: z.string().optional().nullable(),
});

export type RegisterResidentRequest = z.infer<typeof registerResidentRequestSchema>;

export const forgotPasswordRequestSchema = z.object({
  email: z.string().email("Correo electrónico inválido"),
});

export type ForgotPasswordRequest = z.infer<typeof forgotPasswordRequestSchema>;

export const forgotPasswordResponseSchema = z.object({
  message: z.string(),
  email: z.string().email(),
  expiresAt: z.string(),
  expiresInSeconds: z.number(),
});

export type ForgotPasswordResponse = z.infer<typeof forgotPasswordResponseSchema>;

export const verifyResetCodeRequestSchema = z.object({
  email: z.string().email("Correo electrónico inválido"),
  code: z
    .string()
    .trim()
    .length(8, "El código de recuperación debe tener exactamente 8 caracteres"),
});

export type VerifyResetCodeRequest = z.infer<typeof verifyResetCodeRequestSchema>;

export const verifyResetCodeResponseSchema = z.object({
  valid: z.boolean(),
  expiresAt: z.string(),
  remainingSeconds: z.number(),
});

export type VerifyResetCodeResponse = z.infer<typeof verifyResetCodeResponseSchema>;

export const resetPasswordRequestSchema = z.object({
  email: z.string().email("Correo electrónico inválido"),
  code: z
    .string()
    .trim()
    .length(8, "El código de recuperación debe tener exactamente 8 caracteres"),
  newPassword: z
    .string()
    .min(8, "La nueva contraseña debe tener al menos 8 caracteres"),
});

export type ResetPasswordRequest = z.infer<typeof resetPasswordRequestSchema>;

export const resetPasswordResponseSchema = z.object({
  message: z.string(),
});

export type ResetPasswordResponse = z.infer<typeof resetPasswordResponseSchema>;
