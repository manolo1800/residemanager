"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  FileText,
  AlertTriangle,
  MessageSquareWarning,
  Plus,
  Search,
  Check,
  X,
  RefreshCw,
  TrendingDown,
  Layers,
  ChevronRight,
  ShieldCheck,
  Building,
  Clock,
  Sparkles,
  Copy,
  Info,
  CheckCircle2,
  Lock,
  Send,
  UserCheck,
  AlertCircle,
  FileCheck,
  Printer,
  Eye,
  UserX,
  Wrench,
  Flame,
  BadgeAlert,
  ArrowRight,
  ExternalLink,
  Users,
  Truck,
  Percent,
  CreditCard,
  TrendingUp,
} from "lucide-react";
import { fetchApi } from "../../../lib/api";

interface CommunityViewProps {
  condoDetails: any;
  currentUser: any;
  notify: (msg: string) => void;
}

export function CommunityView({
  condoDetails,
  currentUser,
  notify,
}: CommunityViewProps) {
  // Navigation tabs inside Community module
  const [activeTab, setActiveTab] = useState<
    "minutes" | "incidents" | "complaints"
  >("minutes");

  // Loading & Data states
  const [loading, setLoading] = useState<boolean>(true);
  const [minutes, setMinutes] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [suppliersList, setSuppliersList] = useState<any[]>([]);
  const [unitsList, setUnitsList] = useState<any[]>([]);
  const [personsList, setPersonsList] = useState<any[]>([]);

  // Minutes Filters & State
  const [minuteStatusFilter, setMinuteStatusFilter] = useState<string>("all");
  const [minuteTypeFilter, setMinuteTypeFilter] = useState<string>("all");
  const [minuteSearch, setMinuteSearch] = useState<string>("");

  // Incidents Filters & State
  const [incidentStatusFilter, setIncidentStatusFilter] = useState<string>("all");
  const [incidentPriorityFilter, setIncidentPriorityFilter] = useState<string>("all");
  const [incidentSearch, setIncidentSearch] = useState<string>("");

  // Complaints Filters & State
  const [complaintStatusFilter, setComplaintStatusFilter] = useState<string>("all");
  const [complaintTargetFilter, setComplaintTargetFilter] = useState<string>("all");
  const [complaintSearch, setComplaintSearch] = useState<string>("");

  // Modals state
  const [showNewMinuteModal, setShowNewMinuteModal] = useState<boolean>(false);
  const [showMinutePdfModal, setShowMinutePdfModal] = useState<boolean>(false);
  const [showCloseMinuteModal, setShowCloseMinuteModal] = useState<boolean>(false);
  const [selectedMinute, setSelectedMinute] = useState<any>(null);

  const [showNewIncidentModal, setShowNewIncidentModal] = useState<boolean>(false);
  const [showAssignIncidentModal, setShowAssignIncidentModal] = useState<boolean>(false);
  const [showResolveIncidentModal, setShowResolveIncidentModal] = useState<boolean>(false);
  const [selectedIncident, setSelectedIncident] = useState<any>(null);

  const [showNewComplaintModal, setShowNewComplaintModal] = useState<boolean>(false);
  const [showComplaintThreadModal, setShowComplaintThreadModal] = useState<boolean>(false);
  const [showCloseComplaintModal, setShowCloseComplaintModal] = useState<boolean>(false);
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);

  // Forms
  const [minuteForm, setMinuteForm] = useState({
    type: "assembly" as "violation" | "assembly" | "sanction",
    title: "",
    body: "",
    unitId: "",
    personId: "",
  });

  const [closeMinuteForm, setCloseMinuteForm] = useState({
    resolutionNotes: "",
  });

  const [incidentForm, setIncidentForm] = useState({
    area: "",
    title: "",
    description: "",
    priority: "medium" as "low" | "medium" | "high",
    assignedStaffId: "",
    supplierId: "",
  });

  const [assignIncidentForm, setAssignIncidentForm] = useState({
    assignedStaffId: "",
    supplierId: "",
  });

  const [resolveIncidentForm, setResolveIncidentForm] = useState({
    resolutionNotes: "",
  });

  const [complaintForm, setComplaintForm] = useState({
    isAnonymous: false,
    targetType: "condominium" as "resident" | "condominium",
    targetUnitId: "",
    targetPersonId: "",
    subject: "",
    description: "",
  });

  const [replyMessage, setReplyMessage] = useState("");
  const [closeComplaintForm, setCloseComplaintForm] = useState({
    status: "resolved" as "resolved" | "dismissed",
    resolutionNotes: "",
  });

  const condoId = condoDetails?.id;

  // Load all community data
  const loadCommunityData = async () => {
    if (!condoId) return;
    setLoading(true);
    try {
      const [minRes, incRes, compRes, staffRes, supRes, unitRes, perRes] = await Promise.all([
        fetchApi<any[]>(`/minutes?condominiumId=${condoId}`),
        fetchApi<any[]>(`/incidents?condominiumId=${condoId}`),
        fetchApi<any[]>(`/complaints?condominiumId=${condoId}`),
        fetchApi<any[]>(`/staff?condominiumId=${condoId}`).catch(() => []),
        fetchApi<any[]>(`/suppliers?condominiumId=${condoId}`).catch(() => []),
        fetchApi<any[]>(`/condominiums/${condoId}/units`).catch(() => []),
        fetchApi<any[]>(`/properties/persons`).catch(() => []),
      ]);

      setMinutes(Array.isArray(minRes) ? minRes : []);
      setIncidents(Array.isArray(incRes) ? incRes : []);
      setComplaints(Array.isArray(compRes) ? compRes : []);
      setStaffList(Array.isArray(staffRes) ? staffRes : []);
      setSuppliersList(Array.isArray(supRes) ? supRes : []);
      setUnitsList(Array.isArray(unitRes) ? unitRes : []);
      setPersonsList(Array.isArray(perRes) ? perRes : []);
    } catch (err: any) {
      notify(`Error al cargar datos comunitarios: ${err.message || err}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCommunityData();
  }, [condoId]);

  // Copy helper
  const copyToClipboard = (text: string, label: string = "Copiado") => {
    navigator.clipboard.writeText(text);
    notify(`${label} al portapapeles`);
  };

  // ==========================================
  // HANDLERS: ACTAS (MINUTES)
  // ==========================================
  const handleCreateMinute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!minuteForm.title || !minuteForm.body) {
      notify("Complete el título y contenido del acta");
      return;
    }
    try {
      await fetchApi("/minutes", {
        method: "POST",
        body: JSON.stringify({
          condominiumId: condoId,
          type: minuteForm.type,
          title: minuteForm.title,
          body: minuteForm.body,
          unitId: minuteForm.unitId || undefined,
          personId: minuteForm.personId || undefined,
        }),
      });
      notify("Acta borrador creada con número consecutivo automático");
      setShowNewMinuteModal(false);
      setMinuteForm({
        type: "assembly",
        title: "",
        body: "",
        unitId: "",
        personId: "",
      });
      loadCommunityData();
    } catch (err: any) {
      notify(`Error al crear acta: ${err.message || err}`);
    }
  };

  const handleIssueMinute = async (minute: any) => {
    if (!confirm(`¿Está seguro de emitir formalmente el Acta #${minute.sequentialNumber}? Esta acción generará el hash criptográfico SHA-256 inmutable y bloqueará futuras ediciones (BR-035/036).`)) {
      return;
    }
    try {
      await fetchApi(`/minutes/${minute.id}/issue`, {
        method: "PATCH",
      });
      notify(`Acta #${minute.sequentialNumber} emitida y sellada con SHA-256`);
      loadCommunityData();
    } catch (err: any) {
      notify(`Error al emitir acta: ${err.message || err}`);
    }
  };

  const handleNotifyMinute = async (minute: any) => {
    try {
      await fetchApi(`/minutes/${minute.id}/notify`, {
        method: "PATCH",
      });
      notify(`Acta #${minute.sequentialNumber} notificada formalmente al involucrado`);
      loadCommunityData();
    } catch (err: any) {
      notify(`Error al notificar: ${err.message || err}`);
    }
  };

  const handleCloseMinute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMinute || !closeMinuteForm.resolutionNotes) {
      notify("Debe ingresar las notas de resolución");
      return;
    }
    try {
      await fetchApi(`/minutes/${selectedMinute.id}/close`, {
        method: "PATCH",
        body: JSON.stringify(closeMinuteForm),
      });
      notify(`Acta #${selectedMinute.sequentialNumber} cerrada satisfactoriamente`);
      setShowCloseMinuteModal(false);
      setSelectedMinute(null);
      setCloseMinuteForm({ resolutionNotes: "" });
      loadCommunityData();
    } catch (err: any) {
      notify(`Error al cerrar acta: ${err.message || err}`);
    }
  };

  // ==========================================
  // HANDLERS: INCIDENCIAS (INCIDENTS)
  // ==========================================
  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentForm.area || !incidentForm.title || !incidentForm.description) {
      notify("Complete el área, título y descripción de la falla");
      return;
    }
    try {
      await fetchApi("/incidents", {
        method: "POST",
        body: JSON.stringify({
          condominiumId: condoId,
          area: incidentForm.area,
          title: incidentForm.title,
          description: incidentForm.description,
          priority: incidentForm.priority,
          assignedStaffId: incidentForm.assignedStaffId || undefined,
          supplierId: incidentForm.supplierId || undefined,
        }),
      });
      notify("Incidencia en instalaciones reportada");
      setShowNewIncidentModal(false);
      setIncidentForm({
        area: "",
        title: "",
        description: "",
        priority: "medium",
        assignedStaffId: "",
        supplierId: "",
      });
      loadCommunityData();
    } catch (err: any) {
      notify(`Error al reportar incidencia: ${err.message || err}`);
    }
  };

  const handleAssignIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident) return;
    try {
      await fetchApi(`/incidents/${selectedIncident.id}/assign`, {
        method: "PATCH",
        body: JSON.stringify({
          assignedStaffId: assignIncidentForm.assignedStaffId || undefined,
          supplierId: assignIncidentForm.supplierId || undefined,
        }),
      });
      notify("Responsable asignado a la incidencia");
      setShowAssignIncidentModal(false);
      setSelectedIncident(null);
      setAssignIncidentForm({ assignedStaffId: "", supplierId: "" });
      loadCommunityData();
    } catch (err: any) {
      notify(`Error al asignar: ${err.message || err}`);
    }
  };

  const handleResolveIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident || !resolveIncidentForm.resolutionNotes) {
      notify("Ingrese el informe de resolución");
      return;
    }
    try {
      await fetchApi(`/incidents/${selectedIncident.id}/resolve`, {
        method: "PATCH",
        body: JSON.stringify(resolveIncidentForm),
      });
      notify("Incidencia marcada como resuelta");
      setShowResolveIncidentModal(false);
      setSelectedIncident(null);
      setResolveIncidentForm({ resolutionNotes: "" });
      loadCommunityData();
    } catch (err: any) {
      notify(`Error al resolver: ${err.message || err}`);
    }
  };

  const handleCloseIncident = async (incident: any) => {
    if (!confirm(`¿Confirma el cierre definitivo de la incidencia "${incident.title}"?`)) return;
    try {
      await fetchApi(`/incidents/${incident.id}/close`, {
        method: "PATCH",
        body: JSON.stringify({}),
      });
      notify("Incidencia cerrada definitivamente");
      loadCommunityData();
    } catch (err: any) {
      notify(`Error al cerrar incidencia: ${err.message || err}`);
    }
  };

  // ==========================================
  // HANDLERS: QUEJAS Y SUGERENCIAS (COMPLAINTS)
  // ==========================================
  const handleCreateComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintForm.subject || !complaintForm.description) {
      notify("Complete el asunto y detalle de la queja");
      return;
    }
    try {
      await fetchApi("/complaints", {
        method: "POST",
        body: JSON.stringify({
          condominiumId: condoId,
          isAnonymous: complaintForm.isAnonymous,
          targetType: complaintForm.targetType,
          targetUnitId: complaintForm.targetUnitId || undefined,
          targetPersonId: complaintForm.targetPersonId || undefined,
          subject: complaintForm.subject,
          description: complaintForm.description,
        }),
      });
      notify(complaintForm.isAnonymous ? "Queja anónima enviada (Identidad protegida)" : "Queja comunitaria enviada");
      setShowNewComplaintModal(false);
      setComplaintForm({
        isAnonymous: false,
        targetType: "condominium",
        targetUnitId: "",
        targetPersonId: "",
        subject: "",
        description: "",
      });
      loadCommunityData();
    } catch (err: any) {
      notify(`Error al enviar queja: ${err.message || err}`);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint || !replyMessage.trim()) return;
    try {
      await fetchApi(`/complaints/${selectedComplaint.id}/respond`, {
        method: "POST",
        body: JSON.stringify({ message: replyMessage.trim() }),
      });
      notify("Respuesta enviada a la conversación");
      setReplyMessage("");
      const updated = await fetchApi<any>(`/complaints/${selectedComplaint.id}`);
      setSelectedComplaint(updated);
      loadCommunityData();
    } catch (err: any) {
      notify(`Error al responder: ${err.message || err}`);
    }
  };

  const handleCloseComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint || !closeComplaintForm.resolutionNotes) {
      notify("Ingrese el motivo o nota de resolución");
      return;
    }
    try {
      await fetchApi(`/complaints/${selectedComplaint.id}/close`, {
        method: "PATCH",
        body: JSON.stringify(closeComplaintForm),
      });
      notify(closeComplaintForm.status === "resolved" ? "Queja marcada como Resuelta" : "Queja desestimada");
      setShowCloseComplaintModal(false);
      setShowComplaintThreadModal(false);
      setSelectedComplaint(null);
      setCloseComplaintForm({ status: "resolved", resolutionNotes: "" });
      loadCommunityData();
    } catch (err: any) {
      notify(`Error al cerrar queja: ${err.message || err}`);
    }
  };

  // ==========================================
  // FILTERS COMPUTED
  // ==========================================
  const filteredMinutes = useMemo(() => {
    return minutes.filter((m) => {
      const matchStatus = minuteStatusFilter === "all" || m.status === minuteStatusFilter;
      const matchType = minuteTypeFilter === "all" || m.type === minuteTypeFilter;
      const matchText =
        !minuteSearch ||
        m.title.toLowerCase().includes(minuteSearch.toLowerCase()) ||
        m.body.toLowerCase().includes(minuteSearch.toLowerCase()) ||
        String(m.sequentialNumber).includes(minuteSearch) ||
        (m.unitCode && m.unitCode.toLowerCase().includes(minuteSearch.toLowerCase()));
      return matchStatus && matchType && matchText;
    });
  }, [minutes, minuteStatusFilter, minuteTypeFilter, minuteSearch]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((i) => {
      const matchStatus = incidentStatusFilter === "all" || i.status === incidentStatusFilter;
      const matchPriority = incidentPriorityFilter === "all" || i.priority === incidentPriorityFilter;
      const matchText =
        !incidentSearch ||
        i.title.toLowerCase().includes(incidentSearch.toLowerCase()) ||
        i.area.toLowerCase().includes(incidentSearch.toLowerCase()) ||
        i.description.toLowerCase().includes(incidentSearch.toLowerCase());
      return matchStatus && matchPriority && matchText;
    });
  }, [incidents, incidentStatusFilter, incidentPriorityFilter, incidentSearch]);

  const filteredComplaints = useMemo(() => {
    return complaints.filter((c) => {
      const matchStatus = complaintStatusFilter === "all" || c.status === complaintStatusFilter;
      const matchTarget = complaintTargetFilter === "all" || c.targetType === complaintTargetFilter;
      const matchText =
        !complaintSearch ||
        c.subject.toLowerCase().includes(complaintSearch.toLowerCase()) ||
        c.description.toLowerCase().includes(complaintSearch.toLowerCase()) ||
        (c.reporterName && c.reporterName.toLowerCase().includes(complaintSearch.toLowerCase()));
      return matchStatus && matchTarget && matchText;
    });
  }, [complaints, complaintStatusFilter, complaintTargetFilter, complaintSearch]);

  // Counters
  const issuedMinutesCount = minutes.filter((m) => m.status === "issued" || m.status === "notified" || m.status === "closed").length;
  const activeIncidentsCount = incidents.filter((i) => i.status === "open" || i.status === "in_progress").length;
  const highPriorityIncidentsCount = incidents.filter((i) => i.priority === "high" && (i.status === "open" || i.status === "in_progress")).length;
  const openComplaintsCount = complaints.filter((c) => c.status === "open" || c.status === "in_review").length;
  const anonymousComplaintsCount = complaints.filter((c) => c.isAnonymous).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ================= HEADER HERO BANNER (Identical to Expenses & Reconciliation) ================= */}
      <div className="bg-[#0A0A0A] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-neutral-800">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-10 -mb-10 w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold backdrop-blur-md border border-teal-400/30">
              <MessageSquareWarning className="w-3.5 h-3.5" />
              <span>Fase 9: Actas, Incidencias y Quejas Comunitarias</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Gestión Comunitaria, Actas Formales e Incidencias
            </h1>
            <p className="text-neutral-300 text-sm max-w-2xl leading-relaxed">
              Documentación legal con actas correlativas selladas con SHA-256 (BR-034/036), seguimiento operativo
              de fallas en instalaciones comunitarias y buzón vecinal con protección de anonimato (BR-037).
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-3">
            <button
              onClick={() => setShowNewMinuteModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl font-medium shadow-lg shadow-sm transition-all text-xs active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nueva Acta Formal
            </button>
            <button
              onClick={() => setShowNewIncidentModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl font-medium transition-all text-xs active:scale-95 shadow-sm backdrop-blur-md cursor-pointer"
            >
              <Wrench className="w-4 h-4" />
              Reportar Falla
            </button>
            <button
              onClick={() => setShowNewComplaintModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl font-medium transition-all text-xs active:scale-95 shadow-sm backdrop-blur-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Buzón Vecinal
            </button>
            <button
              onClick={loadCommunityData}
              disabled={loading}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition-all cursor-pointer backdrop-blur-md"
              title="Recargar datos"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-teal-300" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* ================= KEY METRICS / STATS CARDS (Exact match to Expenses & Revenues) ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Actas y Certificaciones */}
        <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span className="font-semibold flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-neutral-950" /> Actas Consecutivas
            </span>
            <span className="px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-950 text-[10px] font-bold border border-neutral-300">
              BR-034 Correlativas
            </span>
          </div>
          <div className="mt-2 text-2xl font-black text-neutral-900">
            {minutes.length} <span className="text-xs text-neutral-400 font-normal">Registradas</span>
          </div>
          <div className="mt-2 pt-2 border-t border-neutral-100 flex items-center justify-between text-[11px] text-neutral-500">
            <span className="flex items-center gap-1 text-emerald-600 font-medium">
              <Lock className="w-3 h-3" /> {issuedMinutesCount} Emitidas / Selladas
            </span>
            <span className="text-neutral-400 font-medium">
              {minutes.length - issuedMinutesCount} en Borrador
            </span>
          </div>
        </div>

        {/* KPI 2: Integridad Criptográfica */}
        <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span className="font-semibold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Sello de Integridad
            </span>
            <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              SHA-256 Activo
            </span>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 flex items-center gap-2">
            100% Inmutable
          </div>
          <div className="mt-2 pt-2 border-t border-neutral-100 text-[11px] text-neutral-500 font-medium flex items-center justify-between">
            <span>Blindaje legal ante asambleas</span>
            <span className="text-emerald-700 font-semibold font-mono text-[10px]">BR-036</span>
          </div>
        </div>

        {/* KPI 3: Incidencias en Instalaciones */}
        <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span className="font-semibold flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-amber-600" /> Incidencias Activas
            </span>
            {highPriorityIncidentsCount > 0 ? (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-200">
                <Flame className="w-3 h-3" /> {highPriorityIncidentsCount} Urgentes
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                Operativo
              </span>
            )}
          </div>
          <div className="mt-2 text-2xl font-black text-neutral-900">
            {activeIncidentsCount} <span className="text-xs text-neutral-400 font-normal">en atención</span>
          </div>
          <div className="mt-2 pt-2 border-t border-neutral-100 text-[11px] text-neutral-400 font-medium">
            Seguimiento de averías e intervenciones en áreas comunes
          </div>
        </div>

        {/* KPI 4: Buzón de Quejas y Sugerencias */}
        <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span className="font-semibold flex items-center gap-1.5">
              <MessageSquareWarning className="w-4 h-4 text-purple-600" /> Buzón Comunitario
            </span>
            <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-bold border border-purple-200">
              BR-037 Anonimato
            </span>
          </div>
          <div className="mt-2 text-2xl font-black text-neutral-900 flex items-center justify-between">
            <span>{openComplaintsCount} <span className="text-xs text-neutral-400 font-normal">Abiertas</span></span>
            <span className="text-sm text-purple-700 font-bold">{anonymousComplaintsCount} <span className="text-xs text-neutral-400 font-normal">Anónimas</span></span>
          </div>
          <div className="mt-2 pt-2 border-t border-neutral-100 text-[11px] text-neutral-400 font-medium">
            Respuestas y seguimiento en hilo conversacional
          </div>
        </div>
      </div>

      {/* ================= NAVIGATION SUB-TABS ================= */}
      <div className="bg-white rounded-2xl p-2 shadow-xs border border-neutral-200/80 flex flex-wrap gap-2 text-xs font-semibold">
        {[
          {
            id: "minutes",
            label: "Actas Formales",
            icon: FileText,
            count: minutes.length,
          },
          {
            id: "incidents",
            label: "Incidencias en Instalaciones",
            icon: Wrench,
            count: incidents.length,
            alert: highPriorityIncidentsCount > 0,
          },
          {
            id: "complaints",
            label: "Buzón de Quejas y Sugerencias",
            icon: MessageSquareWarning,
            count: complaints.length,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${
                isActive
                  ? "bg-neutral-950 text-white shadow-sm"
                  : "text-neutral-600 hover:bg-neutral-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isActive ? "bg-white/20 text-white" : "bg-neutral-200 text-neutral-700"
                  }`}
                >
                  {tab.count}
                </span>
              )}
              {tab.alert && (
                <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse ml-1" />
              )}
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* TAB 1: ACTAS FORMALES (MINUTES)                           */}
      {/* ========================================================= */}
      {activeTab === "minutes" && (
        <div className="space-y-4">
          {/* Filters Bar matching Gastos y Egresos */}
          <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between text-neutral-700">
            <div className="flex-1 w-full md:w-auto relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="Buscar por título, # correlativo o contenido..."
                value={minuteSearch}
                onChange={(e) => setMinuteSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-800 placeholder-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              {/* Type Filter */}
              <select
                value={minuteTypeFilter}
                onChange={(e) => setMinuteTypeFilter(e.target.value)}
                className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-700 focus:bg-white focus:outline-none focus:border-neutral-400 cursor-pointer"
              >
                <option value="all">Todos los tipos</option>
                <option value="assembly">Asamblea de Propietarios</option>
                <option value="violation">Incumplimiento de Normas</option>
                <option value="sanction">Sanción Pecuniaria / Multa</option>
              </select>

              {/* Status Filter */}
              <select
                value={minuteStatusFilter}
                onChange={(e) => setMinuteStatusFilter(e.target.value)}
                className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-700 focus:bg-white focus:outline-none focus:border-neutral-400 cursor-pointer"
              >
                <option value="all">Todos los estados</option>
                <option value="draft">Borrador (Draft)</option>
                <option value="issued">Emitida (Issued)</option>
                <option value="notified">Notificada (Notified)</option>
                <option value="closed">Cerrada (Closed)</option>
              </select>

              <button
                onClick={() => setShowNewMinuteModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nueva Acta
              </button>
            </div>
          </div>

          {/* Minutes Cards List */}
          {filteredMinutes.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-neutral-200/80 shadow-xs">
              <FileText className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-neutral-800">No se encontraron actas formales</h3>
              <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto">
                No hay actas registradas que coincidan con los filtros seleccionados. Puede redactar una nueva acta formal con numeración consecutiva.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredMinutes.map((minute) => {
                const isDraft = minute.status === "draft";
                const isIssued = minute.status === "issued";
                const isNotified = minute.status === "notified";
                const isClosed = minute.status === "closed";

                return (
                  <div
                    key={minute.id}
                    className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 hover:shadow-sm transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 text-neutral-800"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Consecutive Badge */}
                        <span className="px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-950 border border-neutral-300 font-mono text-xs font-bold">
                          #ACT-{String(minute.sequentialNumber).padStart(4, "0")}
                        </span>

                        {/* Type Badge */}
                        {minute.type === "assembly" && (
                          <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 text-xs font-semibold">
                            🏛️ Asamblea General
                          </span>
                        )}
                        {minute.type === "violation" && (
                          <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
                            ⚠️ Incumplimiento
                          </span>
                        )}
                        {minute.type === "sanction" && (
                          <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold">
                            🚫 Sanción / Multa
                          </span>
                        )}

                        {/* Status Badge */}
                        {isDraft && (
                          <span className="px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-700 border border-neutral-200 text-xs font-medium">
                            📝 Borrador
                          </span>
                        )}
                        {isIssued && (
                          <span className="px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-950 border border-neutral-300 text-xs font-semibold flex items-center gap-1">
                            <Lock className="w-3 h-3 text-neutral-950" /> Emitida & Sellada
                          </span>
                        )}
                        {isNotified && (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold flex items-center gap-1">
                            <Send className="w-3 h-3 text-emerald-600" /> Notificada
                          </span>
                        )}
                        {isClosed && (
                          <span className="px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-200 text-xs font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-cyan-600" /> Cerrada
                          </span>
                        )}

                        {minute.unitCode && (
                          <span className="px-2 py-0.5 rounded text-[11px] bg-neutral-100 text-neutral-700 font-mono font-medium">
                            Unidad: {minute.unitCode}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-neutral-900 tracking-tight">
                        {minute.title}
                      </h3>

                      <p className="text-neutral-600 text-xs line-clamp-2 leading-relaxed">
                        {minute.body}
                      </p>

                      {/* Integrity Seal details if issued */}
                      {minute.integrityHash && (
                        <div className="flex items-center gap-2 pt-1">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-mono">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            SHA-256: {minute.integrityHash.slice(0, 18)}...
                          </div>
                          <button
                            onClick={() => copyToClipboard(minute.integrityHash, "Hash SHA-256 copiado")}
                            className="p-1 hover:bg-neutral-100 rounded text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
                            title="Copiar Hash Completo"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 self-end md:self-center shrink-0">
                      <button
                        onClick={() => {
                          setSelectedMinute(minute);
                          setShowMinutePdfModal(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5 text-neutral-600" />
                        Ver / Imprimir
                      </button>

                      {isDraft && (
                        <button
                          onClick={() => handleIssueMinute(minute)}
                          className="px-3 py-1.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold shadow-xs transition cursor-pointer flex items-center gap-1.5"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          Emitir (Sellar SHA-256)
                        </button>
                      )}

                      {isIssued && (
                        <button
                          onClick={() => handleNotifyMinute(minute)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition cursor-pointer flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Notificar Involucrado
                        </button>
                      )}

                      {(isIssued || isNotified) && (
                        <button
                          onClick={() => {
                            setSelectedMinute(minute);
                            setShowCloseMinuteModal(true);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-xs transition cursor-pointer flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Cerrar Acta
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: INCIDENCIAS EN INSTALACIONES (INCIDENTS)           */}
      {/* ========================================================= */}
      {activeTab === "incidents" && (
        <div className="space-y-4">
          {/* Filters Bar matching Gastos y Egresos */}
          <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between text-neutral-700">
            <div className="flex-1 w-full md:w-auto relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="Buscar por área, título o avería..."
                value={incidentSearch}
                onChange={(e) => setIncidentSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-800 placeholder-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <select
                value={incidentPriorityFilter}
                onChange={(e) => setIncidentPriorityFilter(e.target.value)}
                className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-700 focus:bg-white focus:outline-none focus:border-neutral-400 cursor-pointer"
              >
                <option value="all">Todas las Prioridades</option>
                <option value="high">Alta / Urgente 🔴</option>
                <option value="medium">Media 🟡</option>
                <option value="low">Baja 🔵</option>
              </select>

              <select
                value={incidentStatusFilter}
                onChange={(e) => setIncidentStatusFilter(e.target.value)}
                className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-700 focus:bg-white focus:outline-none focus:border-neutral-400 cursor-pointer"
              >
                <option value="all">Todos los Estados</option>
                <option value="open">Abierta (Sin Iniciar)</option>
                <option value="in_progress">En Progreso / Asignada</option>
                <option value="resolved">Resuelta</option>
                <option value="closed">Cerrada</option>
              </select>

              <button
                onClick={() => setShowNewIncidentModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Reportar Incidencia
              </button>
            </div>
          </div>

          {/* Incidents Cards */}
          {filteredIncidents.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-neutral-200/80 shadow-xs">
              <Wrench className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-neutral-800">No hay incidencias reportadas</h3>
              <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto">
                No hay fallas operativas que coincidan con los filtros. Puede registrar una nueva incidencia para asignarla al personal o proveedor contratado.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredIncidents.map((incident) => {
                const isOpen = incident.status === "open";
                const isInProgress = incident.status === "in_progress";
                const isResolved = incident.status === "resolved";
                const isClosed = incident.status === "closed";

                return (
                  <div
                    key={incident.id}
                    className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 hover:shadow-sm transition-all flex flex-col justify-between space-y-4 text-neutral-800"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-800 font-semibold text-xs flex items-center gap-1.5">
                          <Building className="w-3.5 h-3.5 text-neutral-950" />
                          {incident.area}
                        </span>

                        {incident.priority === "high" && (
                          <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1">
                            <Flame className="w-3.5 h-3.5 text-rose-600" />
                            Alta Prioridad
                          </span>
                        )}
                        {incident.priority === "medium" && (
                          <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
                            Prioridad Media
                          </span>
                        )}
                        {incident.priority === "low" && (
                          <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-medium">
                            Prioridad Baja
                          </span>
                        )}
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-neutral-900 tracking-tight">
                        {incident.title}
                      </h3>

                      <p className="text-neutral-600 text-xs leading-relaxed">
                        {incident.description}
                      </p>

                      {/* Assignment Info */}
                      <div className="pt-1 flex flex-wrap gap-2 text-xs">
                        {incident.assignedStaffName ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-100 border border-neutral-300 text-neutral-950 font-medium">
                            <UserCheck className="w-3.5 h-3.5 text-neutral-950" />
                            Personal: {incident.assignedStaffName}
                          </span>
                        ) : incident.supplierName ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-50 border border-cyan-200 text-cyan-700 font-medium">
                            <Building className="w-3.5 h-3.5 text-cyan-600" />
                            Proveedor: {incident.supplierName}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-500 font-medium">
                            <AlertCircle className="w-3.5 h-3.5 text-neutral-400" />
                            Sin responsable asignado
                          </span>
                        )}
                      </div>

                      {/* Resolution notes if present */}
                      {incident.resolutionNotes && (
                        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
                          <strong className="block text-emerald-800 mb-0.5">Informe de Reparación:</strong>
                          {incident.resolutionNotes}
                        </div>
                      )}
                    </div>

                    {/* Bottom Status & Actions */}
                    <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {isOpen && (
                          <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium">
                            Abierta
                          </span>
                        )}
                        {isInProgress && (
                          <span className="px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-950 border border-neutral-300 text-xs font-medium">
                            En Atención
                          </span>
                        )}
                        {isResolved && (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium">
                            Resuelta
                          </span>
                        )}
                        {isClosed && (
                          <span className="px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-700 border border-neutral-200 text-xs font-medium">
                            Cerrada
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {!isClosed && (
                          <button
                            onClick={() => {
                              setSelectedIncident(incident);
                              setShowAssignIncidentModal(true);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-medium transition cursor-pointer"
                          >
                            Asignar
                          </button>
                        )}

                        {(isOpen || isInProgress) && (
                          <button
                            onClick={() => {
                              setSelectedIncident(incident);
                              setShowResolveIncidentModal(true);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                          >
                            Resolver
                          </button>
                        )}

                        {isResolved && (
                          <button
                            onClick={() => handleCloseIncident(incident)}
                            className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold transition cursor-pointer"
                          >
                            Cerrar
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: BUZÓN DE QUEJAS Y SUGERENCIAS (COMPLAINTS)         */}
      {/* ========================================================= */}
      {activeTab === "complaints" && (
        <div className="space-y-4">
          {/* Filters Bar matching Gastos y Egresos */}
          <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between text-neutral-700">
            <div className="flex-1 w-full md:w-auto relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="Buscar en buzón comunitario..."
                value={complaintSearch}
                onChange={(e) => setComplaintSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-800 placeholder-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <select
                value={complaintTargetFilter}
                onChange={(e) => setComplaintTargetFilter(e.target.value)}
                className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-700 focus:bg-white focus:outline-none focus:border-neutral-400 cursor-pointer"
              >
                <option value="all">Todos los Destinatarios</option>
                <option value="condominium">Contra el Condominio / Áreas</option>
                <option value="resident">Contra Residente / Unidad</option>
              </select>

              <select
                value={complaintStatusFilter}
                onChange={(e) => setComplaintStatusFilter(e.target.value)}
                className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-700 focus:bg-white focus:outline-none focus:border-neutral-400 cursor-pointer"
              >
                <option value="all">Todos los Estados</option>
                <option value="open">Abierta (Sin Respuesta)</option>
                <option value="in_review">En Revisión / Conversación</option>
                <option value="resolved">Resuelta</option>
                <option value="dismissed">Desestimada</option>
              </select>

              <button
                onClick={() => setShowNewComplaintModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nueva Queja / Sugerencia
              </button>
            </div>
          </div>

          {/* Complaints Cards */}
          {filteredComplaints.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-neutral-200/80 shadow-xs">
              <MessageSquareWarning className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-neutral-800">No hay quejas o sugerencias</h3>
              <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto">
                El buzón comunitario se encuentra al día. Los residentes pueden enviar observaciones de forma anónima o identificada.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredComplaints.map((complaint) => {
                const responsesCount = Array.isArray(complaint.responses) ? complaint.responses.length : 0;
                const isAnonymous = complaint.isAnonymous;

                return (
                  <div
                    key={complaint.id}
                    className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 hover:shadow-sm transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 text-neutral-800"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Privacy pill */}
                        {isAnonymous ? (
                          <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 text-xs font-semibold flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                            Anónima (Identidad Protegida)
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-medium flex items-center gap-1">
                            <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                            {complaint.reporterName || "Residente Identificado"}
                          </span>
                        )}

                        {/* Target pill */}
                        {complaint.targetType === "condominium" ? (
                          <span className="px-2.5 py-0.5 rounded text-[11px] bg-neutral-100 text-neutral-700 font-medium">
                            Destino: Administración / Áreas Comunes
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded text-[11px] bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                            Destino: Residente {complaint.targetUnitCode ? `(Apto ${complaint.targetUnitCode})` : ""}
                          </span>
                        )}

                        {/* Status pill */}
                        {complaint.status === "open" && (
                          <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold">
                            Abierta
                          </span>
                        )}
                        {complaint.status === "in_review" && (
                          <span className="px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-950 border border-neutral-300 text-xs font-semibold">
                            En Revisión ({responsesCount} respuestas)
                          </span>
                        )}
                        {complaint.status === "resolved" && (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                            Resuelta
                          </span>
                        )}
                        {complaint.status === "dismissed" && (
                          <span className="px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-600 border border-neutral-200 text-xs font-medium">
                            Desestimada
                          </span>
                        )}
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-neutral-900 tracking-tight">
                        {complaint.subject}
                      </h3>

                      <p className="text-neutral-600 text-xs leading-relaxed line-clamp-2">
                        {complaint.description}
                      </p>

                      {complaint.resolutionNotes && (
                        <div className="pt-1 text-[11px] text-emerald-700 font-medium">
                          <strong>Conclusión:</strong> {complaint.resolutionNotes}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                      <button
                        onClick={() => {
                          setSelectedComplaint(complaint);
                          setShowComplaintThreadModal(true);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold shadow-xs transition cursor-pointer flex items-center gap-1.5"
                      >
                        <MessageSquareWarning className="w-3.5 h-3.5" />
                        Ver Conversación ({responsesCount})
                      </button>

                      {complaint.status !== "resolved" && complaint.status !== "dismissed" && (
                        <button
                          onClick={() => {
                            setSelectedComplaint(complaint);
                            setShowCloseComplaintModal(true);
                          }}
                          className="px-3 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-medium transition cursor-pointer"
                        >
                          Cerrar / Decisión
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* MODALES AUXILIARES (EXACT MATCH TO DASHBOARD DESIGN SYSTEM) */}
      {/* ========================================================= */}

      {/* 1. MODAL: NUEVA ACTA FORMAL */}
      {showNewMinuteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-xl rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-6 shadow-2xl text-neutral-900">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-neutral-950" />
                <h3 className="text-lg font-bold text-neutral-900">Redactar Acta Formal</h3>
              </div>
              <button
                onClick={() => setShowNewMinuteModal(false)}
                className="p-1 rounded-lg hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMinute} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Tipo de Acta
                  </label>
                  <select
                    value={minuteForm.type}
                    onChange={(e: any) => setMinuteForm({ ...minuteForm, type: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 cursor-pointer"
                  >
                    <option value="assembly">Asamblea General de Propietarios</option>
                    <option value="violation">Incumplimiento de Normas</option>
                    <option value="sanction">Sanción Pecuniaria / Multa</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Unidad Residencial (Opcional)
                  </label>
                  <select
                    value={minuteForm.unitId}
                    onChange={(e) => setMinuteForm({ ...minuteForm, unitId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 cursor-pointer"
                  >
                    <option value="">Aplica al condominio en general</option>
                    {unitsList.map((u) => (
                      <option key={u.id} value={u.id}>
                        Apto / Local {u.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Título del Documento
                </label>
                <input
                  type="text"
                  required
                  value={minuteForm.title}
                  onChange={(e) => setMinuteForm({ ...minuteForm, title: e.target.value })}
                  placeholder="Ej: Acta de Asamblea Ordinaria de Propietarios"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Cuerpo del Acta y Acuerdos
                </label>
                <textarea
                  required
                  rows={5}
                  value={minuteForm.body}
                  onChange={(e) => setMinuteForm({ ...minuteForm, body: e.target.value })}
                  placeholder="Redacte las cláusulas, deliberaciones y acuerdos suscritos..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-neutral-100 border border-neutral-200 text-neutral-950 text-xs">
                ℹ️ El acta se creará con consecutivo automático en estado <strong>Borrador</strong>. Al pulsar &quot;Emitir&quot;, se sellará criptográficamente con hash SHA-256 inmutable (BR-035).
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewMinuteModal(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold shadow-md transition cursor-pointer"
                >
                  Crear Acta Borrador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. MODAL: VER / IMPRIMIR CERTIFICADO DE ACTA */}
      {showMinutePdfModal && selectedMinute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-6 shadow-2xl text-neutral-900">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-neutral-950" />
                <h3 className="text-lg font-bold text-neutral-900">Certificado Formal de Acta</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Imprimir
                </button>
                <button
                  onClick={() => {
                    setShowMinutePdfModal(false);
                    setSelectedMinute(null);
                  }}
                  className="p-1 rounded-lg hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Printable Sheet */}
            <div className="p-6 rounded-2xl bg-white border border-neutral-200 text-neutral-900 shadow-sm space-y-6 font-serif">
              <div className="border-b-2 border-neutral-900 pb-4 text-center space-y-1">
                <p className="text-[11px] uppercase tracking-widest font-sans font-bold text-neutral-600">
                  República Bolivariana de Venezuela — Régimen de Propiedad Horizontal
                </p>
                <h2 className="text-xl font-bold uppercase tracking-tight text-neutral-900">
                  {condoDetails?.name || "Condominio Residencial"}
                </h2>
                <p className="text-xs text-neutral-600 font-sans">
                  Código: {condoDetails?.code || "RES-DEMO"} • Fecha Emisión:{" "}
                  {selectedMinute.issuedAt ? new Date(selectedMinute.issuedAt).toLocaleDateString() : "En Borrador"}
                </p>
                <div className="inline-block px-3 py-0.5 mt-2 bg-neutral-900 text-white font-mono text-xs font-bold rounded">
                  ACTA N° ACT-{String(selectedMinute.sequentialNumber).padStart(4, "0")}
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-neutral-900 mb-2">
                  {selectedMinute.title}
                </h3>
                <p className="text-xs leading-relaxed text-neutral-800 text-justify whitespace-pre-wrap">
                  {selectedMinute.body}
                </p>
              </div>

              {selectedMinute.resolutionNotes && (
                <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800">
                  <strong>Resolución / Cierre:</strong> {selectedMinute.resolutionNotes}
                </div>
              )}

              {/* Cryptographic Seal Box */}
              <div className="p-4 rounded-xl bg-neutral-50 border-2 border-dashed border-neutral-300 text-[11px] font-sans space-y-1 text-neutral-700">
                <div className="flex items-center gap-1.5 font-bold text-neutral-900">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Sello Criptográfico de Integridad SHA-256 (Inmutable)
                </div>
                <div className="font-mono break-all text-[10px] text-neutral-800 bg-white p-2.5 rounded-lg border border-neutral-200">
                  {selectedMinute.integrityHash || "PENDIENTE DE EMISIÓN FORMAL (BORRADOR NO SELLADO)"}
                </div>
                <p className="text-[10px] text-neutral-500">
                  Certificado digitalmente generado por ResidManager. El hash SHA-256 garantiza la validez probatoria de su contenido inalterable.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs font-sans">
                <div className="border-t border-neutral-400 pt-2">
                  <p className="font-semibold text-neutral-900">Junta de Condominio</p>
                  <p className="text-[10px] text-neutral-500">Firma Autorizada</p>
                </div>
                <div className="border-t border-neutral-400 pt-2">
                  <p className="font-semibold text-neutral-900">Administrador / Secretario</p>
                  <p className="text-[10px] text-neutral-500">Certificación Legal</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. MODAL: CERRAR ACTA */}
      {showCloseMinuteModal && selectedMinute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-5 shadow-2xl text-neutral-900">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <h3 className="text-lg font-bold text-neutral-900">
                Cerrar Acta #{selectedMinute.sequentialNumber}
              </h3>
              <button
                onClick={() => setShowCloseMinuteModal(false)}
                className="p-1 rounded-lg hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCloseMinute} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Notas de Resolución o Acuerdo Final
                </label>
                <textarea
                  required
                  rows={4}
                  value={closeMinuteForm.resolutionNotes}
                  onChange={(e) => setCloseMinuteForm({ resolutionNotes: e.target.value })}
                  placeholder="Detalle los acuerdos cumplidos, subsanación o archivo del caso..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCloseMinuteModal(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md transition cursor-pointer"
                >
                  Confirmar Cierre
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. MODAL: REPORTAR INCIDENCIA */}
      {showNewIncidentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-6 shadow-2xl text-neutral-900">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2.5">
                <Wrench className="w-5 h-5 text-neutral-950" />
                <h3 className="text-lg font-bold text-neutral-900">Reportar Falla en Instalaciones</h3>
              </div>
              <button
                onClick={() => setShowNewIncidentModal(false)}
                className="p-1 rounded-lg hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateIncident} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Área o Instalación Afectada
                  </label>
                  <input
                    type="text"
                    required
                    value={incidentForm.area}
                    onChange={(e) => setIncidentForm({ ...incidentForm, area: e.target.value })}
                    placeholder="Ej: Ascensor Torre A, Bomba de Agua 2..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Prioridad de Atención
                  </label>
                  <select
                    value={incidentForm.priority}
                    onChange={(e: any) => setIncidentForm({ ...incidentForm, priority: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 cursor-pointer"
                  >
                    <option value="high">Alta / Urgencia Inmediata 🔴</option>
                    <option value="medium">Media (Atención estándar) 🟡</option>
                    <option value="low">Baja (Mantenimiento menor) 🔵</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Título de la Falla
                </label>
                <input
                  type="text"
                  required
                  value={incidentForm.title}
                  onChange={(e) => setIncidentForm({ ...incidentForm, title: e.target.value })}
                  placeholder="Ej: Fuga de agua en tubería matriz piso 3"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Descripción Detallada
                </label>
                <textarea
                  required
                  rows={4}
                  value={incidentForm.description}
                  onChange={(e) => setIncidentForm({ ...incidentForm, description: e.target.value })}
                  placeholder="Explique el comportamiento de la avería, síntomas y riesgos..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Asignar Personal (Opcional)
                  </label>
                  <select
                    value={incidentForm.assignedStaffId}
                    onChange={(e) => setIncidentForm({ ...incidentForm, assignedStaffId: e.target.value, supplierId: "" })}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="">Ninguno</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({s.position})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Asignar Proveedor (Opcional)
                  </label>
                  <select
                    value={incidentForm.supplierId}
                    onChange={(e) => setIncidentForm({ ...incidentForm, supplierId: e.target.value, assignedStaffId: "" })}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="">Ninguno</option>
                    {suppliersList.map((sup) => (
                      <option key={sup.id} value={sup.id}>
                        {sup.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewIncidentModal(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold shadow-md transition cursor-pointer"
                >
                  Registrar Falla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MODAL: ASIGNAR INCIDENCIA */}
      {showAssignIncidentModal && selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-5 shadow-2xl text-neutral-900">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <h3 className="text-lg font-bold text-neutral-900">Asignar Responsable</h3>
              <button
                onClick={() => setShowAssignIncidentModal(false)}
                className="p-1 rounded-lg hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAssignIncident} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Personal Interno del Condominio
                </label>
                <select
                  value={assignIncidentForm.assignedStaffId}
                  onChange={(e) => setAssignIncidentForm({ assignedStaffId: e.target.value, supplierId: "" })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none cursor-pointer"
                >
                  <option value="">Seleccionar personal de mantenimiento...</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.position})
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-center text-xs text-neutral-400 font-semibold">— o bien —</div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Empresa Proveedora de Servicios
                </label>
                <select
                  value={assignIncidentForm.supplierId}
                  onChange={(e) => setAssignIncidentForm({ supplierId: e.target.value, assignedStaffId: "" })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none cursor-pointer"
                >
                  <option value="">Seleccionar empresa proveedora...</option>
                  {suppliersList.map((sup) => (
                    <option key={sup.id} value={sup.id}>
                      {sup.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAssignIncidentModal(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold shadow-md transition cursor-pointer"
                >
                  Guardar Asignación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. MODAL: RESOLVER INCIDENCIA */}
      {showResolveIncidentModal && selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-5 shadow-2xl text-neutral-900">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <h3 className="text-lg font-bold text-neutral-900">Marcar Incidencia Resuelta</h3>
              <button
                onClick={() => setShowResolveIncidentModal(false)}
                className="p-1 rounded-lg hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleResolveIncident} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Informe de Reparación / Acciones Realizadas
                </label>
                <textarea
                  required
                  rows={4}
                  value={resolveIncidentForm.resolutionNotes}
                  onChange={(e) => setResolveIncidentForm({ resolutionNotes: e.target.value })}
                  placeholder="Detalle la reparación efectuada, repuestos instalados o pruebas..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResolveIncidentModal(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md transition cursor-pointer"
                >
                  Confirmar Resolución
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. MODAL: NUEVA QUEJA / SUGERENCIA */}
      {showNewComplaintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-6 shadow-2xl text-neutral-900">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2.5">
                <MessageSquareWarning className="w-5 h-5 text-neutral-950" />
                <h3 className="text-lg font-bold text-neutral-900">Buzón de Quejas y Sugerencias</h3>
              </div>
              <button
                onClick={() => setShowNewComplaintModal(false)}
                className="p-1 rounded-lg hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateComplaint} className="space-y-4">
              {/* Anonymous Toggle Pill */}
              <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-4">
                <div>
                  <span className="block text-xs font-bold text-neutral-900">Modo Anónimo (BR-037)</span>
                  <span className="block text-[11px] text-neutral-500">
                    Tu nombre y apartamento quedarán 100% protegidos y ocultos.
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={complaintForm.isAnonymous}
                    onChange={(e) => setComplaintForm({ ...complaintForm, isAnonymous: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Destinatario
                  </label>
                  <select
                    value={complaintForm.targetType}
                    onChange={(e: any) => setComplaintForm({ ...complaintForm, targetType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 cursor-pointer"
                  >
                    <option value="condominium">Administración / Áreas Comunes</option>
                    <option value="resident">Contra un Residente / Unidad</option>
                  </select>
                </div>

                {complaintForm.targetType === "resident" && (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Unidad / Apartamento Involucrado
                    </label>
                    <select
                      value={complaintForm.targetUnitId}
                      onChange={(e) => setComplaintForm({ ...complaintForm, targetUnitId: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 cursor-pointer"
                    >
                      <option value="">Seleccionar unidad...</option>
                      {unitsList.map((u) => (
                        <option key={u.id} value={u.id}>
                          Apto / Local {u.code}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Asunto
                </label>
                <input
                  type="text"
                  required
                  value={complaintForm.subject}
                  onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })}
                  placeholder="Ej: Ruidos molestos en horario nocturno"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Detalle de la Queja o Sugerencia
                </label>
                <textarea
                  required
                  rows={4}
                  value={complaintForm.description}
                  onChange={(e) => setComplaintForm({ ...complaintForm, description: e.target.value })}
                  placeholder="Describa la situación ocurrida con la mayor precisión posible..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewComplaintModal(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold shadow-md transition cursor-pointer"
                >
                  Enviar al Buzón
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. MODAL: HILO DE CONVERSACIÓN DE QUEJA */}
      {showComplaintThreadModal && selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-4 shadow-2xl text-neutral-900">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <MessageSquareWarning className="w-5 h-5 text-neutral-950" />
                  <h3 className="text-lg font-bold text-neutral-900">Hilo de Comunicación</h3>
                </div>
                <p className="text-xs text-neutral-500">
                  {selectedComplaint.subject}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowComplaintThreadModal(false);
                  setSelectedComplaint(null);
                }}
                className="p-1 rounded-lg hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Original Complaint Header */}
            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-2">
              <div className="flex items-center justify-between text-xs text-neutral-500">
                <span className="font-semibold text-neutral-950">
                  {selectedComplaint.isAnonymous ? "🔒 Residente Anónimo (Identidad Protegida)" : selectedComplaint.reporterName}
                </span>
                <span>{new Date(selectedComplaint.createdAt).toLocaleString()}</span>
              </div>
              <p className="text-xs text-neutral-800 leading-relaxed">
                {selectedComplaint.description}
              </p>
            </div>

            {/* Responses Messages Thread */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-64">
              {(!selectedComplaint.responses || selectedComplaint.responses.length === 0) ? (
                <div className="text-center py-6 text-neutral-400 text-xs">
                  Aún no hay respuestas en este caso. Escriba un mensaje para dar respuesta al residente.
                </div>
              ) : (
                selectedComplaint.responses.map((resp: any) => {
                  const isAdmin = resp.authorRole === "admin" || resp.authorRole === "board";
                  return (
                    <div
                      key={resp.id}
                      className={`p-3.5 rounded-2xl text-xs space-y-1 ${
                        isAdmin
                          ? "bg-neutral-100 border border-neutral-300 ml-6 text-indigo-950"
                          : "bg-neutral-100 border border-neutral-200 mr-6 text-neutral-800"
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span className={isAdmin ? "text-neutral-950 flex items-center gap-1 font-bold" : "text-neutral-700 font-semibold"}>
                          {isAdmin && <ShieldCheck className="w-3.5 h-3.5 text-neutral-950" />}
                          {resp.authorName} ({resp.authorRole})
                        </span>
                        <span className="text-[10px] text-neutral-400 font-normal">
                          {new Date(resp.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <p className="leading-relaxed whitespace-pre-wrap">{resp.message}</p>
                    </div>
                  );
                })
              )}
            </div>

            {/* Reply Input Box */}
            {selectedComplaint.status !== "resolved" && selectedComplaint.status !== "dismissed" ? (
              <form onSubmit={handleSendReply} className="pt-2 border-t border-neutral-100 flex gap-2">
                <input
                  type="text"
                  required
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Escriba una respuesta oficial..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-xs focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                >
                  Responder
                </button>
              </form>
            ) : (
              <div className="p-2.5 rounded-xl bg-neutral-100 text-center text-xs text-neutral-600 font-medium">
                Este caso ya ha sido concluido ({selectedComplaint.status === "resolved" ? "Resuelta" : "Desestimada"}).
              </div>
            )}
          </div>
        </div>
      )}

      {/* 9. MODAL: CERRAR QUEJA / DECISIÓN */}
      {showCloseComplaintModal && selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-5 shadow-2xl text-neutral-900">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <h3 className="text-lg font-bold text-neutral-900">Resolución del Caso</h3>
              <button
                onClick={() => setShowCloseComplaintModal(false)}
                className="p-1 rounded-lg hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCloseComplaint} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Dictamen Final
                </label>
                <select
                  value={closeComplaintForm.status}
                  onChange={(e: any) => setCloseComplaintForm({ ...closeComplaintForm, status: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 cursor-pointer"
                >
                  <option value="resolved">Resuelta (Acuerdo / Solución alcanzada) ✅</option>
                  <option value="dismissed">Desestimada (No procede / Improcedente) ❌</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Notas de Conclusión o Causa de Desestimación
                </label>
                <textarea
                  required
                  rows={4}
                  value={closeComplaintForm.resolutionNotes}
                  onChange={(e) => setCloseComplaintForm({ ...closeComplaintForm, resolutionNotes: e.target.value })}
                  placeholder="Indique los motivos de la resolución acordada por la administración..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCloseComplaintModal(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold shadow-md transition cursor-pointer"
                >
                  Guardar Decisión
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
