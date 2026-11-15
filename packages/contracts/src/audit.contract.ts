import { z } from "zod";

export const auditLogQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  entity: z.string().optional(),
  entityId: z.string().optional(),
  action: z.string().optional(),
  userId: z.string().uuid().optional(),
  condominiumId: z.string().uuid().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;

export const auditLogItemSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  condominiumId: z.string().uuid().nullable().optional(),
  userId: z.string().uuid().nullable().optional(),
  action: z.string(),
  entity: z.string(),
  entityId: z.string(),
  oldValues: z.record(z.any()).nullable().optional(),
  newValues: z.record(z.any()).nullable().optional(),
  ipAddress: z.string().nullable().optional(),
  createdAt: z.union([z.string(), z.date()]),
});

export type AuditLogItem = z.infer<typeof auditLogItemSchema>;

export const auditLogListResponseSchema = z.object({
  data: z.array(auditLogItemSchema),
  meta: z.object({
    total: z.number(),
    page: z.number(),
    limit: z.number(),
    totalPages: z.number(),
  }),
});

export type AuditLogListResponse = z.infer<typeof auditLogListResponseSchema>;
