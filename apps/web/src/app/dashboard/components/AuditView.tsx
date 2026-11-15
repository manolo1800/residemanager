"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Shield,
  Search,
  Filter,
  RefreshCw,
  Clock,
  Eye,
  Key,
  AlertOctagon,
  CheckCircle,
  FileText,
  User,
  Globe,
  Database,
  ArrowRight,
  X,
} from "lucide-react";
import { fetchApi } from "../../../lib/api";

interface AuditViewProps {
  condoDetails: any;
  currentUser: any;
  notify: (msg: string) => void;
}

export function AuditView({ condoDetails, currentUser, notify }: AuditViewProps) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filters
  const [entityFilter, setEntityFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  const loadAuditLogs = async (currentPage = 1) => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: currentPage.toString(),
        limit: "20",
      });

      if (entityFilter) {
        queryParams.append("entity", entityFilter);
      }
      if (actionFilter !== "all") {
        queryParams.append("action", actionFilter);
      }

      const res: any = await fetchApi(`/api/v1/audit-logs?${queryParams.toString()}`);
      if (res && res.data) {
        setLogs(res.data);
        if (res.meta) {
          setPage(res.meta.page);
          setTotalPages(res.meta.totalPages);
          setTotal(res.meta.total);
        }
      }
    } catch (err: any) {
      notify(`Error al cargar logs de auditoría: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuditLogs(1);
  }, [actionFilter, entityFilter]);

  const filteredLogs = useMemo(() => {
    if (!searchQuery.trim()) return logs;
    const query = searchQuery.toLowerCase();
    return logs.filter(
      (l) =>
        l.entity?.toLowerCase().includes(query) ||
        l.entityId?.toLowerCase().includes(query) ||
        l.action?.toLowerCase().includes(query) ||
        l.ipAddress?.toLowerCase().includes(query)
    );
  }, [logs, searchQuery]);

  const getActionBadge = (action: string) => {
    if (action.includes("login")) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
          <Key className="w-3 h-3" /> Login
        </span>
      );
    }
    if (action.includes("logout")) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-neutral-500/20 text-neutral-300 border border-neutral-500/30">
          <Clock className="w-3 h-3" /> Logout
        </span>
      );
    }
    if (action.includes("forbidden") || action.includes("403")) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-500/20 text-rose-400 border border-rose-500/30">
          <AlertOctagon className="w-3 h-3" /> 403 Bloqueado
        </span>
      );
    }
    if (action.includes("delete")) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-400 border border-amber-500/30">
          <Database className="w-3 h-3" /> Soft Delete
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/20 text-blue-400 border border-blue-500/30">
        <CheckCircle className="w-3 h-3" /> {action}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Stats Banner */}
      <div className="bg-[#0A0A0A] border border-neutral-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-neutral-800 rounded-xl border border-neutral-800 text-indigo-400">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white tracking-tight">
                  Trazabilidad y Auditoría (Fase 11)
                </h2>
                <p className="text-sm text-neutral-400">
                  Bitácora inmutable de mutaciones, eventos de autenticación y seguridad con protección de PII.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => loadAuditLogs(page)}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 rounded-xl text-white text-sm font-semibold transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Actualizar
            </button>
          </div>
        </div>

        {/* Counter cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="bg-neutral-800/60 border border-neutral-700/50 rounded-xl p-3.5">
            <p className="text-xs text-neutral-400 uppercase tracking-wider font-semibold">Total Eventos</p>
            <p className="text-2xl font-extrabold text-white mt-1">{total}</p>
          </div>
          <div className="bg-neutral-800/60 border border-neutral-700/50 rounded-xl p-3.5">
            <p className="text-xs text-emerald-400 uppercase tracking-wider font-semibold">Inmutabilidad</p>
            <p className="text-sm font-bold text-neutral-200 mt-2">Append-Only RLS</p>
          </div>
          <div className="bg-neutral-800/60 border border-neutral-700/50 rounded-xl p-3.5">
            <p className="text-xs text-indigo-400 uppercase tracking-wider font-semibold">Protección PII</p>
            <p className="text-sm font-bold text-neutral-200 mt-2">Activa (Auto-Mask)</p>
          </div>
          <div className="bg-neutral-800/60 border border-neutral-700/50 rounded-xl p-3.5">
            <p className="text-xs text-amber-400 uppercase tracking-wider font-semibold">Retención</p>
            <p className="text-sm font-bold text-neutral-200 mt-2">5 Años Mínimo</p>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por entidad o IP..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl pl-9 pr-4 py-2 text-sm text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-neutral-950"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-sm text-neutral-300 focus:outline-none focus:border-neutral-950"
          >
            <option value="all">Todas las Acciones</option>
            <option value="auth_login">Login de Usuario</option>
            <option value="auth_logout">Logout de Usuario</option>
            <option value="forbidden_attempt_403">Intentos 403 Bloqueados</option>
            <option value="auth_switch_condominium">Cambio de Condominio</option>
          </select>

          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-sm text-neutral-300 focus:outline-none focus:border-neutral-950"
          >
            <option value="">Todas las Entidades</option>
            <option value="User">User</option>
            <option value="Payment">Payment</option>
            <option value="Billing">Billing</option>
            <option value="Expense">Expense</option>
            <option value="Condominium">Condominium</option>
            <option value="Security">Security</option>
          </select>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-neutral-300">
            <thead className="bg-black/60 text-xs uppercase tracking-wider text-neutral-400 border-b border-neutral-800">
              <tr>
                <th className="px-6 py-4">Fecha y Hora</th>
                <th className="px-6 py-4">Acción</th>
                <th className="px-6 py-4">Entidad</th>
                <th className="px-6 py-4">ID Entidad</th>
                <th className="px-6 py-4">Dirección IP</th>
                <th className="px-6 py-4 text-right">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60 font-mono text-xs">
              {loading && logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-neutral-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-400" />
                    Cargando bitácora de auditoría...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-neutral-500">
                    No se encontraron registros de auditoría con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-neutral-800/40 transition group cursor-pointer"
                    onClick={() => setSelectedLog(log)}
                  >
                    <td className="px-6 py-3.5 whitespace-nowrap text-neutral-300">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap font-sans">
                      {getActionBadge(log.action)}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap text-indigo-300 font-semibold font-sans">
                      {log.entity}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap text-neutral-400 max-w-xs truncate">
                      {log.entityId}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap text-neutral-400">
                      {log.ipAddress || "—"}
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLog(log);
                        }}
                        className="p-1.5 bg-neutral-800 hover:bg-indigo-600 rounded-lg text-neutral-300 hover:text-white transition"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="bg-black/60 px-6 py-3 border-t border-neutral-800 flex items-center justify-between text-xs text-neutral-400">
          <span>
            Mostrando página {page} de {totalPages || 1} ({total} registros)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => loadAuditLogs(page - 1)}
              disabled={page <= 1 || loading}
              className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 rounded-lg text-neutral-300 transition"
            >
              Anterior
            </button>
            <button
              onClick={() => loadAuditLogs(page + 1)}
              disabled={page >= totalPages || loading}
              className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 rounded-lg text-neutral-300 transition"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-neutral-900 border border-neutral-700 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="bg-neutral-950 px-6 py-4 border-b border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-white text-base">Detalle de Registro de Auditoría</h3>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-neutral-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-sm">
              <div className="grid grid-cols-2 gap-4 bg-neutral-950/60 p-4 rounded-xl border border-neutral-800/80">
                <div>
                  <span className="text-xs text-neutral-500 uppercase font-semibold">ID Registro</span>
                  <p className="font-mono text-xs text-neutral-300 truncate">{selectedLog.id}</p>
                </div>
                <div>
                  <span className="text-xs text-neutral-500 uppercase font-semibold">Acción</span>
                  <div className="mt-0.5">{getActionBadge(selectedLog.action)}</div>
                </div>
                <div>
                  <span className="text-xs text-neutral-500 uppercase font-semibold">Entidad / Recurso</span>
                  <p className="font-semibold text-indigo-300">{selectedLog.entity}</p>
                </div>
                <div>
                  <span className="text-xs text-neutral-500 uppercase font-semibold">ID Entidad</span>
                  <p className="font-mono text-xs text-neutral-300 truncate">{selectedLog.entityId}</p>
                </div>
                <div>
                  <span className="text-xs text-neutral-500 uppercase font-semibold">Fecha y Hora</span>
                  <p className="text-xs text-neutral-300">{new Date(selectedLog.createdAt).toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-xs text-neutral-500 uppercase font-semibold">IP Origen</span>
                  <p className="font-mono text-xs text-neutral-300">{selectedLog.ipAddress || "—"}</p>
                </div>
              </div>

              {/* Values before / after */}
              <div>
                <h4 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
                  Valores Previos (Old Values)
                </h4>
                <pre className="bg-neutral-950 border border-neutral-800/80 rounded-xl p-4 text-xs font-mono text-neutral-300 overflow-x-auto max-h-40">
                  {selectedLog.oldValues
                    ? JSON.stringify(selectedLog.oldValues, null, 2)
                    : "// Sin valores previos"}
                </pre>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
                  Nuevos Valores (New Values / Payload - PII Enmascarada)
                </h4>
                <pre className="bg-neutral-950 border border-neutral-800/80 rounded-xl p-4 text-xs font-mono text-emerald-400 overflow-x-auto max-h-48">
                  {selectedLog.newValues
                    ? JSON.stringify(selectedLog.newValues, null, 2)
                    : "// Sin valores nuevos"}
                </pre>
              </div>
            </div>

            <div className="bg-neutral-950 px-6 py-3 border-t border-neutral-800 text-right">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-sm font-semibold transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
