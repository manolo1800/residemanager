"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  FileSpreadsheet,
  Globe2,
  Layers,
  Lock,
  MessageSquare,
  PackageCheck,
  ScanFace,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  Vote,
  Wallet,
  Zap,
} from "lucide-react";

export interface LandingSectionsProps {
  onOpenLogin: () => void;
  onOpenCreateCondo: () => void;
  onOpenResidentRegister: () => void;
  onScrollToEncargo: () => void;
  darkMode: boolean;
}

/* ============================================================================
   1. ALCANCE REGIONAL, ESTADÍSTICAS Y MARQUEE (Inspirado en #clientes de Habitanto)
   ============================================================================ */
const COUNTRIES = [
  {
    code: "VE",
    name: "Venezuela",
    flag: "🇻🇪",
    hub: "Caracas · Valencia · Maracaibo · Lechería",
    stats: "+680 condominios · Motor Bimoneda USD/VES BCV",
    coords: { x: 48, y: 24 },
  },
  {
    code: "PA",
    name: "Panamá",
    hub: "Ciudad de Panamá · Costa del Este · Punta Pacífica",
    flag: "🇵🇦",
    stats: "+340 PHs activos · Conciliación ACH & Tarjetas",
    coords: { x: 34, y: 26 },
  },
  {
    code: "CO",
    name: "Colombia",
    hub: "Bogotá · Medellín · Barranquilla · Cali",
    flag: "🇨🇴",
    stats: "+420 conjuntos residenciales · Propiedad Horizontal",
    coords: { x: 40, y: 34 },
  },
  {
    code: "EC",
    name: "Ecuador",
    hub: "Quito · Guayaquil · Samborondón · Cuenca",
    flag: "🇪🇨",
    stats: "+390 urbanizaciones y edificios · Cobranza en USD",
    coords: { x: 35, y: 46 },
  },
  {
    code: "MX",
    name: "México",
    hub: "CDMX · Monterrey · Guadalajara · Querétaro",
    flag: "🇲🇽",
    stats: "+510 privadas y torres · SPEI & Lector Facial",
    coords: { x: 18, y: 12 },
  },
  {
    code: "PE",
    name: "Perú",
    hub: "Lima (Miraflores · San Isidro · Surco)",
    flag: "🇵🇪",
    stats: "+280 edificios multifamiliares · Junta de Propietarios",
    coords: { x: 39, y: 58 },
  },
  {
    code: "CR",
    name: "Costa Rica",
    hub: "San José · Escazú · Santa Ana",
    flag: "🇨🇷",
    stats: "+190 condominios horizontales y verticales",
    coords: { x: 28, y: 23 },
  },
  {
    code: "DO",
    name: "Rep. Dominicana",
    hub: "Santo Domingo · Punta Cana · Santiago",
    flag: "🇩🇴",
    stats: "+210 torres turísticas y residenciales",
    coords: { x: 47, y: 14 },
  },
  {
    code: "CL",
    name: "Chile",
    hub: "Santiago · Las Condes · Vitacura · Viña del Mar",
    flag: "🇨🇱",
    stats: "+260 comunidades · Ley de Copropiedad Inmobiliaria",
    coords: { x: 44, y: 82 },
  },
  {
    code: "UY",
    name: "Uruguay",
    hub: "Montevideo · Punta del Este",
    flag: "🇺🇾",
    stats: "+140 edificios premium y gastos comunes",
    coords: { x: 58, y: 84 },
  },
];

const TRUST_PARTNERS = [
  { name: "GRUPO VÉRTICE INMOBILIARIO", tag: "Administración Integral" },
  { name: "TORRES DEL PARQUE PH", tag: "Complejo Vertical" },
  { name: "CONDOMINIOS GIA LATAM", tag: "Operador Regional" },
  { name: "URBANISMO LOS SAMANES", tag: "Conjunto Residencial" },
  { name: "ALTAIR ASSET MANAGEMENT", tag: "Bienes Raíces" },
  { name: "RESIDENCIAS COSTA AZUL", tag: "Propiedad Horizontal" },
  { name: "CONSORCIO EDILICIO METRÓPOLIS", tag: "Torres Corporativas" },
  { name: "ADMINISTRADORA SOLVENCIA 360", tag: "Gestión Patrimonial" },
];

