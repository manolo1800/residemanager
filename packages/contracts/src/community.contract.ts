import { z } from "zod";

// ==========================================
// 1. Actas (Minutes)
// ==========================================
export const minuteTypeEnum = z.enum(["violation", "assembly", "sanction"]);
export const minuteStatusEnum = z.enum(["draft", "issued", "notified", "closed"]);

export const attachmentItemSchema = z.object({
  name: z.string(),
  url: z.string(),
  size: z.number().optional(),
  type: z.string().optional(),
});

export const createMinuteSchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
  type: minuteTypeEnum,
  title: z.string().min(3, "El título debe tener al menos 3 caracteres"),
  body: z.string().min(10, "El contenido del acta debe tener al menos 10 caracteres"),
  unitId: z.string().uuid().optional().nullable(),
  personId: z.string().uuid().optional().nullable(),
  attachments: z.array(attachmentItemSchema).optional().default([]),
});

export const updateMinuteSchema = z.object({
  title: z.string().min(3).optional(),
  body: z.string().min(10).optional(),
  unitId: z.string().uuid().optional().nullable(),
  personId: z.string().uuid().optional().nullable(),
  attachments: z.array(attachmentItemSchema).optional(),
});

export const closeMinuteSchema = z.object({
  resolutionNotes: z.string().min(3, "Debe ingresar notas de resolución para el cierre"),
});

export type CreateMinuteRequest = z.infer<typeof createMinuteSchema>;
export type UpdateMinuteRequest = z.infer<typeof updateMinuteSchema>;
export type CloseMinuteRequest = z.infer<typeof closeMinuteSchema>;

// ==========================================
// 2. Incidencias (Incidents)
// ==========================================
export const incidentPriorityEnum = z.enum(["low", "medium", "high"]);
export const incidentStatusEnum = z.enum(["open", "in_progress", "resolved", "closed"]);

export const createIncidentSchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
  area: z.string().min(2, "El área afectada es requerida"),
  title: z.string().min(3, "El título debe tener al menos 3 caracteres"),
  description: z.string().min(5, "La descripción debe tener al menos 5 caracteres"),
  priority: incidentPriorityEnum.optional().default("medium"),
  attachments: z.array(attachmentItemSchema).optional().default([]),
  assignedStaffId: z.string().uuid().optional().nullable(),
  supplierId: z.string().uuid().optional().nullable(),
});

export const updateIncidentSchema = z.object({
  area: z.string().min(2).optional(),
  title: z.string().min(3).optional(),
  description: z.string().min(5).optional(),
  priority: incidentPriorityEnum.optional(),
  attachments: z.array(attachmentItemSchema).optional(),
});

export const assignIncidentSchema = z.object({
  assignedStaffId: z.string().uuid().optional().nullable(),
  supplierId: z.string().uuid().optional().nullable(),
});

export const resolveIncidentSchema = z.object({
  resolutionNotes: z.string().min(3, "Las notas de resolución son requeridas"),
});

export const closeIncidentSchema = z.object({
  resolutionNotes: z.string().optional().nullable(),
});

export type CreateIncidentRequest = z.infer<typeof createIncidentSchema>;
export type UpdateIncidentRequest = z.infer<typeof updateIncidentSchema>;
export type AssignIncidentRequest = z.infer<typeof assignIncidentSchema>;
export type ResolveIncidentRequest = z.infer<typeof resolveIncidentSchema>;
export type CloseIncidentRequest = z.infer<typeof closeIncidentSchema>;

// ==========================================
// 3. Quejas y Sugerencias (Complaints)
// ==========================================
export const complaintTargetTypeEnum = z.enum(["resident", "condominium"]);
export const complaintStatusEnum = z.enum(["open", "in_review", "resolved", "dismissed"]);

export const createComplaintSchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
  isAnonymous: z.boolean().optional().default(false),
  targetType: complaintTargetTypeEnum,
  targetPersonId: z.string().uuid().optional().nullable(),
  targetUnitId: z.string().uuid().optional().nullable(),
  subject: z.string().min(3, "El asunto debe tener al menos 3 caracteres"),
  description: z.string().min(5, "El detalle de la queja debe tener al menos 5 caracteres"),
});

export const updateComplaintSchema = z.object({
  subject: z.string().min(3).optional(),
  description: z.string().min(5).optional(),
  status: complaintStatusEnum.optional(),
});

export const respondComplaintSchema = z.object({
  message: z.string().min(1, "El mensaje de respuesta no puede estar vacío"),
});

export const closeComplaintSchema = z.object({
  status: z.enum(["resolved", "dismissed"]),
  resolutionNotes: z.string().min(3, "Indique las notas de cierre o motivo de desestimación"),
});

export type CreateComplaintRequest = z.infer<typeof createComplaintSchema>;
export type UpdateComplaintRequest = z.infer<typeof updateComplaintSchema>;
export type RespondComplaintRequest = z.infer<typeof respondComplaintSchema>;
export type CloseComplaintRequest = z.infer<typeof closeComplaintSchema>;