export function AlcanceSection({ darkMode }: { darkMode: boolean }) {
  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES[0]);

  return (
    <section
      id="alcance"
      aria-labelledby="alcance-title"
      className={`py-20 sm:py-28 transition-colors duration-300 ${
        darkMode ? "bg-[#121215] text-white" : "bg-white text-[#121215]"
      }`}
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 space-y-14">
        {/* Header & Lead */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-3xl space-y-3">
            <span className="font-heading text-xs sm:text-sm font-bold tracking-[0.12em] uppercase text-[#C9A227] block">
              IMPACTO Y ESCALA REGIONAL
            </span>
            <h2
              id="alcance-title"
              className="font-heading text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-[-0.04em] leading-[0.98]"
            >
              La plataforma de gestión residencial de{" "}
              <span className="hb-text-gradient-blue">
                mayor precisión en Latinoamérica.
              </span>
            </h2>
          </div>
          <p
            className={`text-base sm:text-lg max-w-md leading-relaxed ${
              darkMode ? "text-[#E4E4E7]" : "text-[#52525B]"
            }`}
          >
            Arquitectura multi-condominio con aislamiento de datos bancarios, soporte bimoneda
            y automatización con IA desde México hasta el Cono Sur.
          </p>
        </div>

        {/* 4 Monumental Stat Counters */}
        <dl
          className={`grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 p-6 sm:p-10 rounded-3xl border ${
            darkMode
              ? "bg-[#202026]/70 border-[#E5C158]/20"
              : "bg-[#FAF9F6] border-[#F3E7C3]"
          }`}
        >
          <div className="space-y-1.5">
            <dt
              className={`text-xs sm:text-sm font-semibold uppercase tracking-wider ${
                darkMode ? "text-[#F0D47A]" : "text-[#52525B]"
              }`}
            >
              residentes conectados
            </dt>
            <dd className="font-heading text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.04em] text-[#C9A227]">
              +480K
            </dd>
          </div>
          <div className="space-y-1.5">
            <dt
              className={`text-xs sm:text-sm font-semibold uppercase tracking-wider ${
                darkMode ? "text-[#F0D47A]" : "text-[#52525B]"
              }`}
            >
              unidades habitacionales
            </dt>
            <dd className="font-heading text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.04em] text-[#C9A227]">
              +195K
            </dd>
          </div>
          <div className="space-y-1.5">
            <dt
              className={`text-xs sm:text-sm font-semibold uppercase tracking-wider ${
                darkMode ? "text-[#F0D47A]" : "text-[#52525B]"
              }`}
            >
              edificios y condominios
            </dt>
            <dd className="font-heading text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.04em] text-[#C9A227]">
              +2,150
            </dd>
          </div>
          <div className="space-y-1.5">
            <dt
              className={`text-xs sm:text-sm font-semibold uppercase tracking-wider ${
                darkMode ? "text-[#F0D47A]" : "text-[#52525B]"
              }`}
            >
              países con operación activa
            </dt>
            <dd className="font-heading text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.04em] text-[#C9A227]">
              10
            </dd>
          </div>
        </dl>

        {/* Interactive Regional Card (Habitanto .cl-card style) */}
        <div
          className="relative rounded-[36px] overflow-hidden p-7 sm:p-12 lg:p-14 text-white grid grid-cols-1 lg:grid-cols-12 gap-10 items-center shadow-beautiful-lg"
          style={{
            background: "radial-gradient(80% 90% at 70% 20%, #202026 0%, #121215 72%)",
          }}
        >
          {/* Radial Dot Pattern Overlay */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: "radial-gradient(rgba(229, 193, 88, 0.22) 1px, transparent 1px)",
              backgroundSize: "22px 22px",
              maskImage: "radial-gradient(at 70% 40%, #000 20%, transparent 75%)",
              WebkitMaskImage: "radial-gradient(at 70% 40%, #000 20%, transparent 75%)",
            }}
            aria-hidden="true"
          />

          {/* Left Column: Country Selector & Live Display */}
          <div className="relative z-10 lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2.5 font-heading text-xs font-bold tracking-[0.12em] uppercase text-[#F0D47A]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3FC07A] animate-pulse" />
              <span>OPERANDO HOY EN TODA LA REGIÓN</span>
            </div>

            <h3 className="font-heading text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.035em] leading-none">
              Adaptado a la normativa y moneda de tu país.
            </h3>

            <p className="text-sm sm:text-base text-[#D4D4D8] max-w-xl leading-relaxed">
              Selecciona un país para explorar cómo ResidManager adapta el cálculo de alícuotas,
              impuestos, pasarelas bancarias y control de accesos:
            </p>

            {/* Flag / Country Selector Grid */}
            <div
              className="grid grid-cols-5 sm:grid-cols-10 gap-2.5 pt-1"
              role="group"
              aria-label="Países donde opera ResidManager"
            >
              {COUNTRIES.map((country) => {
                const active = selectedCountry.code === country.code;
                return (
                  <button
                    key={country.code}
                    type="button"
                    onClick={() => setSelectedCountry(country)}
                    aria-pressed={active}
                    title={country.name}
                    className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border transition-all duration-300 cursor-pointer ${
                      active
                        ? "border-white bg-[#C9A227]/35 scale-110 shadow-[0_0_0_4px_rgba(229, 193, 88,0.35),0_12px_30px_-8px_rgba(201, 162, 39,0.9)]"
                        : "border-white/20 bg-white/5 hover:bg-white/10 hover:border-white/40"
                    }`}
                  >
                    <span className="text-xl sm:text-2xl leading-none">{country.flag}</span>
                    <span className="text-[10px] font-heading font-bold tracking-wider mt-1.5 text-white/90">
                      {country.code}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Country Readout */}
            <div
              className="pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
              aria-live="polite"
            >
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-heading text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.045em] leading-none text-white">
                    {selectedCountry.name}
                  </span>
                  <span className="text-3xl">{selectedCountry.flag}</span>
                </div>
                <p className="text-[#F0D47A] text-sm sm:text-base font-medium mt-2">
                  {selectedCountry.hub}
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm font-semibold text-white">
                <CheckCircle2 className="w-4 h-4 text-[#3FC07A] shrink-0" />
                <span>{selectedCountry.stats}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive SVG Regional Network Map */}
          <div className="relative z-10 lg:col-span-5">
            <div className="relative aspect-[4/3] sm:aspect-[5/4] rounded-3xl bg-[#0D0D10]/90 border border-[#E5C158]/25 p-6 flex flex-col justify-between overflow-hidden">
              <div className="flex items-center justify-between text-xs font-mono text-[#F0D47A]">
                <span className="flex items-center gap-2">
                  <Globe2 className="w-4 h-4 text-[#C9A227]" />
                  RED LATAM · MULTI-TENANT RLS
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#3FC07A]/20 text-[#3FC07A] font-semibold">
                  99.98% SLA
                </span>
              </div>

              {/* Stylized Network Map SVG */}
              <svg
                viewBox="0 0 100 100"
                className="w-full h-56 sm:h-64 my-auto overflow-visible"
                aria-label="Mapa de conectividad regional"
              >
                {/* Subtle Grid Lines */}
                <line x1="0" y1="25" x2="100" y2="25" stroke="rgba(229, 193, 88,0.1)" strokeDasharray="2 2" />
                <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(229, 193, 88,0.1)" strokeDasharray="2 2" />
                <line x1="0" y1="75" x2="100" y2="75" stroke="rgba(229, 193, 88,0.1)" strokeDasharray="2 2" />
                <line x1="25" y1="0" x2="25" y2="100" stroke="rgba(229, 193, 88,0.1)" strokeDasharray="2 2" />
                <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(229, 193, 88,0.1)" strokeDasharray="2 2" />
                <line x1="75" y1="0" x2="75" y2="100" stroke="rgba(229, 193, 88,0.1)" strokeDasharray="2 2" />

                {/* Connection Arcs from selected country */}
                {COUNTRIES.map((c) => (
                  <line
                    key={`arc-${c.code}`}
                    x1={selectedCountry.coords.x}
                    y1={selectedCountry.coords.y}
                    x2={c.coords.x}
                    y2={c.coords.y}
                    stroke={
                      c.code === selectedCountry.code
                        ? "#3FC07A"
                        : "rgba(229, 193, 88, 0.28)"
                    }
                    strokeWidth={c.code === selectedCountry.code ? "0" : "0.6"}
                  />
                ))}

                {/* Country Nodes */}
                {COUNTRIES.map((c) => {
                  const isCurrent = c.code === selectedCountry.code;
                  return (
                    <g
                      key={`node-${c.code}`}
                      className="cursor-pointer"
                      onClick={() => setSelectedCountry(c)}
                    >
                      {isCurrent && (
                        <>
                          <circle
                            cx={c.coords.x}
                            cy={c.coords.y}
                            r="7"
                            fill="rgba(201, 162, 39, 0.3)"
                          />
                          <circle
                            cx={c.coords.x}
                            cy={c.coords.y}
                            r="4"
                            fill="none"
                            stroke="#3FC07A"
                            strokeWidth="0.8"
                          />
                        </>
                      )}
                      <circle
                        cx={c.coords.x}
                        cy={c.coords.y}
                        r={isCurrent ? "2.6" : "1.7"}
                        fill={isCurrent ? "#3FC07A" : "#E5C158"}
                      />
                      <text
                        x={c.coords.x + 3.5}
                        y={c.coords.y + 1}
                        fill={isCurrent ? "#FFFFFF" : "rgba(185, 198, 214, 0.75)"}
                        fontSize={isCurrent ? "4.2" : "3.1"}
                        fontWeight={isCurrent ? "700" : "500"}
                        fontFamily="sans-serif"
                      >
                        {c.code}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="flex items-center justify-between text-xs text-[#D4D4D8] border-t border-white/10 pt-3">
                <span>Nodo activo: {selectedCountry.name}</span>
                <span className="font-mono text-[#E5C158]">LATENCIA &lt; 18ms</span>
              </div>
            </div>
          </div>
        </div>

        {/* Seamless Infinite Marquee Loop (Skills: marquee-loop + css-alpha-masking) */}
        <div className="pt-4 space-y-5 text-center">
          <span
            className={`font-heading text-xs font-bold tracking-[0.2em] uppercase block ${
              darkMode ? "text-[#F0D47A]" : "text-[#71717A]"
            }`}
          >
            CONFÍAN EN RESIDMANAGER PARA ADMINISTRAR SUS COMUNIDADES
          </span>

          <div className="relative w-full overflow-hidden hb-alpha-mask-x py-3">
            <ul className="animate-hb-marquee flex items-center gap-6 sm:gap-10">
              {[...TRUST_PARTNERS, ...TRUST_PARTNERS].map((partner, idx) => (
                <li
                  key={`${partner.name}-${idx}`}
                  aria-hidden={idx >= TRUST_PARTNERS.length ? "true" : undefined}
                  className={`flex items-center gap-3.5 px-6 py-3.5 rounded-2xl border shrink-0 transition-colors ${
                    darkMode
                      ? "bg-[#202026]/80 border-white/10 text-white"
                      : "bg-[#FAF9F6] border-[#F3E7C3] text-[#121215]"
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#C9A227] to-[#E5C158] flex items-center justify-center text-white font-heading font-extrabold text-xs shadow-sm">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="font-heading text-xs sm:text-sm font-extrabold tracking-tight">
                      {partner.name}
                    </div>
                    <div
                      className={`text-[11px] ${
                        darkMode ? "text-[#F0D47A]" : "text-[#6B6B76]"
                      }`}
                    >
                      {partner.tag}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   2. UN SOLO ECOSISTEMA CONECTADO (Inspirado en #ecosistema de Habitanto)
   ============================================================================ */
const ECOSYSTEM_NODES = [
  {
    id: "admin",
    title: "Administración",
    subtitle: "Cobranza · Conciliación · Reportes",
    position: "top-left",
    icon: Wallet,
    features: [
      "Emisión masiva de recibos y alícuotas USD/VES",
      "Conciliación bancaria asistida por Copilot IA",
      "Control de pagos a proveedores y fondos de reserva",
      "Estados financieros auditables en tiempo real",
    ],
  },
  {
    id: "residentes",
    title: "Residentes",
    subtitle: "Pagos · Reservas · Avisos · Lector Facial",
    position: "top-right",
    icon: Users,
    features: [
      "Reporte de pagos en línea con recibo inmediato",
      "Reserva de salón de fiestas, BBQ y canchas",
      "Registro facial para visitantes y delivery",
      "Consulta histórica de solvencia y comunicados",
    ],
  },
  {
    id: "seguridad",
    title: "Seguridad y Garita",
    subtitle: "Lector Facial · Encomiendas · Bitácora",
    position: "bottom-left",
    icon: ScanFace,
    features: [
      "Validación de entradas con lector facial en 2 segundos",
      "Registro fotográfico de paquetes y encomiendas",
      "Control de rondas nocturnas y novedades de turno",
      "Notificación push instantánea al propietario",
    ],
  },
  {
    id: "junta",
    title: "Junta Directiva",
    subtitle: "Finanzas · Votaciones · Auditoría",
    position: "bottom-right",
    icon: ShieldCheck,
    features: [
      "Acceso 24/7 al balance bancario y morosidad",
      "Aprobación digital de presupuestos y órdenes",
      "Votaciones y consultas vinculantes en línea",
      "Trazabilidad total sin depender de hojas de Excel",
    ],
  },
];

export function EcosistemaSection() {
  const [expandedNode, setExpandedNode] = useState<string | null>("admin");

  return (
    <section
      id="ecosistema"
      aria-labelledby="eco-title"
      className="relative py-24 sm:py-32 bg-[#121215] text-white overflow-hidden"
    >
      {/* Background Dot Grid & Radial Cobalt Halo */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(rgba(229, 193, 88, 0.18) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[780px] rounded-full blur-3xl opacity-35"
        style={{
          background: "radial-gradient(circle, #C9A227 0%, rgba(26, 26, 31, 0) 70%)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1360px] mx-auto px-5 sm:px-8 space-y-16">
        {/* Heading */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 font-heading text-xs font-bold tracking-[0.14em] uppercase text-[#F0D47A]">
            <Sparkles className="w-3.5 h-3.5 text-[#E5C158]" />
            <span>ARQUITECTURA INTEGRAL</span>
          </span>
          <h2
            id="eco-title"
            className="font-heading text-4xl sm:text-6xl lg:text-[4.25rem] font-extrabold tracking-[-0.045em] leading-[0.95]"
          >
            Un solo <span className="hb-text-shine">ecosistema conectado.</span>
          </h2>
          <p className="text-base sm:text-lg text-[#D4D4D8] max-w-2xl mx-auto">
            Cada acción del residente actualiza la contabilidad del administrador, informa a la
            garita de seguridad y transparenta la gestión ante la junta directiva.
          </p>
        </div>

        {/* Interactive Hub + 4 Orbital Nodes */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Pair of Nodes */}
          <div className="lg:col-span-4 space-y-6">
            {ECOSYSTEM_NODES.slice(0, 2).map((node) => {
              const Icon = node.icon;
              const isOpen = expandedNode === node.id;
              return (
                <div
                  key={node.id}
                  className={`hb-border-gradient rounded-3xl p-6 sm:p-7 transition-all duration-300 ${
                    isOpen
                      ? "bg-[#202026]/95 shadow-[0_25px_60px_-15px_rgba(201, 162, 39,0.45)]"
                      : "bg-[#202026]/65 hover:bg-[#202026]/85"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedNode(isOpen ? null : node.id)}
                    aria-expanded={isOpen}
                    className="w-full text-left flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#C9A227] to-[#D4AF37] flex items-center justify-center text-white shrink-0 shadow-md">
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-heading text-xl font-extrabold tracking-tight text-white">
                          {node.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#F0D47A] mt-0.5">{node.subtitle}</p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white/10 text-[11px] font-heading font-bold tracking-wider uppercase text-[#E5C158] shrink-0">
                      {isOpen ? "CERRAR ✕" : "FUNCIONES +"}
                    </span>
                  </button>

                  {isOpen && (
                    <ul className="mt-5 pt-4 border-t border-white/10 space-y-2.5 text-sm text-[#E4E4E7]">
                      {node.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <span className="w-5 h-5 rounded-full bg-[#3FC07A]/20 text-[#3FC07A] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                            ✓
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          {/* Center Orbital Hub */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center py-8 lg:py-12 relative">
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
              {/* Outer Pulsing Rings */}
              <div className="absolute inset-0 rounded-full border border-[#E5C158]/25 animate-ping" style={{ animationDuration: "4.5s" }} />
              <div className="absolute inset-4 rounded-full border border-[#C9A227]/40" />
              <div className="absolute inset-10 rounded-full border border-dashed border-[#F0D47A]/35" />

              {/* Core Glowing Sphere */}
              <div
                className="relative z-10 w-40 h-40 sm:w-44 sm:h-44 rounded-full flex flex-col items-center justify-center text-center p-4 shadow-[0_0_80px_rgba(201, 162, 39,0.75)] border border-white/30"
                style={{
                  background: "radial-gradient(circle at 30% 30%, #C9A227 0%, #1A1A1F 65%, #121215 100%)",
                }}
              >
                <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center mb-2 border border-white/25">
                  <Building2 className="w-5 h-5 text-white" />
                </div>
                <span className="font-heading text-xs font-extrabold tracking-[0.18em] uppercase text-white">
                  RESIDMANAGER
                </span>
                <span className="text-[11px] text-[#F0D47A] font-medium mt-0.5">
                  Núcleo Cloud + IA
                </span>
                <span className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#3FC07A]/20 border border-[#3FC07A]/40 text-[10px] font-bold text-[#3FC07A]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3FC07A] animate-pulse" />
                  SINCRONIZADO
                </span>
              </div>
            </div>
          </div>

          {/* Right Pair of Nodes */}
          <div className="lg:col-span-4 space-y-6">
            {ECOSYSTEM_NODES.slice(2, 4).map((node) => {
              const Icon = node.icon;
              const isOpen = expandedNode === node.id;
              return (
                <div
                  key={node.id}
                  className={`hb-border-gradient rounded-3xl p-6 sm:p-7 transition-all duration-300 ${
                    isOpen
                      ? "bg-[#202026]/95 shadow-[0_25px_60px_-15px_rgba(201, 162, 39,0.45)]"
                      : "bg-[#202026]/65 hover:bg-[#202026]/85"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedNode(isOpen ? null : node.id)}
                    aria-expanded={isOpen}
                    className="w-full text-left flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#C9A227] to-[#D4AF37] flex items-center justify-center text-white shrink-0 shadow-md">
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-heading text-xl font-extrabold tracking-tight text-white">
                          {node.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#F0D47A] mt-0.5">{node.subtitle}</p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white/10 text-[11px] font-heading font-bold tracking-wider uppercase text-[#E5C158] shrink-0">
                      {isOpen ? "CERRAR ✕" : "FUNCIONES +"}
                    </span>
                  </button>

                  {isOpen && (
                    <ul className="mt-5 pt-4 border-t border-white/10 space-y-2.5 text-sm text-[#E4E4E7]">
                      {node.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <span className="w-5 h-5 rounded-full bg-[#3FC07A]/20 text-[#3FC07A] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                            ✓
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <a
            href="#perfiles"
            className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#C9A227] hover:bg-[#D4AF37] text-white font-heading font-bold text-sm sm:text-base transition-colors shadow-lg"
          >
            <span>Conoce las 4 experiencias por perfil</span>
            <ArrowRight className="w-4 h-4" />
          </a>
          <div className="inline-flex items-center gap-2.5 px-5 py-3.5 rounded-full bg-white/5 border border-white/15 text-xs sm:text-sm text-[#E4E4E7]">
            <span className="w-2 h-2 rounded-full bg-[#3FC07A] animate-pulse" />
            <span>Copilot IA y Seguridad Multi-Tenant en todos los módulos</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   3. 3D SCROLL-SCRUBBED PLATFORM SHOWCASE (Inspirado en .plat de Habitanto
      + product-proof-saas + scroll-scrubbed-visual-sequence)
   ============================================================================ */
export function Platform3DShowcase({ darkMode }: { darkMode: boolean }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(1);
  const [activeAppTab, setActiveAppTab] = useState<
    "inicio" | "finanzas" | "accesos" | "reservas" | "comunicados" | "copilot"
  >("inicio");

  useEffect(() => {
    const handleScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // Normalize progress as the section enters the viewport
      const raw = (vh - rect.top) / (vh * 0.85);
      const clamped = Math.min(1, Math.max(0.15, raw));
      setScrollProgress(clamped);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Smooth cubic ease out
  const eased = 1 - Math.pow(1 - scrollProgress, 3);
  const tiltDeg = Math.round((1 - eased) * 28);
  const scaleVal = (0.86 + 0.14 * eased).toFixed(3);

  return (
    <section
      id="plataforma"
      ref={sectionRef}
      aria-labelledby="plat-title"
      className={`relative py-24 sm:py-32 overflow-hidden transition-colors duration-300 ${
        darkMode ? "bg-[#0D0D10] text-white" : "bg-[#FAF9F6] text-[#121215]"
      }`}
    >
      {/* Ambient Radial Glow */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[520px] rounded-full blur-3xl opacity-25"
        style={{
          background: "radial-gradient(circle, #C9A227 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1360px] mx-auto px-5 sm:px-8 space-y-12">
        {/* Section Title */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="font-heading text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#C9A227] block">
            LA PLATAFORMA EN VIVO
          </span>
          <h2
            id="plat-title"
            className="font-heading text-4xl sm:text-6xl lg:text-[4.5rem] font-extrabold tracking-[-0.045em] leading-[0.95]"
          >
            Todo tu condominio.
            <br />
            <span className="hb-text-gradient-blue">Una sola pantalla.</span>
          </h2>
          <p
            className={`text-sm sm:text-base max-w-xl mx-auto ${
              darkMode ? "text-[#D4D4D8]" : "text-[#52525B]"
            }`}
          >
            Haz clic en cualquier módulo de la barra lateral para explorar la interfaz real de
            ResidManager en tiempo real.
          </p>
        </div>

        {/* 3D Interactive App Stage with Floating Chips */}
        <div
          className="relative max-w-[1160px] mx-auto"
          style={{ perspective: "1400px" }}
        >
          {/* Floating Chip 0: Top Left */}
          <div className="hidden xl:flex flex-col gap-1 absolute -top-7 left-8 z-30 bg-[#121215] text-white border border-[#F0D47A]/35 rounded-2xl px-5 py-3.5 shadow-beautiful-lg animate-hb-float">
            <span className="text-xs text-[#E4E4E7]">Recaudación · Mes en curso</span>
            <span className="font-heading text-2xl font-extrabold tracking-tight flex items-center gap-2">
              $48,230
              <span className="text-xs font-bold text-[#3FC07A] bg-[#3FC07A]/15 px-2 py-0.5 rounded-full">
                ↑ 14%
              </span>
            </span>
          </div>

          {/* Floating Chip 1: Top Right */}
          <div className="hidden xl:flex flex-col gap-1 absolute -top-6 -right-4 z-30 bg-[#121215] text-white border border-[#F0D47A]/35 rounded-2xl px-5 py-3.5 shadow-beautiful-lg animate-hb-float-delayed">
            <span className="text-xs text-[#F0D47A] font-semibold">Garita Principal · 18:42</span>
            <span className="text-sm font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#3FC07A]" />
              Ingreso facial autorizado ✓
            </span>
          </div>

          {/* Floating Chip 2: Bottom Left */}
          <div className="hidden xl:flex flex-col gap-1 absolute -bottom-6 -left-6 z-30 bg-[#121215] text-white border border-[#F0D47A]/35 rounded-2xl px-5 py-3.5 shadow-beautiful-lg animate-hb-float-delayed">
            <span className="text-xs text-[#E4E4E7]">Reservas de Áreas</span>
            <span className="text-sm font-bold text-white">
              Salón Comunal & BBQ · Confirmada
            </span>
          </div>

          {/* Floating Chip 3: Bottom Right */}
          <div className="hidden xl:flex flex-col gap-1 absolute -bottom-6 right-10 z-30 bg-[#121215] text-white border border-[#C9A227]/50 rounded-2xl px-5 py-3.5 shadow-beautiful-lg animate-hb-float">
            <span className="text-xs text-[#E5C158] font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Copilot IA Financiero
            </span>
            <span className="text-sm font-bold text-white">
              124 pagos conciliados hoy → Ver reporte
            </span>
          </div>

          {/* Main Application Window */}
          <div
            className="rounded-[28px] overflow-hidden border border-[#E5C158]/30 bg-white text-[#121215] shadow-beautiful-lg transition-transform duration-300 ease-out"
            style={{
              transform: `rotateX(${tiltDeg}deg) scale(${scaleVal})`,
              transformOrigin: "50% 100%",
            }}
          >
            {/* Browser / Window Top Chrome */}
            <div className="bg-[#121215] px-5 py-3.5 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#EF4444]/80" />
                <span className="w-3 h-3 rounded-full bg-[#F59E0B]/80" />
                <span className="w-3 h-3 rounded-full bg-[#22C55E]/80" />
                <span className="ml-3 text-xs font-mono text-[#F0D47A] hidden sm:inline">
                  app.residmanager.com/dashboard · Multi-Tenant RLS Activo
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#3FC07A]/20 text-[#3FC07A] text-[11px] font-bold">
                  Tasa BCV / USD Sincronizada
                </span>
              </div>
            </div>

            {/* App Body Grid: Sidebar + Main Panel */}
            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[480px]">
              {/* Sidebar */}
              <div className="md:col-span-3 bg-[#121215] text-white p-5 flex flex-col justify-between">
                <div className="space-y-6">
                  <div className="flex items-center gap-2.5 px-2">
                    <div className="w-8 h-8 rounded-lg bg-[#C9A227] flex items-center justify-center font-heading font-extrabold text-sm">
                      RM
                    </div>
                    <div>
                      <div className="font-heading text-sm font-extrabold tracking-tight">
                        RESIDMANAGER
                      </div>
                      <div className="text-[10px] text-[#F0D47A]">Torre Parque Central</div>
                    </div>
                  </div>

                  <nav className="flex flex-row md:flex-col gap-1.5 overflow-x-auto pb-2 md:pb-0">
                    {[
                      { id: "inicio", label: "Inicio", icon: Layers },
                      { id: "finanzas", label: "Finanzas & Alícuotas", icon: Wallet },
                      { id: "accesos", label: "Lector Facial", icon: ScanFace },
                      { id: "reservas", label: "Reservas", icon: Calendar },
                      { id: "comunicados", label: "Comunicados", icon: MessageSquare },
                      { id: "copilot", label: "Copilot IA", icon: Sparkles },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const active = activeAppTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveAppTab(tab.id as any)}
                          className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 text-left ${
                            active
                              ? "bg-[#C9A227] text-white shadow-md"
                              : "text-[#D4D4D8] hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </nav>
                </div>

                <div className="hidden md:block pt-4 border-t border-white/10 text-xs text-[#F0D47A] space-y-1">
                  <div className="font-semibold text-white">Condominio Los Álamos</div>
                  <div>Período Fiscal · Noviembre 2026</div>
                </div>
              </div>

              {/* Main Interactive Dashboard Area */}
              <div className="md:col-span-9 p-6 sm:p-8 bg-[#FCFBFA] flex flex-col justify-between space-y-6">
                {/* Top Greeting Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E8E4D9]">
                  <div>
                    <h3 className="font-heading text-xl sm:text-2xl font-extrabold text-[#121215]">
                      Buenos días, Andrea Méndez
                    </h3>
                    <p className="text-xs sm:text-sm text-[#6B6B76]">
                      Torre Residencial Los Álamos · 120 Unidades · Estado Financiero Auditado
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="px-3.5 py-2 rounded-xl bg-white border border-[#F3E7C3] text-xs font-bold text-[#121215] shadow-sm">
                      Moneda Base: USD ($)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveAppTab(activeAppTab === "copilot" ? "inicio" : "copilot")
                      }
                      className="px-4 py-2 rounded-xl bg-[#C9A227] hover:bg-[#1A1A1F] text-white text-xs font-heading font-bold transition-colors"
                    >
                      + Emitir Comunicado / Cobro
                    </button>
                  </div>
                </div>

                {/* KPI Row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-4 rounded-2xl border border-[#E8E4D9] shadow-beautiful-sm">
                    <span className="text-xs text-[#6B6B76] font-medium block">Recaudado Mes</span>
                    <span className="font-heading text-2xl font-extrabold text-[#121215] mt-1 block">
                      $48,230
                    </span>
                    <span className="text-[11px] font-bold text-[#138A5E] mt-1 inline-block">
                      ↑ 14.2% vs mes anterior
                    </span>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-[#E8E4D9] shadow-beautiful-sm">
                    <span className="text-xs text-[#6B6B76] font-medium block">Índice Morosidad</span>
                    <span className="font-heading text-2xl font-extrabold text-[#121215] mt-1 block">
                      6.8%
                    </span>
                    <span className="text-[11px] font-bold text-[#138A5E] mt-1 inline-block">
                      ↓ 34% este trimestre
                    </span>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-[#E8E4D9] shadow-beautiful-sm">
                    <span className="text-xs text-[#6B6B76] font-medium block">Reservas Hoy</span>
                    <span className="font-heading text-2xl font-extrabold text-[#121215] mt-1 block">
                      6
                    </span>
                    <span className="text-[11px] font-bold text-[#C9A227] mt-1 inline-block">
                      Salón & Parrillera al día
                    </span>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-[#E8E4D9] shadow-beautiful-sm">
                    <span className="text-xs text-[#6B6B76] font-medium block">Visitas & Lector Facial</span>
                    <span className="font-heading text-2xl font-extrabold text-[#121215] mt-1 block">
                      29
                    </span>
                    <span className="text-[11px] font-bold text-[#C9A227] mt-1 inline-block">
                      100% validadas en garita
                    </span>
                  </div>
                </div>

                {/* Dynamic Content Based on Selected Sidebar Tab */}
                {activeAppTab === "inicio" || activeAppTab === "finanzas" ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Left Chart Card */}
                    <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-[#E8E4D9] shadow-beautiful-sm flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <span className="font-heading text-sm font-extrabold text-[#121215] block">
                            Evolución de Recaudación y Conciliación 2026
                          </span>
                          <span className="text-xs text-[#6B6B76]">
                            Enero – Diciembre (Alícuotas Ordinarias + Fondo de Reserva)
                          </span>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-[#FBF6E6] text-[#C9A227] text-xs font-bold">
                          93.2% Solvencia
                        </span>
                      </div>
                      <div className="h-36 flex items-end gap-2 pt-4">
                        {[38, 48, 44, 58, 54, 65, 62, 74, 70, 82, 89, 96].map((h, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                            <div
                              className={`w-full rounded-t-md transition-all duration-500 ${
                                i >= 9
                                  ? "bg-gradient-to-t from-[#C9A227] to-[#E5C158]"
                                  : "bg-[#F3E7C3]"
                              }`}
                              style={{ height: `${h}%` }}
                            />
                            <span className="text-[9px] font-mono text-[#6B6B76]">
                              {["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"][i]}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right Censo / Morosidad Card */}
                    <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-[#E8E4D9] shadow-beautiful-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-heading text-sm font-extrabold text-[#121215]">
                          Unidades por Conciliar / Mora
                        </span>
                        <span className="text-xs font-bold text-[#C9A227]">Ver las 120 →</span>
                      </div>
                      <div className="divide-y divide-[#FAF9F6] text-xs">
                        <div className="py-2.5 flex items-center justify-between">
                          <div>
                            <div className="font-bold text-[#121215]">Torre A · Apto 101</div>
                            <div className="text-[#6B6B76]">Pago Móvil reportado · Ref #9481</div>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-[#3FC07A]/15 text-[#138A5E] font-bold">
                            Conciliado ✓
                          </span>
                        </div>
                        <div className="py-2.5 flex items-center justify-between">
                          <div>
                            <div className="font-bold text-[#121215]">Torre B · Apto 304</div>
                            <div className="text-[#6B6B76]">48 días · 2 recibos pendientes</div>
                          </div>
                          <span className="font-heading font-extrabold text-[#C2453A]">
                            $388.00
                          </span>
                        </div>
                        <div className="py-2.5 flex items-center justify-between">
                          <div>
                            <div className="font-bold text-[#121215]">Torre C · PH-02</div>
                            <div className="text-[#6B6B76]">Zelle verificado automáticamente</div>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-[#3FC07A]/15 text-[#138A5E] font-bold">
                            Solvente ✓
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : activeAppTab === "accesos" ? (
                  <div className="bg-white p-6 rounded-2xl border border-[#E8E4D9] shadow-beautiful-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#F3E7C3]">
                      <div className="text-xs font-bold text-[#C9A227] uppercase">18:42 · Garita Norte</div>
                      <div className="font-heading text-base font-extrabold text-[#121215] mt-1">
                        María Cedeño (Visita Facial)
                      </div>
                      <div className="text-xs text-[#6B6B76] mt-0.5">Autorizado por Torre A · 101</div>
                    </div>
                    <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#F3E7C3]">
                      <div className="text-xs font-bold text-[#138A5E] uppercase">17:15 · Recepción</div>
                      <div className="font-heading text-base font-extrabold text-[#121215] mt-1">
                        Encomienda MercadoLibre
                      </div>
                      <div className="text-xs text-[#6B6B76] mt-0.5">Foto enviada a Torre B · 402</div>
                    </div>
                    <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#F3E7C3]">
                      <div className="text-xs font-bold text-[#121215] uppercase">16:00 · Rondas</div>
                      <div className="font-heading text-base font-extrabold text-[#121215] mt-1">
                        6 de 6 Puntos NFC/GPS
                      </div>
                      <div className="text-xs text-[#6B6B76] mt-0.5">Cuarto de bombas y perimetral OK</div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white p-6 rounded-2xl border border-[#E8E4D9] shadow-beautiful-sm flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div className="space-y-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FBF6E6] text-[#C9A227] text-xs font-bold">
                        <Sparkles className="w-3.5 h-3.5" />
                        Módulo Activo: {activeAppTab.toUpperCase()}
                      </span>
                      <h4 className="font-heading text-lg font-extrabold text-[#121215]">
                        Automatización inteligente para toda la comunidad
                      </h4>
                      <p className="text-xs sm:text-sm text-[#6B6B76] max-w-xl">
                        Desde recordatorios preventivos de cobranza hasta reserva de áreas sin choques
                        de horario y votaciones digitales auditadas en tiempo real.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveAppTab("inicio")}
                      className="px-5 py-2.5 rounded-xl bg-[#121215] text-white text-xs font-heading font-bold shrink-0"
                    >
                      Volver al Resumen General
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   4. ACORDEÓN INTERACTIVO DE PERFILES (Inspirado en #perfiles de Habitanto)
   ============================================================================ */
const PROFILES_DATA = [
  {
    num: "01",
    name: "Administrador",
    description:
      "Organiza las finanzas bimoneda, concilia movimientos bancarios automáticamente, controla la morosidad y emite estados de cuenta para múltiples condominios desde un único panel.",
    features: ["Conciliación bancaria IA", "Control de morosidad", "Multi-Condominio", "Reportes PDF/Excel"],
    image: "/sequence/frame_0015.webp",
    ctaLabel: "Crear cuenta de Administrador",
    actionKey: "admin" as const,
  },
  {
    num: "02",
    name: "Residente y Propietario",
    description:
      "Consulta tus recibos desglosados por alícuota, reporta pagos en segundos, reserva áreas sociales y registra el acceso facial de tus invitados desde cualquier dispositivo.",
    features: ["Pagar y reportar cuotas", "Reservar áreas comunes", "Invitaciones Faciales", "Avisos oficiales"],
    image: "/sequence/frame_0090.webp",
    ctaLabel: "Registrarme como Residente",
    actionKey: "resident" as const,
  },
  {
    num: "03",
    name: "Guardia y Portería",
    description:
      "Valida ingresos de visitantes y proveedores con lector facial, registra encomiendas con evidencia fotográfica y lleva la bitácora digital del turno sin libros de papel.",
    features: ["Lector facial", "Encomiendas con foto", "Rondas de control", "Bitácora en vivo"],
    image: "/sequence/frame_0165.webp",
    ctaLabel: "Solicitar demostración",
    actionKey: "demo" as const,
  },
  {
    num: "04",
    name: "Junta Directiva",
    description:
      "Supervisa la salud financiera del edificio 24/7, audita soportes de gastos y facturas de proveedores, convoca asambleas y aprueba decisiones mediante votaciones digitales.",
    features: ["Transparencia 24/7", "Auditoría de gastos", "Votaciones digitales", "Fondo de reserva"],
    image: "/assets/building-hero.jpg",
    ctaLabel: "Agendar despliegue para mi Junta",
    actionKey: "demo" as const,
  },
];

export function ProfilesAccordionSection({
  onOpenCreateCondo,
  onOpenResidentRegister,
  onScrollToEncargo,
  darkMode,
}: {
  onOpenCreateCondo: () => void;
  onOpenResidentRegister: () => void;
  onScrollToEncargo: () => void;
  darkMode: boolean;
}) {
  const [activeIdx, setActiveIdx] = useState(0);

  const handleAction = (key: "admin" | "resident" | "demo") => {
    if (key === "admin") onOpenCreateCondo();
    else if (key === "resident") onOpenResidentRegister();
    else onScrollToEncargo();
  };

  return (
    <section
      id="perfiles"
      aria-labelledby="perfiles-title"
      className={`py-24 sm:py-32 transition-colors duration-300 ${
        darkMode ? "bg-[#121215] text-white" : "bg-white text-[#121215]"
      }`}
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 space-y-12">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <span className="font-heading text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#C9A227] block mb-2">
              EXPERIENCIA PERSONALIZADA POR ROL
            </span>
            <h2
              id="perfiles-title"
              className="font-heading text-4xl sm:text-6xl font-extrabold tracking-[-0.045em] leading-[0.95]"
            >
              <span className="block">Una solución</span>
              <span className={darkMode ? "text-[#E5C158]" : "text-[#71717A]"}>
                para cada perfil.
              </span>
            </h2>
          </div>
          <p
            className={`text-base sm:text-lg max-w-md ${
              darkMode ? "text-[#E4E4E7]" : "text-[#52525B]"
            }`}
          >
            Administrador, residente, guardia o miembro de la junta: pasa el cursor o selecciona
            cada perfil para descubrir su entorno de trabajo.
          </p>
        </div>

        {/* Horizontal Expanding Accordion (Desktop) / Stacked Cards (Mobile) */}
        <div
          className="flex flex-col lg:flex-row gap-4 min-h-[520px]"
          role="group"
          aria-label="Perfiles de usuario de ResidManager"
        >
          {PROFILES_DATA.map((prof, idx) => {
            const isActive = activeIdx === idx;
            return (
              <div
                key={prof.num}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => setActiveIdx(idx)}
                className={`relative rounded-[32px] overflow-hidden cursor-pointer transition-all duration-500 ease-out flex flex-col justify-between p-7 sm:p-9 min-h-[340px] lg:min-h-[520px] shadow-beautiful-md ${
                  isActive ? "lg:flex-[3.2]" : "lg:flex-[1]"
                }`}
              >
                {/* Background Architectural Image */}
                <img
                  src={prof.image}
                  alt={prof.name}
                  className={`absolute inset-0 w-full h-full object-cover transition-transform duration-700 ${
                    isActive ? "scale-105" : "scale-100 brightness-75"
                  }`}
                />

                {/* Navy Scrim Gradient */}
                <div
                  className="absolute inset-0 transition-opacity duration-500"
                  style={{
                    background: isActive
                      ? "linear-gradient(180deg, rgba(18, 18, 21,0.25) 0%, rgba(18, 18, 21,0.75) 55%, rgba(18, 18, 21,0.95) 100%)"
                      : "linear-gradient(180deg, rgba(18, 18, 21,0.55) 0%, rgba(18, 18, 21,0.92) 100%)",
                  }}
                  aria-hidden="true"
                />

                {/* Top Number Pill */}
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-heading text-sm font-extrabold tracking-widest px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-white border border-white/25">
                    {prof.num}
                  </span>
                  {!isActive && (
                    <span className="hidden lg:inline-block text-xs font-heading font-bold uppercase tracking-widest text-[#F0D47A]">
                      Expandir +
                    </span>
                  )}
                </div>

                {/* Collapsed Vertical Title on Desktop */}
                {!isActive && (
                  <div
                    className="hidden lg:flex items-center justify-center my-auto relative z-10"
                    aria-hidden="true"
                  >
                    <span
                      className="font-heading text-2xl font-extrabold tracking-tight text-white/90 whitespace-nowrap"
                      style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                    >
                      {prof.name}
                    </span>
                  </div>
                )}

                {/* Bottom Content Area */}
                <div className="relative z-10 space-y-4">
                  <h3 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
                    {prof.name}
                  </h3>

                  <div
                    className={`space-y-5 transition-all duration-300 ${
                      isActive ? "opacity-100 max-h-96" : "lg:opacity-0 lg:max-h-0 lg:overflow-hidden"
                    }`}
                  >
                    <p className="text-sm sm:text-base text-[#E4E4E7] max-w-xl leading-relaxed">
                      {prof.description}
                    </p>

                    <ul className="flex flex-wrap gap-2">
                      {prof.features.map((chip) => (
                        <li
                          key={chip}
                          className="px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-semibold text-white"
                        >
                          ✓ {chip}
                        </li>
                      ))}
                    </ul>

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAction(prof.actionKey);
                        }}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#C9A227] hover:bg-[#D4AF37] text-white font-heading text-xs sm:text-sm font-bold transition-colors shadow-lg"
                      >
                        <span>{prof.ctaLabel}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   5. MÓDULOS DEL ECOSISTEMA CON ESCENARIO SINCRONIZADO (Inspirado en #modulos)
   ============================================================================ */
const MODULES_LIST = [
  {
    num: "01",
    title: "Módulo administrativo-financiero bimoneda con IA",
    subtitle: "Conciliación bancaria y cálculo de alícuotas sin hojas de cálculo.",
    desc: "Emite avisos de cobro ordinarios y extraordinarios en USD y moneda local, concilia transferencias y pagos móviles automáticamente y exporta balances contables en un clic.",
    chips: ["Conciliación bancaria", "Moneda dual USD/Local", "Control de morosidad", "Reportes PDF/Excel"],
  },
  {
    num: "02",
    title: "Módulo de guardianía, garita y lector facial",
    subtitle: "Ingresos con lector facial, encomiendas con foto y bitácora digital.",
    desc: "El personal de seguridad valida accesos con lector facial en segundos, registra paquetes recibidos con fotografía y reporta rondas preventivas desde la tablet o celular de garita.",
    chips: ["Lector facial biométrico", "Encomiendas con foto", "Bitácora de turno", "Alertas al residente"],
  },
  {
    num: "03",
    title: "Módulo de reservación de áreas comunales",
    subtitle: "Salón de fiestas, parrillera y canchas sin choques de horario.",
    desc: "Los propietarios consultan disponibilidad en el calendario interactivo, abonan el depósito de garantía y reciben aprobación automática según el reglamento del condominio.",
    chips: ["Calendario en vivo", "Reglas de solvencia", "Aprobación en 1 toque", "Bloqueo por mantenimiento"],
  },
  {
    num: "04",
    title: "Módulo de comunicación segura y asambleas",
    subtitle: "Reemplaza el caos de WhatsApp por un canal institucional auditable.",
    desc: "Publica comunicados urgentes con métrica de lectura real, organiza encuestas y votaciones digitales vinculantes por alícuota para aprobar proyectos de mejora.",
    chips: ["Confirmación de lectura", "Votaciones en línea", "Cartelera digital", "Repositorio de actas"],
  },
];

export function ModulosSyncedSection({ darkMode }: { darkMode: boolean }) {
  const [activeMod, setActiveMod] = useState(0);

  return (
    <section
      id="modulos"
      aria-labelledby="mod-title"
      className={`py-24 sm:py-32 transition-colors duration-300 ${
        darkMode ? "bg-[#0D0D10] text-white" : "bg-[#FAF9F6] text-[#121215]"
      }`}
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 space-y-14">
        {/* Section Heading */}
        <div className="max-w-3xl space-y-3">
          <span className="font-heading text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#C9A227] block">
            FUNCIONALIDADES DEL ECOSISTEMA
          </span>
          <h2
            id="mod-title"
            className="font-heading text-4xl sm:text-6xl font-extrabold tracking-[-0.045em] leading-[0.95]"
          >
            Módulos que crecen{" "}
            <span className="hb-text-gradient-blue">con tu comunidad.</span>
          </h2>
        </div>

        {/* 2-Column Grid: Left Sticky Visual Stage + Right Interactive Steps */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Visual Stage */}
          <div className="lg:col-span-6 lg:sticky lg:top-28">
            <div className="relative aspect-[4/3.6] rounded-[32px] overflow-hidden bg-[#121215] text-white p-7 sm:p-10 flex flex-col justify-between shadow-beautiful-lg border border-[#E5C158]/25">
              {/* Background Architectural Layer */}
              <img
                src={
                  [
                    "/sequence/frame_0035.webp",
                    "/sequence/frame_0110.webp",
                    "/sequence/frame_0175.webp",
                    "/sequence/frame_0225.webp",
                  ][activeMod]
                }
                alt=""
                className="absolute inset-0 w-full h-full object-cover opacity-35 transition-all duration-500"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(155deg, rgba(18, 18, 21,0.75) 0%, rgba(26, 26, 31,0.88) 55%, rgba(18, 18, 21,0.96) 100%)",
                }}
              />

              {/* Top Stage Bar */}
              <div className="relative z-10 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 font-heading text-xs font-bold text-[#F0D47A]">
                  <span className="w-2 h-2 rounded-full bg-[#3FC07A]" />
                  MÓDULO {MODULES_LIST[activeMod].num} ACTIVO
                </span>
                <div className="flex items-center gap-1.5">
                  {MODULES_LIST.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveMod(idx)}
                      aria-label={`Ver módulo ${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        activeMod === idx ? "w-8 bg-[#C9A227]" : "w-2 bg-white/30"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Layer 0: Finanzas */}
              {activeMod === 0 && (
                <div className="relative z-10 my-auto space-y-5 animate-in fade-in duration-300">
                  <div className="hb-glass-dark rounded-2xl p-5 border border-white/15 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#F0D47A] font-semibold">
                        Recaudación Consolidada · Noviembre
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#3FC07A]/20 text-[#3FC07A] text-xs font-bold">
                        ↑ 14.2%
                      </span>
                    </div>
                    <div className="font-heading text-4xl font-extrabold tracking-tight">
                      $48,230.00
                    </div>
                    <div className="h-24 flex items-end gap-1.5">
                      {[35, 48, 42, 56, 62, 58, 72, 78, 86, 95].map((v, i) => (
                        <div
                          key={i}
                          className={`flex-1 rounded-t ${
                            i >= 7 ? "bg-[#C9A227]" : "bg-[#E5C158]/40"
                          }`}
                          style={{ height: `${v}%` }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/10">
                      <span className="text-[#F0D47A] block">Conciliados</span>
                      <b className="text-base text-[#3FC07A] font-heading">124 ✓</b>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/10">
                      <span className="text-[#F0D47A] block">Recordatorios IA</span>
                      <b className="text-base text-white font-heading">18 envíos</b>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/10">
                      <span className="text-[#F0D47A] block">Balance Excel</span>
                      <b className="text-base text-[#E5C158] font-heading">Listo ↓</b>
                    </div>
                  </div>
                </div>
              )}

              {/* Layer 1: Lector Facial */}
              {activeMod === 1 && (
                <div className="relative z-10 my-auto space-y-4 animate-in fade-in duration-300">
                  <div className="hb-glass-dark rounded-2xl p-5 border border-white/15 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-[#C9A227] flex items-center justify-center font-heading font-extrabold text-base">
                        MC
                      </div>
                      <div>
                        <div className="font-heading text-base font-extrabold">María Cedeño</div>
                        <div className="text-xs text-[#F0D47A]">
                          Visita autorizada · Torre A 101 · 18:42
                        </div>
                      </div>
                    </div>
                    <span className="px-3.5 py-1.5 rounded-xl bg-[#3FC07A]/20 border border-[#3FC07A]/40 text-[#3FC07A] font-heading text-xs font-extrabold">
                      ROSTRO VÁLIDO ✓
                    </span>
                  </div>
                  <div className="hb-glass-dark rounded-2xl p-4 border border-white/15 flex items-center justify-between text-sm">
                    <span className="text-[#E4E4E7]">Ronda nocturna geolocalizada</span>
                    <b className="text-[#3FC07A] font-heading">6 / 6 puntos verificados</b>
                  </div>
                  <div className="hb-glass-dark rounded-2xl p-4 border border-white/15 flex items-center justify-between text-sm">
                    <span className="text-[#E4E4E7]">Encomienda con foto (Torre B · 304)</span>
                    <b className="text-[#E5C158] font-heading">Notificada al celular ✓</b>
                  </div>
                </div>
              )}

              {/* Layer 2: Áreas Comunales */}
              {activeMod === 2 && (
                <div className="relative z-10 my-auto space-y-4 animate-in fade-in duration-300">
                  <div className="hb-glass-dark rounded-2xl p-6 border border-white/15 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-heading text-lg font-extrabold block">
                          Salón Comunal & Terraza BBQ
                        </span>
                        <span className="text-xs text-[#F0D47A]">
                          Verificación automática de solvencia al reservar
                        </span>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[#3FC07A]/20 text-[#3FC07A] text-xs font-bold">
                        Confirmada ✓
                      </span>
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-mono">
                      {Array.from({ length: 21 }, (_, i) => i + 1).map((day) => {
                        const isBooked = [4, 5, 10, 13, 14, 18].includes(day);
                        const isToday = day === 11;
                        return (
                          <span
                            key={day}
                            className={`py-2 rounded-lg font-bold ${
                              isToday
                                ? "bg-[#C9A227] text-white ring-2 ring-white"
                                : isBooked
                                ? "bg-white/5 text-white/35 line-through"
                                : "bg-white/10 text-white"
                            }`}
                          >
                            {day}
                          </span>
                        );
                      })}
                    </div>
                    <div className="text-xs text-[#F0D47A] pt-1">
                      Reserva activa: Sábado 11 · 10:00 – 18:00 · Unidad Torre B-304
                    </div>
                  </div>
                </div>
              )}

              {/* Layer 3: Comunicación y Votaciones */}
              {activeMod === 3 && (
                <div className="relative z-10 my-auto space-y-4 animate-in fade-in duration-300">
                  <div className="bg-white text-[#121215] rounded-2xl p-5 shadow-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#C9A227]">
                        COMUNICADO OFICIAL · HACE 5 MIN
                      </span>
                      <span className="text-xs font-bold text-[#138A5E]">178/200 leyeron</span>
                    </div>
                    <div className="font-heading text-base font-extrabold">
                      Mantenimiento preventivo de sistema hidroneumático
                    </div>
                    <p className="text-xs text-[#52525B]">
                      Jueves de 09:00 a 12:30. El suministro estará respaldado por el tanque auxiliar.
                    </p>
                    <div className="w-full h-2 rounded-full bg-[#FBF6E6] overflow-hidden">
                      <div className="h-full w-[89%] bg-[#C9A227] rounded-full" />
                    </div>
                  </div>

                  <div className="hb-glass-dark rounded-2xl p-4 border border-white/15 flex items-center justify-between text-sm">
                    <span>Votación en curso · Impermeabilización e iluminación LED</span>
                    <b className="text-[#3FC07A] font-heading">78% A favor</b>
                  </div>
                </div>
              )}

              {/* Bottom Caption */}
              <div className="relative z-10 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-[#F0D47A]">
                <span>Sincronizado con App iOS, Android y Panel Web</span>
                <span className="font-mono">RESIDMANAGER OS 2.6</span>
              </div>
            </div>
          </div>

          {/* Right Steps Column (Skill: scroll-progress-timeline) */}
          <div className="lg:col-span-6 space-y-4">
            {MODULES_LIST.map((mod, idx) => {
              const isActive = activeMod === idx;
              return (
                <div
                  key={mod.num}
                  onMouseEnter={() => setActiveMod(idx)}
                  onClick={() => setActiveMod(idx)}
                  className={`rounded-3xl p-6 sm:p-8 border transition-all duration-300 cursor-pointer ${
                    isActive
                      ? darkMode
                        ? "bg-[#202026] border-[#C9A227] shadow-beautiful-md"
                        : "bg-white border-[#C9A227] shadow-beautiful-md"
                      : darkMode
                      ? "bg-[#202026]/40 border-white/10 hover:bg-[#202026]/70"
                      : "bg-white/60 border-[#F3E7C3] hover:bg-white"
                  }`}
                >
                  <div className="flex items-start gap-5">
                    <span
                      className={`font-heading text-sm font-extrabold px-3.5 py-1.5 rounded-xl shrink-0 ${
                        isActive
                          ? "bg-[#C9A227] text-white"
                          : darkMode
                          ? "bg-white/10 text-[#F0D47A]"
                          : "bg-[#FBF6E6] text-[#C9A227]"
                      }`}
                    >
                      {mod.num}
                    </span>
                    <div className="space-y-2.5">
                      <h3 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight">
                        {mod.title}
                      </h3>
                      <p className="text-sm font-bold text-[#C9A227]">{mod.subtitle}</p>
                      <p
                        className={`text-sm leading-relaxed ${
                          darkMode ? "text-[#E4E4E7]" : "text-[#52525B]"
                        }`}
                      >
                        {mod.desc}
                      </p>
                      <ul className="flex flex-wrap gap-2 pt-2">
                        {mod.chips.map((c) => (
                          <li
                            key={c}
                            className={`text-xs font-semibold px-3 py-1 rounded-full ${
                              darkMode
                                ? "bg-white/10 text-[#F0D47A]"
                                : "bg-[#FAF9F6] text-[#121215] border border-[#F3E7C3]"
                            }`}
                          >
                            ✓ {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   6. UN DÍA CON RESIDMANAGER (Inspirado en #dia y sección de resultados de Habitanto)
   ============================================================================ */
const DAY_MOMENTS = [
  {
    time: "06:45",
    role: "Guardia y Garita",
    text: "Abre el turno matutino y verifica la bitácora digital de rondas nocturnas.",
    img: "/sequence/frame_0005.webp",
  },
  {
    time: "08:10",
    role: "Residente",
    text: "Reporta el pago de su alícuota desde el celular antes de salir a la oficina.",
    img: "/sequence/frame_0045.webp",
  },
  {
    time: "10:30",
    role: "Administrador",
    text: "La conciliación bancaria bimoneda ya está lista y cuadrada. Sin abrir Excel.",
    img: "/sequence/frame_0095.webp",
  },
  {
    time: "13:15",
    role: "Recepción",
    text: "Llega un paquete: foto, registro digital y notificación instantánea al propietario.",
    img: "/sequence/frame_0135.webp",
  },
  {
    time: "17:40",
    role: "Residente",
    text: "Reserva el área de BBQ para el fin de semana en dos toques con solvencia verificada.",
    img: "/sequence/frame_0185.webp",
  },
  {
    time: "19:00",
    role: "Junta Directiva",
    text: "Revisa el reporte de ingresos del mes y aprueba el presupuesto de mantenimiento.",
    img: "/sequence/frame_0215.webp",
  },
  {
    time: "22:30",
    role: "Seguridad",
    text: "Ronda perimetral completada: 6 de 6 puntos verificados y accesos cerrados.",
    img: "/assets/building-hero.jpg",
  },
];

export function DayTimelineSection({ onScrollToEncargo }: { onScrollToEncargo: () => void }) {
  const [selectedMoment, setSelectedMoment] = useState(2);

  return (
    <section
      id="dia"
      aria-labelledby="day-title"
      className="py-24 sm:py-32 bg-[#121215] text-white overflow-hidden"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 space-y-14">
        {/* Impact Banner Card (-34% Morosidad) */}
        <div
          className="relative rounded-[36px] overflow-hidden p-8 sm:p-14 border border-white/15 flex flex-col lg:flex-row items-center justify-between gap-10"
          style={{
            background:
              "linear-gradient(135deg, rgba(201, 162, 39,0.35) 0%, rgba(26, 26, 31,0.85) 55%, rgba(18, 18, 21,0.95) 100%)",
          }}
        >
          <div className="space-y-3 max-w-xl">
            <span className="font-heading text-xs font-bold tracking-[0.16em] uppercase text-[#F0D47A] block">
              RESULTADOS REALES DESDE EL PRIMER MES
            </span>
            <h3 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-[-0.04em] leading-none">
              Se nota en la cuenta bancaria de la comunidad.
            </h3>
            <p className="text-sm sm:text-base text-[#E4E4E7]">
              Recordatorios inteligentes por correo y notificaciones, desglose transparente de cada
              gasto y facilidad de pago reducen drásticamente la cartera vencida.
            </p>
          </div>

          <div className="hb-glass-dark rounded-3xl px-8 py-6 border border-white/25 flex items-center gap-6 shrink-0">
            <span className="font-heading text-5xl sm:text-7xl font-extrabold tracking-[-0.05em] text-[#3FC07A]">
              −34%
            </span>
            <span className="text-sm sm:text-base text-[#E4E4E7] max-w-[210px] leading-snug">
              de reducción promedio en morosidad en condominios que operan con ResidManager.
            </span>
          </div>
        </div>

        {/* Day Timeline Header & Interactive Clock */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pt-4">
          <div>
            <span className="font-heading text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#F0D47A] block mb-2">
              UN DÍA CON RESIDMANAGER
            </span>
            <h2
              id="day-title"
              className="font-heading text-4xl sm:text-6xl font-extrabold tracking-[-0.045em] leading-[0.95]"
            >
              <span className="block">De 06:45 a 22:30,</span>
              <span className="text-[#71717A]">todo bajo control.</span>
            </h2>
          </div>

          {/* Live Clock & Progress Rail */}
          <div className="flex items-center gap-4 bg-[#202026] px-6 py-4 rounded-2xl border border-white/10">
            <Clock className="w-6 h-6 text-[#E5C158]" />
            <span className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight min-w-[84px]">
              {DAY_MOMENTS[selectedMoment].time}
            </span>
            <div className="w-36 sm:w-44 h-2 bg-[#0D0D10] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#C9A227] to-[#E5C158] transition-all duration-300"
                style={{
                  width: `${((selectedMoment + 1) / DAY_MOMENTS.length) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Chronological Cards Grid */}
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 list-none p-0 m-0">
          {DAY_MOMENTS.map((item, idx) => {
            const isSelected = selectedMoment === idx;
            return (
              <li
                key={item.time}
                onMouseEnter={() => setSelectedMoment(idx)}
                onClick={() => setSelectedMoment(idx)}
                className={`group relative aspect-[4/4.6] rounded-[30px] overflow-hidden cursor-pointer border transition-all duration-300 ${
                  isSelected
                    ? "border-[#E5C158] ring-2 ring-[#C9A227]/60 -translate-y-1"
                    : "border-white/10 hover:border-white/30"
                }`}
              >
                <img
                  src={item.img}
                  alt={item.role}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(18, 18, 21,0.45) 0%, rgba(18, 18, 21,0.15) 35%, rgba(18, 18, 21,0.94) 100%)",
                  }}
                />
                <time
                  dateTime={item.time}
                  className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-white absolute top-6 left-6"
                >
                  {item.time}
                </time>
                <div className="absolute bottom-6 left-6 right-6 space-y-2.5">
                  <span className="inline-block px-3.5 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-xs font-heading font-bold text-white">
                    {item.role}
                  </span>
                  <p className="font-heading text-lg sm:text-xl font-bold leading-snug text-white">
                    {item.text}
                  </p>
                </div>
              </li>
            );
          })}

          {/* 8th Card: Final CTA Card (Habitanto .day__card--cta) */}
          <li
            className="aspect-[4/4.6] rounded-[30px] p-8 flex flex-col justify-between text-white border border-[#E5C158]/40 shadow-beautiful-lg"
            style={{
              background: "linear-gradient(150deg, #C9A227 0%, #1A1A1F 100%)",
            }}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center font-heading font-extrabold text-sm">
                RM
              </div>
              <span className="font-heading text-xs font-extrabold tracking-[0.18em] uppercase">
                RESIDMANAGER
              </span>
            </div>

            <div className="space-y-5">
              <p className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight leading-none">
                Tu comunidad es la siguiente.
              </p>
              <p className="text-sm text-[#F3E7C3]">
                Despliega el sistema en menos de 48 horas con importación asistida de tu censo.
              </p>
              <button
                type="button"
                onClick={onScrollToEncargo}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-[#121215] hover:bg-[#F0D47A] font-heading text-sm font-extrabold transition-colors shadow-md"
              >
                <span>Agendar demo gratis</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}

/* ============================================================================
   7. TESTIMONIOS EN CARRUSEL APILADO 3D (Inspirado en #testimonios de Habitanto)
   ============================================================================ */
const TESTIMONIALS = [
  {
    quote:
      "Pasamos de invertir 4 días conciliando capturas de pantalla en Excel a cerrar el mes contable en 15 minutos con total transparencia para los propietarios.",
    author: "Lic. Roberto Gómez",
    role: "Director General · Administradora Vértice (18 Condominios)",
    metric: "−85% tiempo operativo",
    img: "/sequence/frame_0055.webp",
  },
  {
    quote:
      "La junta de condominio ahora revisa el flujo de caja y los soportes de cada factura en tiempo real. La confianza de los vecinos subió y la morosidad bajó a mínimos históricos.",
    author: "Ing. Carolina Mendoza",
    role: "Presidenta de Junta · Torre Parque Central (140 Unidades)",
    metric: "96.4% solvencia mensual",
    img: "/sequence/frame_0125.webp",
  },
  {
    quote:
      "El control de acceso con lector facial y el registro fotográfico de encomiendas transformaron la seguridad en garita. Ya nadie pierde paquetes ni hace filas.",
    author: "Andrés Villamizar",
    role: "Coordinador de Operaciones · Conjunto Residencial Los Naranjos",
    metric: "+1,200 ingresos faciales / semana",
    img: "/sequence/frame_0195.webp",
  },
];

export function TestimonialsStackSection({ darkMode }: { darkMode: boolean }) {
  const [activeSlide, setActiveSlide] = useState(0);

  const nextSlide = () => setActiveSlide((prev) => (prev + 1) % TESTIMONIALS.length);
  const prevSlide = () =>
    setActiveSlide((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);

  const current = TESTIMONIALS[activeSlide];

  return (
    <section
      id="testimonios"
      aria-labelledby="tst-title"
      className={`py-24 sm:py-32 relative overflow-hidden transition-colors duration-300 ${
        darkMode ? "bg-[#0D0D10] text-white" : "bg-white text-[#121215]"
      }`}
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 space-y-12">
        {/* Header + Controls */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="font-heading text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#C9A227] block mb-2">
              CASOS DE ÉXITO Y CLIENTES
            </span>
            <h2
              id="tst-title"
              className="font-heading text-3xl sm:text-5xl font-extrabold tracking-[-0.04em]"
            >
              ¿Qué dicen nuestros administradores y juntas?
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Testimonio anterior"
              className={`w-12 h-12 rounded-full border flex items-center justify-center transition-colors ${
                darkMode
                  ? "border-white/20 hover:bg-white/10 text-white"
                  : "border-[#F3E7C3] hover:bg-[#FAF9F6] text-[#121215]"
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 px-2">
              {TESTIMONIALS.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Ver testimonio ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all ${
                    activeSlide === idx ? "w-8 bg-[#C9A227]" : "w-2.5 bg-[#E5C158]/40"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Siguiente testimonio"
              className={`w-12 h-12 rounded-full border flex items-center justify-center transition-colors ${
                darkMode
                  ? "border-white/20 hover:bg-white/10 text-white"
                  : "border-[#F3E7C3] hover:bg-[#FAF9F6] text-[#121215]"
              }`}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stacked Card Stage */}
        <div className="relative">
          <article
            className="rounded-[36px] overflow-hidden grid grid-cols-1 lg:grid-cols-12 bg-[#121215] text-white shadow-beautiful-lg border border-[#E5C158]/25"
            aria-live="polite"
          >
            {/* Left Architectural Visual */}
            <div className="lg:col-span-5 relative min-h-[280px] sm:min-h-[380px]">
              <img
                src={current.img}
                alt={current.author}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(18, 18, 21,0.15) 0%, rgba(18, 18, 21,0.85) 100%)",
                }}
              />
              <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between">
                <span className="px-4 py-2 rounded-full bg-[#C9A227] text-white font-heading text-xs font-extrabold shadow-md">
                  {current.metric}
                </span>
                <span className="text-xs font-mono text-[#F0D47A]">
                  CASO VERIFICADO {activeSlide + 1}/{TESTIMONIALS.length}
                </span>
              </div>
            </div>

            {/* Right Quote */}
            <div className="lg:col-span-7 p-8 sm:p-14 flex flex-col justify-between space-y-8">
              <span
                className="font-serif text-6xl sm:text-7xl leading-none text-[#E5C158]/40 select-none"
                aria-hidden="true"
              >
                “
              </span>
              <blockquote className="font-heading text-xl sm:text-3xl font-bold leading-snug tracking-tight text-white -mt-6">
                {current.quote}
              </blockquote>
              <div className="pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-heading text-lg font-extrabold text-white">
                    {current.author}
                  </div>
                  <div className="text-xs sm:text-sm text-[#F0D47A]">{current.role}</div>
                </div>
                <div className="flex items-center gap-1 text-[#F5B942] text-sm">
                  ★★★★★ <span className="text-xs text-[#E4E4E7] ml-1.5">5.0 / 5.0</span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   8. PRECIOS TRANSPARENTES + FAQ (Skills: pricing-page + product-proof-saas)
   ============================================================================ */
const FAQS = [
  {
    q: "¿Cómo funciona el aislamiento de datos entre distintos condominios?",
    a: "ResidManager utiliza aislamiento a nivel de fila (Row-Level Security en PostgreSQL) y esquemas multi-inquilino dedicados. Un administrador puede gestionar 1 o 50 edificios desde su misma cuenta sin que la información de una comunidad se mezcle jamás con otra.",
  },
  {
    q: "¿Soporta contabilidad bimoneda (USD y moneda local con tasa BCV)?",
    a: "Sí. Puedes fijar el presupuesto y las alícuotas en dólares (USD) o moneda local, emitir avisos con conversión automática al tipo de cambio oficial y conciliar pagos recibidos en ambas monedas.",
  },
  {
    q: "¿Cuánto tiempo toma migrar desde Excel u otro sistema?",
    a: "Menos de 48 horas. Nuestro equipo y las plantillas inteligentes importan el censo de torres/casas, propietarios, saldos iniciales y proveedores sin costo adicional de activación.",
  },
  {
    q: "¿Los residentes deben pagar por descargar o usar el portal?",
    a: "No. El acceso web y móvil para todos los propietarios, inquilinos, miembros de la junta directiva y personal de garita está 100% incluido en el plan del condominio.",
  },
];

export function PricingAndFaqSection({
  onOpenCreateCondo,
  onScrollToEncargo,
  darkMode,
}: {
  onOpenCreateCondo: () => void;
  onScrollToEncargo: () => void;
  darkMode: boolean;
}) {
  const [annual, setAnnual] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section
      id="precios"
      aria-labelledby="precios-title"
      className={`py-24 sm:py-32 transition-colors duration-300 ${
        darkMode ? "bg-[#121215] text-white" : "bg-[#FAF9F6] text-[#121215]"
      }`}
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 space-y-20">
        {/* Pricing Header + Billing Toggle */}
        <div className="text-center max-w-3xl mx-auto space-y-5">
          <span className="font-heading text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#C9A227] block">
            PLANES Y PRECIOS TRANSPARENTES
          </span>
          <h2
            id="precios-title"
            className="font-heading text-4xl sm:text-6xl font-extrabold tracking-[-0.045em] leading-[0.95]"
          >
            Un plan a la medida de{" "}
            <span className="hb-text-gradient-blue">tu comunidad.</span>
          </h2>
          <p
            className={`text-base sm:text-lg ${
              darkMode ? "text-[#E4E4E7]" : "text-[#52525B]"
            }`}
          >
            Cada condominio es distinto. Elige el nivel de automatización que necesitas sin
            comisiones ocultas ni contratos forzosos.
          </p>

          {/* Monthly / Annual Toggle */}
          <div className="inline-flex items-center gap-2 p-1.5 rounded-full bg-[#121215] text-white border border-white/15">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`px-5 py-2 rounded-full text-xs font-heading font-bold transition-colors ${
                !annual ? "bg-[#C9A227] text-white" : "text-[#D4D4D8] hover:text-white"
              }`}
            >
              Facturación Mensual
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`px-5 py-2 rounded-full text-xs font-heading font-bold transition-colors flex items-center gap-2 ${
                annual ? "bg-[#C9A227] text-white" : "text-[#D4D4D8] hover:text-white"
              }`}
            >
              <span>Facturación Anual</span>
              <span className="px-2 py-0.5 rounded-full bg-[#3FC07A] text-[#121215] text-[10px] font-extrabold">
                AHORRA 20%
              </span>
            </button>
          </div>
        </div>

        {/* 3 Pricing Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
          {/* Plan 1: Comunidad Esencial */}
          <div
            className={`rounded-[32px] p-8 sm:p-10 border flex flex-col justify-between shadow-beautiful-md ${
              darkMode
                ? "bg-[#202026]/80 border-white/10 text-white"
                : "bg-white border-[#F3E7C3] text-[#121215]"
            }`}
          >
            <div className="space-y-6">
              <div>
                <span className="font-heading text-xs font-bold uppercase tracking-widest text-[#C9A227]">
                  COMUNIDAD ESENCIAL
                </span>
                <h3 className="font-heading text-2xl font-extrabold mt-1">
                  Edificios hasta 60 unidades
                </h3>
                <p
                  className={`text-xs sm:text-sm mt-2 ${
                    darkMode ? "text-[#D4D4D8]" : "text-[#6B6B76]"
                  }`}
                >
                  Ideal para juntas de condominio autogestionadas que buscan orden contable inmediato.
                </p>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="font-heading text-4xl sm:text-5xl font-extrabold">
                  ${annual ? "49" : "59"}
                </span>
                <span className={`text-xs ${darkMode ? "text-[#D4D4D8]" : "text-[#6B6B76]"}`}>
                  USD / mes por condominio
                </span>
              </div>

              <ul className="space-y-3 text-sm pt-4 border-t border-current/10">
                {[
                  "Emisión automática de avisos de cobro bimoneda",
                  "Portal web y móvil para todos los residentes",
                  "Registro y validación de pagos reportados",
                  "Cartelera digital de comunicados oficiales",
                  "Soporte técnico prioritario en español",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#C9A227] shrink-0 mt-1" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={onOpenCreateCondo}
              className="mt-8 w-full py-4 rounded-full bg-[#121215] hover:bg-[#C9A227] text-white font-heading text-sm font-bold transition-colors"
            >
              Crear cuenta gratis ahora
            </button>
          </div>

          {/* Plan 2: Condominio Pro + IA (Recommended) */}
          <div
            className="rounded-[32px] p-8 sm:p-10 text-white flex flex-col justify-between shadow-beautiful-lg relative border-2 border-[#E5C158]"
            style={{
              background: "linear-gradient(160deg, #1A1A1F 0%, #121215 100%)",
            }}
          >
            <div className="absolute -top-4 left-8 px-4 py-1 rounded-full bg-gradient-to-r from-[#C9A227] to-[#D4AF37] text-white font-heading text-[11px] font-extrabold tracking-wider uppercase shadow-md">
              MÁS ELEGIDO · RECOMENDADO
            </div>

            <div className="space-y-6">
              <div>
                <span className="font-heading text-xs font-bold uppercase tracking-widest text-[#F0D47A]">
                  CONDOMINIO PRO + COPILOT IA
                </span>
                <h3 className="font-heading text-2xl font-extrabold mt-1">
                  Torres y Conjuntos hasta 250 unidades
                </h3>
                <p className="text-xs sm:text-sm mt-2 text-[#E4E4E7]">
                  El ecosistema completo con conciliación asistida por IA, garita con lector facial y áreas comunes.
                </p>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="font-heading text-4xl sm:text-5xl font-extrabold text-white">
                  ${annual ? "89" : "109"}
                </span>
                <span className="text-xs text-[#F0D47A]">USD / mes por condominio</span>
              </div>

              <ul className="space-y-3 text-sm pt-4 border-t border-white/15 text-[#FBF6E6]">
                {[
                  "Todo lo incluido en Comunidad Esencial",
                  "Conciliación bancaria automática con Copilot IA",
                  "Módulo de Garita: Lector Facial y Encomiendas con foto",
                  "Calendario de Reservas de Áreas Sociales sin choques",
                  "Votaciones digitales vinculantes para la Junta",
                  "Importación inicial de censo y saldos incluida",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#3FC07A] shrink-0 mt-1" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={onScrollToEncargo}
              className="mt-8 w-full py-4 rounded-full bg-[#C9A227] hover:bg-[#D4AF37] text-white font-heading text-sm font-extrabold transition-colors shadow-lg"
            >
              Agendar Demo de 30 min →
            </button>
          </div>

          {/* Plan 3: Administradora Multi-Condominio */}
          <div
            className={`rounded-[32px] p-8 sm:p-10 border flex flex-col justify-between shadow-beautiful-md ${
              darkMode
                ? "bg-[#202026]/80 border-white/10 text-white"
                : "bg-white border-[#F3E7C3] text-[#121215]"
            }`}
          >
            <div className="space-y-6">
              <div>
                <span className="font-heading text-xs font-bold uppercase tracking-widest text-[#C9A227]">
                  EMPRESAS ADMINISTRADORAS
                </span>
                <h3 className="font-heading text-2xl font-extrabold mt-1">
                  Multi-Condominio Ilimitado
                </h3>
                <p
                  className={`text-xs sm:text-sm mt-2 ${
                    darkMode ? "text-[#D4D4D8]" : "text-[#6B6B76]"
                  }`}
                >
                  Para firmas administradoras que operan carteras de múltiples edificios y urbanismos.
                </p>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="font-heading text-3xl sm:text-4xl font-extrabold">
                  A la medida
                </span>
                <span className={`text-xs ${darkMode ? "text-[#D4D4D8]" : "text-[#6B6B76]"}`}>
                  Tarifa preferencial por volumen
                </span>
              </div>

              <ul className="space-y-3 text-sm pt-4 border-t border-current/10">
                {[
                  "Panel Maestro Multi-Tenant con cambio en 1 clic",
                  "Aislamiento criptográfico PostgreSQL RLS por edificio",
                  "Roles granulares para contadores y supervisores",
                  "Gestión de nómina de empleados y conserjería",
                  "Ejecutivo de cuenta dedicado y SLA 99.98%",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#C9A227] shrink-0 mt-1" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={onScrollToEncargo}
              className="mt-8 w-full py-4 rounded-full border-2 border-[#C9A227] text-[#C9A227] hover:bg-[#C9A227] hover:text-white font-heading text-sm font-bold transition-colors"
            >
              Hablar con Consultor Corporativo
            </button>
          </div>
        </div>

        {/* FAQ Accordion */}
        <div className="max-w-4xl mx-auto pt-6 space-y-6">
          <div className="text-center space-y-2">
            <span className="font-heading text-xs font-bold tracking-[0.14em] uppercase text-[#C9A227]">
              PREGUNTAS FRECUENTES
            </span>
            <h3 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight">
              Respuestas claras antes de dar el paso.
            </h3>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className={`rounded-2xl border transition-colors ${
                    darkMode
                      ? "bg-[#202026]/70 border-white/10"
                      : "bg-white border-[#F3E7C3]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 font-heading text-base sm:text-lg font-bold"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#C9A227] shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      className={`px-6 pb-5 text-sm sm:text-base leading-relaxed ${
                        darkMode ? "text-[#E4E4E7]" : "text-[#52525B]"
                      }`}
                    >
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
