"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  Menu,
  Moon,
  Pause,
  Play,
  ScanFace,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { getApiBaseUrl, setAuthToken, setCurrentTenant, setCurrentUser } from "../lib/api";
import { generateCondominiumCode } from "@sgc/contracts";
import {
  AlcanceSection,
  DayTimelineSection,
  EcosistemaSection,
  ModulosSyncedSection,
  Platform3DShowcase,
  PricingAndFaqSection,
  ProfilesAccordionSection,
  TestimonialsStackSection,
} from "./landing-sections";

const HERO_SCENES = [
  {
    id: 0,
    label: "Administración",
    eyebrow: "INTELIGENCIA ARTIFICIAL INTEGRADA",
    titleLine1: "La única plataforma",
    titleLine2: "de administración con IA.",
    lead: "Cobranza bimoneda (USD/Local), conciliación bancaria y reportes en automático, con Copilot IA para administradores, residentes, seguridad y junta directiva.",
    city: "Torre Parque Central · Caracas & Panamá",
  },
  {
    id: 1,
    label: "Residentes",
    eyebrow: "PAGOS Y CONCILIACIÓN EN LÍNEA",
    titleLine1: "Olvídate del recaudo,",
    titleLine2: "concilia en segundos.",
    lead: "Los residentes pagan o reportan su alícuota con tarjeta, Pago Móvil o transferencia desde la app, y el movimiento se concilia solo.",
    city: "Conjunto Residencial Los Álamos · Quito & Bogotá",
  },
  {
    id: 2,
    label: "Seguridad",
    eyebrow: "GUARDIANÍA Y LECTOR FACIAL",
    titleLine1: "Tu condominio,",
    titleLine2: "siempre más seguro.",
    lead: "Ingresos con lector facial biométrico, encomiendas con fotografía y rondas geolocalizadas registradas en tiempo real en garita.",
    city: "Residencias Costa del Este · Ciudad de Panamá",
  },
  {
    id: 3,
    label: "Junta directiva",
    eyebrow: "PARA LA JUNTA DIRECTIVA",
    titleLine1: "Tu gestión clara,",
    titleLine2: "sin morosidad.",
    lead: "Balances auditables 24/7, ejecución presupuestaria, votaciones digitales vinculantes y seguimiento transparente de la comunidad.",
    city: "Torre Empresarial & Residencial Altamira",
  },
];

export default function LandingPage() {
  // Navigation & Theme State
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [openMegaMenu, setOpenMegaMenu] = useState<"func" | "ia" | null>(null);

  // Hero Multi-Scene Carousel State
  const [heroScene, setHeroScene] = useState(0);

  // Encargo / Demo Form State
  const [encargoForm, setEncargoForm] = useState({
    condoName: "",
    structureType: "torre_vertical",
    unitCount: "",
    adminName: "",
    adminEmail: "",
    adminPhone: "",
    notes: "",
  });
  const [encargoSubmitting, setEncargoSubmitting] = useState(false);
  const [encargoSuccess, setEncargoSuccess] = useState<string | null>(null);

  // Functional Modals State (Preserving complete existing SaaS functionality)
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [showCreateCondoModal, setShowCreateCondoModal] = useState(false);
  const [showResidentRegisterModal, setShowResidentRegisterModal] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [rememberCredentials, setRememberCredentials] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Password Recovery (Forgot Password + 8-char code + 15m real-time timer + resend)
  const [recoveryStep, setRecoveryStep] = useState<"email" | "code">("email");
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [recoveryNewPassword, setRecoveryNewPassword] = useState("");
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState("");
  const [showRecoveryPassword, setShowRecoveryPassword] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoveryResending, setRecoveryResending] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [recoverySuccess, setRecoverySuccess] = useState<string | null>(null);
  const [recoveryExpiresAt, setRecoveryExpiresAt] = useState<number | null>(null);
  const [recoveryRemainingSeconds, setRecoveryRemainingSeconds] = useState<number>(0);
  const codeInputsRef = useRef<Array<HTMLInputElement | null>>([]);

  // Resident Register form state
  const [residentFullName, setResidentFullName] = useState("");
  const [residentDocumentType, setResidentDocumentType] = useState<"V" | "E" | "J" | "P">("V");
  const [residentDocumentNumber, setResidentDocumentNumber] = useState("");
  const [residentEmail, setResidentEmail] = useState("");
  const [residentPhone, setResidentPhone] = useState("");
  const [residentPassword, setResidentPassword] = useState("");
  const [residentConfirmPassword, setResidentConfirmPassword] = useState("");
  const [residentSearchCondoQuery, setResidentSearchCondoQuery] = useState("");
  const [residentCondoResults, setResidentCondoResults] = useState<any[]>([]);
  const [selectedResidentCondo, setSelectedResidentCondo] = useState<any | null>(null);
  const [residentUnitCode, setResidentUnitCode] = useState("");
  const [isSearchingResidentCondo, setIsSearchingResidentCondo] = useState(false);
  const [residentLoading, setResidentLoading] = useState(false);
  const [residentError, setResidentError] = useState<string | null>(null);
  const [residentSuccess, setResidentSuccess] = useState<string | null>(null);

  // Admin & Condo registration form state
  const [adminEmail, setAdminEmail] = useState("");
  const [adminFullName, setAdminFullName] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [adminTenantName, setAdminTenantName] = useState("");
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [includeCondo, setIncludeCondo] = useState(false);
  const [condoCode, setCondoCode] = useState("");
  const [condoName, setCondoName] = useState("");
  const [condoType, setCondoType] = useState<"buildings" | "houses">("buildings");
  const [condoAddress, setCondoAddress] = useState("");
  const [condoCurrency, setCondoCurrency] = useState("USD");
  const [condoLoading, setCondoLoading] = useState(false);
  const [condoError, setCondoError] = useState<string | null>(null);
  const [condoSuccess, setCondoSuccess] = useState<string | null>(null);

  // Load saved login credentials on mount
  useEffect(() => {
    try {
      const savedRaw = localStorage.getItem("sgc_saved_credentials");
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        if (parsed.email) setLoginEmail(parsed.email);
        if (parsed.password) setLoginPassword(parsed.password);
        setRememberCredentials(true);
      }
    } catch {
      // Ignore parse errors
    }
  }, []);

  // Header scroll state
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Sync motion pause attribute on <html>
  useEffect(() => {
    if (motionPaused) {
      document.documentElement.setAttribute("data-motion", "paused");
    } else {
      document.documentElement.removeAttribute("data-motion");
    }
  }, [motionPaused]);

  // Auto-advance Hero Scene every 6.5s unless paused
  useEffect(() => {
    if (motionPaused) return;
    const timer = setInterval(() => {
      setHeroScene((prev) => (prev + 1) % HERO_SCENES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [motionPaused]);

  // Keyboard navigation & modal dismissal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowLoginModal(false);
        setShowForgotPasswordModal(false);
        setShowCreateCondoModal(false);
        setShowResidentRegisterModal(false);
        setMobileMenuOpen(false);
        setOpenMegaMenu(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Real-time countdown timer for the 15-minute password recovery token
  useEffect(() => {
    if (!showForgotPasswordModal || recoveryStep !== "code" || !recoveryExpiresAt) {
      return;
    }

    const updateRemaining = () => {
      const diff = Math.max(0, Math.ceil((recoveryExpiresAt - Date.now()) / 1000));
      setRecoveryRemainingSeconds(diff);
    };

    updateRemaining();
    const interval = setInterval(updateRemaining, 1000);
    return () => clearInterval(interval);
  }, [showForgotPasswordModal, recoveryStep, recoveryExpiresAt]);

  const formatCountdown = (totalSeconds: number) => {
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const secs = String(totalSeconds % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const scrollToEncargo = () => {
    setOpenMegaMenu(null);
    setMobileMenuOpen(false);
    const el = document.getElementById("encargo");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  // Encargo submit handler
  const handleEncargoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEncargoSubmitting(true);
    setTimeout(() => {
      setEncargoSubmitting(false);
      setEncargoSuccess(
        `Demo y despliegue agendado con éxito para "${
          encargoForm.condoName || "la propiedad"
        }". Referencia RM-${Math.floor(
          100000 + Math.random() * 900000
        )}. Un especialista de implementación se comunicará a ${
          encargoForm.adminEmail
        } en menos de 24 horas.`
      );
    }, 800);
  };

  // Handler: Search Condo for Resident Registration
  const handleSearchResidentCondo = async (query: string) => {
    setResidentSearchCondoQuery(query);
    if (!query || query.trim().length < 2) {
      setResidentCondoResults([]);
      return;
    }
    setIsSearchingResidentCondo(true);
    try {
      const apiBase = getApiBaseUrl();
      const res = await fetch(`${apiBase}/condominiums/public?search=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        setResidentCondoResults(Array.isArray(data) ? data : data.data || []);
      }
    } catch {
      // Graceful fallback
    } finally {
      setIsSearchingResidentCondo(false);
    }
  };

  // Handler: Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const apiBase = getApiBaseUrl();
      const res = await fetch(`${apiBase}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Credenciales incorrectas");
      }
      if (rememberCredentials) {
        localStorage.setItem(
          "sgc_saved_credentials",
          JSON.stringify({ email: loginEmail, password: loginPassword })
        );
      } else {
        localStorage.removeItem("sgc_saved_credentials");
      }
      setAuthToken(data.tokens?.accessToken || null);
      setCurrentUser(data.user || null);
      setCurrentTenant(data.tenant || null);
      window.location.href = "/dashboard";
    } catch (err: any) {
      setLoginError(err.message || "Error al iniciar sesión");
    } finally {
      setLoginLoading(false);
    }
  };

  // Handler: Request 8-character password recovery code (15 min validity)
  const handleRequestPasswordRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);
    setRecoverySuccess(null);
    setRecoveryLoading(true);
    try {
      const apiBase = getApiBaseUrl();
      const cleanEmail = recoveryEmail.trim().toLowerCase();
      const res = await fetch(`${apiBase}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "No se pudo enviar el código de recuperación");
      }
      const ttlSeconds = data.expiresInSeconds || 15 * 60;
      const targetExpiresAt = data.expiresAt
        ? new Date(data.expiresAt).getTime()
        : Date.now() + ttlSeconds * 1000;
      setRecoveryExpiresAt(targetExpiresAt);
      setRecoveryRemainingSeconds(ttlSeconds);
      setRecoveryCode("");
      setRecoveryStep("code");
      setRecoverySuccess(
        data.message || "Hemos enviado un código de 8 caracteres a tu correo electrónico."
      );
    } catch (err: any) {
      setRecoveryError(err.message || "Error al solicitar recuperación de contraseña");
    } finally {
      setRecoveryLoading(false);
    }
  };

  // Handler: Resend 8-character password recovery code & reset 15-min countdown
  const handleResendRecoveryCode = async () => {
    setRecoveryError(null);
    setRecoverySuccess(null);
    setRecoveryResending(true);
    try {
      const apiBase = getApiBaseUrl();
      const cleanEmail = recoveryEmail.trim().toLowerCase();
      const res = await fetch(`${apiBase}/auth/resend-reset-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "No se pudo reenviar el código");
      }
      const ttlSeconds = data.expiresInSeconds || 15 * 60;
      const targetExpiresAt = data.expiresAt
        ? new Date(data.expiresAt).getTime()
        : Date.now() + ttlSeconds * 1000;
      setRecoveryExpiresAt(targetExpiresAt);
      setRecoveryRemainingSeconds(ttlSeconds);
      setRecoveryCode("");
      setRecoverySuccess(
        "Se ha reenviado un nuevo código de 8 caracteres a tu correo. El contador de 15 minutos se ha reiniciado."
      );
    } catch (err: any) {
      setRecoveryError(err.message || "Error al reenviar el código de recuperación");
    } finally {
      setRecoveryResending(false);
    }
  };

  // Handler: Submit 8-character code and new password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);
    setRecoverySuccess(null);

    if (recoveryRemainingSeconds <= 0) {
      setRecoveryError(
        "El código ha expirado (tiempo límite de 15 minutos agotado). Por favor, haz clic en 'Reenviar código' para generar uno nuevo."
      );
      return;
    }

    const cleanCode = recoveryCode.trim().toUpperCase();
    if (cleanCode.length !== 8) {
      setRecoveryError(
        "Debes introducir el código completo de 8 caracteres enviado a tu correo."
      );
      return;
    }

    if (recoveryNewPassword.length < 8) {
      setRecoveryError("La nueva contraseña debe tener al menos 8 caracteres.");
      return;
    }

    if (recoveryNewPassword !== recoveryConfirmPassword) {
      setRecoveryError("Las contraseñas no coinciden.");
      return;
    }

    setRecoveryLoading(true);
    try {
      const apiBase = getApiBaseUrl();
      const res = await fetch(`${apiBase}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: recoveryEmail.trim().toLowerCase(),
          code: cleanCode,
          newPassword: recoveryNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Error al restablecer la contraseña");
      }
      setRecoverySuccess(
        data.message || "Contraseña actualizada exitosamente. Redirigiendo al inicio de sesión..."
      );
      setTimeout(() => {
        const updatedEmail = recoveryEmail.trim().toLowerCase();
        if (rememberCredentials) {
          localStorage.setItem(
            "sgc_saved_credentials",
            JSON.stringify({ email: updatedEmail, password: recoveryNewPassword })
          );
        }
        setShowForgotPasswordModal(false);
        setLoginEmail(updatedEmail);
        setLoginPassword(rememberCredentials ? recoveryNewPassword : "");
        setRecoveryStep("email");
        setRecoveryCode("");
        setRecoveryNewPassword("");
        setRecoveryConfirmPassword("");
        setRecoverySuccess(null);
        setRecoveryError(null);
        setShowLoginModal(true);
      }, 1600);
    } catch (err: any) {
      setRecoveryError(err.message || "Error al restablecer la contraseña");
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleCodeCharChange = (index: number, value: string) => {
    const cleanChar = value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(-1);
    const chars = Array.from({ length: 8 }, (_, i) => recoveryCode[i] || "");
    chars[index] = cleanChar;
    const nextCode = chars.join("");
    setRecoveryCode(nextCode);

    if (cleanChar && index < 7) {
      codeInputsRef.current[index + 1]?.focus();
    }
  };

  const handleCodeKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      const chars = Array.from({ length: 8 }, (_, i) => recoveryCode[i] || "");
      if (!chars[index] && index > 0) {
        chars[index - 1] = "";
        setRecoveryCode(chars.join(""));
        codeInputsRef.current[index - 1]?.focus();
        e.preventDefault();
      } else {
        chars[index] = "";
        setRecoveryCode(chars.join(""));
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      codeInputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 7) {
      codeInputsRef.current[index + 1]?.focus();
    }
  };

  const handleCodePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase()
      .slice(0, 8);
    if (pasted) {
      setRecoveryCode(pasted);
      const focusIdx = Math.min(pasted.length, 7);
      codeInputsRef.current[focusIdx]?.focus();
    }
  };

  // Handler: Create Admin & Optional Condo
  const handleCreateCondo = async (e: React.FormEvent) => {
    e.preventDefault();
    setCondoError(null);
    setCondoSuccess(null);
    setCondoLoading(true);
    try {
      const apiBase = getApiBaseUrl();
      const hasCondo = includeCondo && Boolean(condoName.trim());
      const payload: any = {
        adminEmail,
        adminPassword,
        adminFullName,
        adminPhone: adminPhone || undefined,
        tenantName: adminTenantName || undefined,
        createCondo: hasCondo,
      };

      if (hasCondo) {
        payload.condoName = condoName.trim();
        payload.condoCode = condoCode.trim() || generateCondominiumCode(condoName);
        payload.condoType = condoType;
        payload.condoAddress = condoAddress.trim();
        payload.baseCurrency = condoCurrency;
      }

      const res = await fetch(`${apiBase}/auth/register-condominium`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Error al registrar");
      }
      if (data.tokens?.accessToken) {
        setAuthToken(data.tokens.accessToken);
        setCurrentUser(data.user);
        setCurrentTenant(data.tenant || null);
      }
      if (hasCondo) {
        setCondoSuccess(
          `Administrador y Condominio "${condoName}" registrados con éxito. Redirigiendo al panel...`
        );
      } else {
        setCondoSuccess("Cuenta de Administrador registrada con éxito. Redirigiendo a tu panel...");
      }
      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 1400);
    } catch (err: any) {
      setCondoError(err.message || "Error al registrar");
    } finally {
      setCondoLoading(false);
    }
  };

  // Handler: Register Resident
  const handleRegisterResident = async (e: React.FormEvent) => {
    e.preventDefault();
    setResidentError(null);
    setResidentSuccess(null);
    if (residentPassword !== residentConfirmPassword) {
      setResidentError("Las contraseñas no coinciden");
      return;
    }
    setResidentLoading(true);
    try {
      const apiBase = getApiBaseUrl();
      const body: any = {
        fullName: residentFullName,
        documentType: residentDocumentType,
        documentNumber: residentDocumentNumber,
        email: residentEmail,
        phone: residentPhone || undefined,
        password: residentPassword,
      };
      if (selectedResidentCondo) {
        body.condominiumId = selectedResidentCondo.id;
        body.unitCode = residentUnitCode || undefined;
      }
      const res = await fetch(`${apiBase}/auth/register-resident`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Error en el registro");
      }
      setResidentSuccess("Registro completado. Ahora puedes iniciar sesión.");
      setTimeout(() => {
        setShowResidentRegisterModal(false);
        setShowLoginModal(true);
      }, 1500);
    } catch (err: any) {
      setResidentError(err.message || "Error al registrar residente");
    } finally {
      setResidentLoading(false);
    }
  };

  const activeSceneData = HERO_SCENES[heroScene];

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden transition-colors duration-300 ${
        darkMode ? "bg-[#121215] text-white" : "bg-white text-[#121215]"
      }`}
    >
      {/* =========================================================================
          HABITANTO-INSPIRED FIXED GLASSMORPHIC HEADER & MEGA MENU
          ========================================================================= */}
      <header
        role="banner"
        onMouseLeave={() => setOpenMegaMenu(null)}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled || mobileMenuOpen || openMegaMenu
            ? "bg-[#121215]/95 backdrop-blur-xl border-b border-white/10 py-3.5 shadow-lg"
            : "bg-gradient-to-b from-[#121215]/80 to-transparent py-5"
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link
            href="#inicio"
            className="flex items-center gap-3 group shrink-0"
            aria-label="ResidManager — Inicio"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C9A227] to-[#D4AF37] flex items-center justify-center text-white shadow-[0_8px_20px_-4px_rgba(201, 162, 39,0.65)] group-hover:scale-105 transition-transform">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-heading text-lg font-extrabold tracking-[-0.03em] text-white leading-none">
                ResidManager
              </span>
              <span className="text-[10px] font-heading font-bold tracking-[0.18em] uppercase text-[#E5C158] mt-0.5">
                PROPTECH CLOUD + IA
              </span>
            </div>
          </Link>

          {/* Desktop Navigation with Mega-Menus */}
          <nav
            aria-label="Principal"
            className="hidden xl:flex items-center gap-1 text-sm font-semibold text-[#E7E8EB]"
          >
            {/* Mega-menu trigger: Funcionalidades */}
            <div className="relative" onMouseEnter={() => setOpenMegaMenu("func")}>
              <button
                type="button"
                onClick={() => setOpenMegaMenu(openMegaMenu === "func" ? null : "func")}
                aria-expanded={openMegaMenu === "func"}
                className={`px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 transition-colors ${
                  openMegaMenu === "func" ? "bg-white/10 text-white" : "hover:text-white"
                }`}
              >
                <span>Funcionalidades</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    openMegaMenu === "func" ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {/* Mega-menu trigger: IA & Finanzas */}
            <div className="relative" onMouseEnter={() => setOpenMegaMenu("ia")}>
              <button
                type="button"
                onClick={() => setOpenMegaMenu(openMegaMenu === "ia" ? null : "ia")}
                aria-expanded={openMegaMenu === "ia"}
                className={`px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 transition-colors ${
                  openMegaMenu === "ia" ? "bg-white/10 text-white" : "hover:text-white"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E5C158]" />
                <span>Copilot IA</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    openMegaMenu === "ia" ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            <a
              href="#ecosistema"
              onMouseEnter={() => setOpenMegaMenu(null)}
              className="px-4 py-2.5 rounded-xl hover:bg-white/10 hover:text-white transition-colors"
            >
              Ecosistema
            </a>
            <a
              href="#perfiles"
              onMouseEnter={() => setOpenMegaMenu(null)}
              className="px-4 py-2.5 rounded-xl hover:bg-white/10 hover:text-white transition-colors"
            >
              Perfiles
            </a>
            <a
              href="#modulos"
              onMouseEnter={() => setOpenMegaMenu(null)}
              className="px-4 py-2.5 rounded-xl hover:bg-white/10 hover:text-white transition-colors"
            >
              Módulos
            </a>
            <a
              href="#precios"
              onMouseEnter={() => setOpenMegaMenu(null)}
              className="px-4 py-2.5 rounded-xl hover:bg-white/10 hover:text-white transition-colors"
            >
              Precios
            </a>
          </nav>

          {/* Header Actions & Theme Pill */}
          <div className="hidden md:flex items-center gap-3">
            {/* Theme Toggle Pill (Habitanto .prefs style) */}
            <div className="flex items-center bg-white/10 border border-white/20 rounded-full p-1">
              <button
                type="button"
                onClick={() => setDarkMode(false)}
                aria-label="Modo claro"
                title="Modo claro"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  !darkMode ? "bg-[#C9A227] text-white" : "text-white/70 hover:text-white"
                }`}
              >
                <Sun className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDarkMode(true)}
                aria-label="Modo oscuro"
                title="Modo oscuro"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  darkMode ? "bg-[#C9A227] text-white" : "text-white/70 hover:text-white"
                }`}
              >
                <Moon className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowLoginModal(true)}
              className="px-4 py-2.5 text-sm font-semibold text-white hover:text-[#F0D47A] transition-colors flex items-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>Iniciar sesión</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCreateCondoModal(true)}
              className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-white font-heading text-xs font-bold tracking-wide transition-colors"
            >
              Crear Condominio
            </button>

            <button
              type="button"
              onClick={scrollToEncargo}
              className="px-5 py-2.5 rounded-full bg-white text-[#121215] hover:bg-[#E5C158] hover:text-[#121215] font-heading text-sm font-extrabold transition-all shadow-md"
            >
              Agendar demo gratis
            </button>
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLoginModal(true)}
              className="px-3.5 py-2 rounded-full bg-white/10 border border-white/25 text-xs font-heading font-bold text-white"
            >
              Acceso
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={mobileMenuOpen}
              className="w-11 h-11 rounded-full bg-white/10 border border-white/30 flex items-center justify-center text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Desktop Mega Menu Dropdown (Habitanto .mega style) */}
        {openMegaMenu && (
          <div className="hidden xl:block max-w-[1360px] mx-auto mt-3 px-8">
            <div className="rounded-[32px] bg-[#121215]/98 backdrop-blur-2xl border border-white/15 p-4 grid grid-cols-12 gap-4 shadow-beautiful-lg text-white animate-in fade-in duration-200">
              <div className="col-span-8 grid grid-cols-2 gap-2 p-2">
                {(openMegaMenu === "func"
                  ? [
                      {
                        num: "01",
                        title: "Para el Administrador",
                        desc: "Cobranza bimoneda, conciliación bancaria automática y multi-condominio.",
                        href: "#perfiles",
                      },
                      {
                        num: "02",
                        title: "Para la Junta Directiva",
                        desc: "Reportes auditables 24/7, ejecución presupuestaria y votaciones digitales.",
                        href: "#perfiles",
                      },
                      {
                        num: "03",
                        title: "Para Residentes y Propietarios",
                        desc: "Pago de alícuotas, reservación de áreas comunes e invitaciones con lector facial.",
                        href: "#perfiles",
                      },
                      {
                        num: "04",
                        title: "Para Seguridad y Garita",
                        desc: "Lector facial, registro de encomiendas con foto y rondas de guardia.",
                        href: "#modulos",
                      },
                    ]
                  : [
                      {
                        num: "IA",
                        title: "Copilot IA Financiero",
                        desc: "Asistente inteligente para detectar morosidad y conciliar pagos al instante.",
                        href: "#plataforma",
                      },
                      {
                        num: "02",
                        title: "Motor Contable Bimoneda",
                        desc: "Presupuestos en USD y moneda local con sincronización de tasa oficial.",
                        href: "#modulos",
                      },
                      {
                        num: "03",
                        title: "Comunicación Institucional",
                        desc: "Avisos oficiales con confirmación de lectura real y asambleas virtuales.",
                        href: "#modulos",
                      },
                      {
                        num: "04",
                        title: "Seguridad PostgreSQL RLS",
                        desc: "Aislamiento criptográfico total entre cada condominio administrado.",
                        href: "#precios",
                      },
                    ]
                ).map((item) => (
                  <a
                    key={item.title}
                    href={item.href}
                    onClick={() => setOpenMegaMenu(null)}
                    className="flex items-start gap-4 p-4 rounded-2xl hover:bg-white/10 transition-colors"
                  >
                    <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#C9A227] to-[#E5C158] flex items-center justify-center font-heading text-xs font-extrabold shrink-0">
                      {item.num}
                    </span>
                    <div>
                      <div className="font-heading text-base font-bold text-white">
                        {item.title}
                      </div>
                      <div className="text-xs text-[#9EA7B4] mt-1 leading-relaxed">
                        {item.desc}
                      </div>
                    </div>
                  </a>
                ))}
              </div>

              {/* Right Featured Card inside Mega Menu */}
              <div className="col-span-4 relative rounded-3xl overflow-hidden min-h-[240px] flex flex-col justify-end p-6">
                <img
                  src="/assets/building-hero.jpg"
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: "linear-gradient(180deg, rgba(201, 162, 39,0.25), rgba(18, 18, 21,0.94))",
                  }}
                />
                <div className="relative z-10 space-y-2">
                  <span className="font-heading text-[11px] font-bold tracking-widest uppercase text-[#F0D47A]">
                    PLATAFORMA EN VIVO
                  </span>
                  <div className="font-heading text-xl font-extrabold leading-tight">
                    Prueba ResidManager en tu comunidad hoy mismo.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMegaMenu(null);
                      setShowCreateCondoModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-[#E5C158] hover:text-white pt-1"
                  >
                    <span>Registrar Condominio →</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Full-Screen Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 top-[68px] z-50 bg-gradient-to-b from-[#121215] to-[#1A1A1F] p-6 flex flex-col justify-between overflow-y-auto text-white">
            <nav className="flex flex-col space-y-2">
              {[
                { label: "Inicio", href: "#inicio" },
                { label: "Alcance Regional", href: "#alcance" },
                { label: "Ecosistema Conectado", href: "#ecosistema" },
                { label: "La Plataforma 3D", href: "#plataforma" },
                { label: "Perfiles de Usuario", href: "#perfiles" },
                { label: "Módulos con IA", href: "#modulos" },
                { label: "Planes y Precios", href: "#precios" },
                { label: "Agendar Demo", href: "#encargo" },
              ].map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-heading text-2xl font-extrabold tracking-tight py-3 border-b border-white/10 hover:text-[#E5C158]"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="space-y-3 pt-6">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowCreateCondoModal(true);
                }}
                className="w-full py-3.5 rounded-full bg-[#C9A227] text-white font-heading text-sm font-extrabold"
              >
                Crear Cuenta de Administrador
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowResidentRegisterModal(true);
                }}
                className="w-full py-3.5 rounded-full bg-white/10 border border-white/25 text-white font-heading text-sm font-bold"
              >
                Soy Residente / Propietario
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="main">
        {/* =========================================================================
            HERO SECTION: MULTI-SCENE INTERACTIVE STAGE (Inspirado en #inicio de Habitanto)
            ========================================================================= */}
        <section
          id="inicio"
          aria-label="ResidManager, plataforma de administración de condominios con IA"
          className="relative min-h-[100svh] bg-[#121215] text-white flex items-center overflow-hidden pt-28 pb-28 sm:pt-32 sm:pb-32"
        >
          {/* Architectural Video & High-Res Poster */}
          <div className="absolute inset-0 z-0 overflow-hidden bg-[#121215]">
            <img
              src="/assets/building-hero.jpg"
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-75"
            />
            {!motionPaused && (
              <video
                src="/assets/building-loop.mp4"
                poster="/assets/building-hero.jpg"
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 w-full h-full object-cover opacity-65"
              />
            )}
            {/* Habitanto-style Multi-Layer Directional Scrim */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(18, 18, 21,0.55) 0%, rgba(18, 18, 21,0.18) 28%, rgba(18, 18, 21,0.45) 72%, #121215 100%), linear-gradient(90deg, rgba(18, 18, 21,0.88) 0%, rgba(18, 18, 21,0.52) 55%, rgba(18, 18, 21,0.2) 85%)",
              }}
              aria-hidden="true"
            />
          </div>

          {/* Hero Main Grid */}
          <div className="relative z-10 w-full max-w-[1400px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-7 space-y-7">
              {/* Eyebrow */}
              <div className="inline-flex items-center gap-3 font-heading text-xs font-bold tracking-[0.16em] uppercase text-[#F0D47A]">
                <span className="w-7 h-[2px] bg-[#E5C158]" />
                <span>{activeSceneData.eyebrow}</span>
              </div>

              {/* Monumental Two-Line Headline */}
              <h1 className="font-heading font-extrabold tracking-[-0.05em] leading-[0.95] text-white">
                <span className="block text-4xl sm:text-6xl lg:text-[4.65rem] pb-1">
                  {activeSceneData.titleLine1}
                </span>
                <span className="block text-3xl sm:text-5xl lg:text-[3.4rem] leading-[1.05] pb-2 bg-gradient-to-r from-[#F0D47A] via-white to-[#D4AF37] bg-clip-text text-transparent">
                  {activeSceneData.titleLine2}
                </span>
              </h1>

              {/* Lead Paragraph */}
              <p className="text-base sm:text-xl text-[#E4E4E7] max-w-xl leading-relaxed font-normal">
                {activeSceneData.lead}
              </p>

              {/* Primary & Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={scrollToEncargo}
                  className="px-8 py-4 sm:py-5 rounded-full bg-[#C9A227] hover:bg-[#D4AF37] text-white font-heading text-base sm:text-lg font-extrabold transition-all shadow-[0_25px_50px_-12px_rgba(0,0,0,0.45)] cursor-pointer"
                >
                  Agendar demo gratis
                </button>

                <button
                  type="button"
                  onClick={() => setShowCreateCondoModal(true)}
                  className="px-7 py-4 sm:py-5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/25 text-white font-heading text-sm sm:text-base font-bold inline-flex items-center gap-2 transition-all cursor-pointer"
                >
                  <span>Crear Condominio ahora</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Access Links for Existing Users / Residents */}
              <div className="pt-2 flex flex-wrap items-center gap-6 text-xs sm:text-sm text-[#D4D4D8]">
                <button
                  type="button"
                  onClick={() => setShowLoginModal(true)}
                  className="hover:text-white underline underline-offset-4 font-semibold flex items-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#E5C158]" />
                  <span>Ya tengo cuenta · Iniciar sesión</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowResidentRegisterModal(true)}
                  className="hover:text-white underline underline-offset-4 font-semibold flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[#3FC07A]" />
                  <span>Soy Residente · Vincular mi unidad</span>
                </button>
              </div>
            </div>

            {/* Right Interactive Live Glass Card Column (Habitanto .hc stage) */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                {/* Floating Toast Top-Right */}
                <div className="hidden sm:flex items-center gap-2.5 bg-white text-[#121215] rounded-full py-2.5 pl-2.5 pr-4 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.4)] absolute -top-5 -right-3 z-20 animate-hb-float">
                  <span className="w-7 h-7 rounded-full bg-[#C9A227] text-white font-heading text-xs font-extrabold grid place-items-center">
                    ✓
                  </span>
                  <div className="text-left leading-tight">
                    <div className="font-heading text-xs font-extrabold text-[#121215]">
                      Ingreso facial autorizado
                    </div>
                    <div className="text-[11px] text-[#5B636D]">Torre A · Apto 101</div>
                  </div>
                </div>

                {/* Main Frosted Glass Stage */}
                <div className="hb-glass-dark hb-border-gradient rounded-[32px] p-6 sm:p-8 text-white relative overflow-hidden">
                  {/* Ambient Top Glow */}
                  <div
                    className="pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full blur-3xl opacity-35"
                    style={{ background: "#C9A227" }}
                  />

                  {/* Stage Header */}
                  <div className="relative z-10 flex items-center justify-between pb-5 border-b border-white/15">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#C9A227] flex items-center justify-center font-heading font-extrabold text-xs">
                        RM
                      </div>
                      <span className="font-heading text-sm font-extrabold tracking-tight">
                        ResidManager OS
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3FC07A]/20 border border-[#3FC07A]/40 text-[11px] font-heading font-bold text-[#3FC07A]">
                      <span className="w-2 h-2 rounded-full bg-[#3FC07A] animate-pulse" />
                      EN VIVO
                    </span>
                  </div>

                  {/* Scene 0 Panel: Copilot IA & Recaudación */}
                  {heroScene === 0 && (
                    <div className="relative z-10 pt-5 space-y-5 animate-in fade-in duration-300">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 font-heading text-sm font-bold text-[#F0D47A]">
                          <Sparkles className="w-4 h-4 text-[#E5C158]" />
                          Copilot IA Financiero
                        </span>
                        <span className="text-xs text-[#9EA7B4]">Integrado en tu panel</span>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 text-xs sm:text-sm font-medium text-white">
                        “¿Cuánto recaudamos este mes y qué unidades están pendientes por conciliar?”
                      </div>

                      <div className="p-4 rounded-2xl bg-[#0D0D10]/90 border border-[#E5C158]/25 space-y-4">
                        <p className="text-xs sm:text-sm text-[#E4E4E7] leading-relaxed">
                          Recaudaste <b className="text-white">$48,230.00</b>, un{" "}
                          <b className="text-[#3FC07A]">14% más</b> que el mes pasado. Quedan{" "}
                          <b className="text-white">3 unidades en mora</b>.
                        </p>

                        {/* 12 Mini Bars */}
                        <div className="h-20 flex items-end gap-1.5 pt-2">
                          {[38, 62, 55, 62, 46, 56, 59, 82, 82, 87, 81, 94].map((h, i) => (
                            <div
                              key={i}
                              className={`flex-1 rounded-t ${
                                i >= 8
                                  ? "bg-gradient-to-t from-[#C9A227] to-[#E5C158]"
                                  : "bg-white/20"
                              }`}
                              style={{ height: `${h}%` }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={scrollToEncargo}
                          className="px-4 py-2 rounded-full bg-[#C9A227] text-white font-heading text-xs font-bold"
                        >
                          Enviar recordatorio IA
                        </button>
                        <button
                          type="button"
                          onClick={() => setHeroScene(1)}
                          className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white font-heading text-xs font-semibold"
                        >
                          Ver pagos en línea →
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Scene 1 Panel: Pagos & Conciliación */}
                  {heroScene === 1 && (
                    <div className="relative z-10 pt-5 space-y-4 animate-in fade-in duration-300">
                      <div
                        className="rounded-2xl p-5 border border-white/25 space-y-6 shadow-lg"
                        style={{
                          background: "linear-gradient(135deg, #C9A227 0%, #1A1A1F 100%)",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-heading text-xs font-extrabold tracking-wider uppercase">
                            RESIDMANAGER PAY
                          </span>
                          <span className="text-[11px] font-bold text-[#F0D47A]">
                            USD / PAGO MÓVIL / TARJETA
                          </span>
                        </div>
                        <div className="w-10 h-7 rounded-md bg-gradient-to-br from-[#F5B942] to-[#D97706] opacity-90" />
                        <div className="flex items-center justify-between font-mono text-sm">
                          <span>•••• •••• •••• 4821</span>
                          <span>09/29</span>
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-[#3FC07A]/15 border border-[#3FC07A]/35 flex items-center gap-3.5">
                        <span className="w-8 h-8 rounded-full bg-[#3FC07A] text-[#121215] font-extrabold grid place-items-center shrink-0">
                          ✓
                        </span>
                        <div>
                          <div className="font-heading text-sm font-extrabold text-white">
                            Alícuota pagada · $85.00
                          </div>
                          <div className="text-xs text-[#E4E4E7]">
                            Torre B · Apto 304 · Recibo #10942 emitido
                          </div>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-white">Conciliado automáticamente</div>
                          <div className="text-[#F0D47A]">Sin hojas de cálculo ni demoras</div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-white/15 font-bold text-[#E5C158]">
                          Listo
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Scene 2 Panel: Guardianía y Lector Facial */}
                  {heroScene === 2 && (
                    <div className="relative z-10 pt-5 space-y-4 animate-in fade-in duration-300">
                      <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#0D0D10]/90 border border-[#E5C158]/30">
                        <div className="relative w-16 h-16 rounded-xl bg-white p-2 flex items-center justify-center shrink-0 overflow-hidden">
                          <ScanFace className="w-12 h-12 text-[#121215]" />
                          <div className="absolute left-0 right-0 h-0.5 bg-[#C9A227] shadow-[0_0_8px_#C9A227] animate-hb-scan" />
                        </div>
                        <div>
                          <span className="text-xs text-[#F0D47A] block">Escaneando rostro…</span>
                          <span className="font-heading text-base font-extrabold text-[#3FC07A] block">
                            Ingreso autorizado ✓
                          </span>
                          <span className="text-xs text-[#E4E4E7]">
                            Torre A · Apto 101 · 17:42
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <span className="font-heading text-[11px] font-bold tracking-widest uppercase text-[#F0D47A]">
                          BITÁCORA DEL TURNO EN GARITA
                        </span>
                        {[
                          {
                            badge: "✓",
                            color: "#C9A227",
                            title: "Visita registrada con lector facial",
                            sub: "Juan Pérez · Torre C 208",
                            time: "17:42",
                          },
                          {
                            badge: "📦",
                            color: "#F5B942",
                            title: "Encomienda con fotografía",
                            sub: "Torre B · Apto 110",
                            time: "16:15",
                          },
                          {
                            badge: "🛡️",
                            color: "#3FC07A",
                            title: "Ronda perimetral completada",
                            sub: "6 de 6 puntos verificados",
                            time: "15:00",
                          },
                        ].map((row) => (
                          <div
                            key={row.title}
                            className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className="w-7 h-7 rounded-lg grid place-items-center font-bold text-white shrink-0"
                                style={{ background: row.color }}
                              >
                                {row.badge}
                              </span>
                              <div>
                                <div className="font-bold text-white">{row.title}</div>
                                <div className="text-[#9EA7B4]">{row.sub}</div>
                              </div>
                            </div>
                            <span className="font-mono text-[#F0D47A]">{row.time}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Scene 3 Panel: Junta Directiva */}
                  {heroScene === 3 && (
                    <div className="relative z-10 pt-5 space-y-5 animate-in fade-in duration-300">
                      <div>
                        <span className="text-xs text-[#F0D47A] block">
                          Saldo disponible en bancos · Auditado
                        </span>
                        <div className="flex items-baseline justify-between mt-1">
                          <span className="font-heading text-3xl font-extrabold text-white">
                            $16,360.00
                          </span>
                          <span className="px-2.5 py-1 rounded-full bg-[#3FC07A]/20 text-[#3FC07A] text-xs font-bold">
                            Morosidad −34%
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3 text-xs">
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span className="text-[#E4E4E7]">Ingresos del mes</span>
                            <b className="text-white">$48,230.00</b>
                          </div>
                          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                            <div className="h-full w-full bg-[#E5C158] rounded-full" />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span className="text-[#E4E4E7]">Egresos soportados con factura</span>
                            <b className="text-white">$31,870.00</b>
                          </div>
                          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                            <div className="h-full w-[66%] bg-[#C9A227] rounded-full" />
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/15 space-y-2">
                        <span className="font-heading text-[11px] font-bold tracking-widest uppercase text-[#F0D47A]">
                          VOTACIÓN DIGITAL EN CURSO
                        </span>
                        <div className="font-heading text-sm font-bold text-white">
                          Modernización de ascensores y pintura 2026
                        </div>
                        <div className="w-full h-7 rounded-lg bg-white/10 overflow-hidden p-0.5">
                          <div className="h-full w-[78%] rounded-md bg-gradient-to-r from-[#C9A227] to-[#E5C158] flex items-center pl-3 text-xs font-bold text-white">
                            78% A favor
                          </div>
                        </div>
                        <span className="text-[11px] text-[#9EA7B4] block">
                          94 de 120 unidades votaron · Ponderado por alícuota
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Floating Conic Ring Bottom-Right (Habitanto .hc__ring style) */}
                <div
                  className="hidden sm:flex w-28 h-28 rounded-full p-2 absolute -bottom-10 right-6 z-20 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.45)] animate-hb-float-delayed"
                  style={{
                    background: "conic-gradient(#3FC07A 0 72%, rgba(255,255,255,0.2) 0)",
                  }}
                >
                  <div className="w-full h-full rounded-full bg-white flex flex-col items-center justify-center text-center">
                    <span className="font-heading text-2xl font-extrabold tracking-tight text-[#138A5E] leading-none">
                      −34%
                    </span>
                    <span className="text-[11px] font-bold text-[#5B636D] mt-0.5">morosidad</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Hero Controls Bar: City Badge + Scene Dots + Motion Toggle */}
          <div className="absolute bottom-6 left-0 right-0 z-20 max-w-[1400px] mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-4">
            {/* Live Location Pill */}
            <div className="hidden md:flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#121215]/85 backdrop-blur-md border border-white/20 text-xs">
              <span className="w-2 h-2 rounded-full bg-[#3FC07A] animate-pulse" />
              <div>
                <span className="font-heading text-[10px] font-bold tracking-widest uppercase text-[#F0D47A] block">
                  OPERACIÓN EN TIEMPO REAL
                </span>
                <span className="font-heading font-bold text-white">{activeSceneData.city}</span>
              </div>
            </div>

            {/* Scene Navigation Arrows & Progress Bars */}
            <div
              className="flex items-center gap-3 mx-auto md:mx-0"
              role="group"
              aria-label="Escenas principales"
            >
              <button
                type="button"
                onClick={() =>
                  setHeroScene((prev) => (prev - 1 + HERO_SCENES.length) % HERO_SCENES.length)
                }
                aria-label="Escena anterior"
                className="w-10 h-10 rounded-full bg-[#121215]/80 hover:bg-white/20 border border-white/25 flex items-center justify-center text-white transition-colors"
              >
                ←
              </button>

              <div className="flex items-center gap-2">
                {HERO_SCENES.map((sc, idx) => {
                  const isCurrent = heroScene === idx;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setHeroScene(idx)}
                      aria-label={sc.label}
                      aria-current={isCurrent ? "true" : undefined}
                      className="group flex items-center gap-2 px-3 py-2 rounded-full bg-[#121215]/80 border border-white/20 hover:border-white/40 transition-all"
                    >
                      <span className="text-xs font-heading font-bold text-white hidden sm:inline">
                        {sc.label}
                      </span>
                      <span className="w-8 sm:w-12 h-1.5 rounded-full bg-white/20 overflow-hidden block">
                        <span
                          className={`block h-full rounded-full transition-all duration-500 ${
                            isCurrent ? "w-full bg-[#E5C158]" : "w-0 bg-transparent"
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setHeroScene((prev) => (prev + 1) % HERO_SCENES.length)}
                aria-label="Siguiente escena"
                className="w-10 h-10 rounded-full bg-[#121215]/80 hover:bg-white/20 border border-white/25 flex items-center justify-center text-white transition-colors"
              >
                →
              </button>
            </div>

            {/* Motion Pause Button (Habitanto .hero__motion style) */}
            <button
              type="button"
              onClick={() => setMotionPaused(!motionPaused)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#121215]/80 hover:bg-white/15 border border-white/25 text-xs font-semibold text-white transition-colors"
            >
              {motionPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {motionPaused ? "Reanudar animaciones" : "Pausar animaciones"}
              </span>
            </button>
          </div>
        </section>

        {/* =========================================================================
            ALL HABITANTO-INSPIRED SECTIONS
            ========================================================================= */}
        <AlcanceSection darkMode={darkMode} />

        <EcosistemaSection />

        <Platform3DShowcase darkMode={darkMode} />

        <ProfilesAccordionSection
          onOpenCreateCondo={() => setShowCreateCondoModal(true)}
          onOpenResidentRegister={() => setShowResidentRegisterModal(true)}
          onScrollToEncargo={scrollToEncargo}
          darkMode={darkMode}
        />

        <ModulosSyncedSection darkMode={darkMode} />

        <DayTimelineSection onScrollToEncargo={scrollToEncargo} />

        <TestimonialsStackSection darkMode={darkMode} />

        <PricingAndFaqSection
          onOpenCreateCondo={() => setShowCreateCondoModal(true)}
          onScrollToEncargo={scrollToEncargo}
          darkMode={darkMode}
        />

        {/* =========================================================================
            ¿ERES RESIDENTE? BANNER (Inspirado en #residentes de Habitanto)
            ========================================================================= */}
        <section
          id="residentes"
          aria-labelledby="res-title"
          className={`py-16 sm:py-24 transition-colors duration-300 ${
            darkMode ? "bg-[#0D0D10]" : "bg-white"
          }`}
        >
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8">
            <div className="relative rounded-[36px] overflow-hidden min-h-[380px] p-8 sm:p-14 flex items-center shadow-beautiful-lg">
              <img
                src="/sequence/frame_0150.webp"
                alt="Edificio residencial moderno"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(90deg, rgba(18, 18, 21,0.94) 0%, rgba(26, 26, 31,0.82) 55%, rgba(18, 18, 21,0.35) 100%)",
                }}
              />
              <div className="relative z-10 max-w-xl space-y-5 text-white">
                <span className="font-heading text-xs font-bold tracking-[0.16em] uppercase text-[#F0D47A] block">
                  ¿ERES PROPIETARIO O RESIDENTE?
                </span>
                <h2
                  id="res-title"
                  className="font-heading text-3xl sm:text-5xl font-extrabold tracking-[-0.04em] leading-none"
                >
                  Únete a tu condominio o recomienda ResidManager a tu administrador.
                </h2>
                <p className="text-sm sm:text-base text-[#E4E4E7]">
                  Si tu edificio ya utiliza ResidManager, crea tu cuenta de propietario en 1 minuto
                  para consultar tus recibos y gestionar accesos con lector facial.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowResidentRegisterModal(true)}
                    className="px-7 py-3.5 rounded-full bg-[#C9A227] hover:bg-[#D4AF37] text-white font-heading text-sm font-extrabold transition-colors shadow-lg"
                  >
                    Registrarme como Residente
                  </button>
                  <button
                    type="button"
                    onClick={scrollToEncargo}
                    className="px-6 py-3.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white font-heading text-sm font-bold transition-colors"
                  >
                    Recomendar a mi Junta Directiva →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            DEMO & DESPLIEGUE INSTITUCIONAL (Formulario de Encargo + Alta Directa)
            ========================================================================= */}
        <section
          id="encargo"
          aria-labelledby="encargo-title"
          className="relative py-24 sm:py-32 bg-[#121215] text-white overflow-hidden"
        >
          {/* Radial Cobalt Glow */}
          <div
            className="pointer-events-none absolute right-0 top-0 w-[680px] h-[680px] rounded-full blur-3xl opacity-25"
            style={{ background: "radial-gradient(circle, #C9A227 0%, transparent 70%)" }}
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-[1360px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              {/* Left Pitch & Self-Service Triggers */}
              <div className="lg:col-span-5 space-y-6">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 font-heading text-xs font-bold tracking-[0.14em] uppercase text-[#F0D47A]">
                  <Sparkles className="w-3.5 h-3.5 text-[#E5C158]" />
                  <span>DEMO PERSONALIZADA DE 30 MIN</span>
                </span>

                <h2
                  id="encargo-title"
                  className="font-heading text-4xl sm:text-5xl font-extrabold tracking-[-0.04em] leading-[0.96]"
                >
                  Lleva tu condominio al{" "}
                  <span className="hb-text-shine">siguiente nivel.</span>
                </h2>

                <p className="text-base text-[#E4E4E7] leading-relaxed">
                  Déjanos los datos de tu comunidad para agendar una demostración en vivo con los
                  parámetros reales de tu edificio, o crea tu cuenta administradora directamente.
                </p>

                <div className="p-6 rounded-3xl bg-[#202026] border border-white/10 space-y-3 text-sm text-[#E4E4E7]">
                  <div className="font-heading font-extrabold text-white uppercase tracking-wider text-xs">
                    ¿Qué incluye tu puesta en marcha?
                  </div>
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#3FC07A] shrink-0" />
                      <span>Importación inicial de propietarios, torres y alícuotas.</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#3FC07A] shrink-0" />
                      <span>Configuración de moneda base (USD / VES / Local).</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#3FC07A] shrink-0" />
                      <span>Aislamiento de seguridad PostgreSQL Row-Level Security.</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateCondoModal(true)}
                    className="inline-flex items-center gap-2 text-sm font-heading font-bold text-[#E5C158] hover:text-white underline underline-offset-4"
                  >
                    <span>
                      ¿Prefieres crear el condominio tú mismo ahora? Ir al registro inmediato →
                    </span>
                  </button>
                </div>
              </div>

              {/* Right Form Card */}
              <div className="lg:col-span-7">
                {encargoSuccess ? (
                  <div className="rounded-[32px] p-8 sm:p-12 bg-[#202026] border border-[#3FC07A]/50 space-y-6 shadow-beautiful-lg animate-in fade-in duration-200">
                    <div className="w-12 h-12 rounded-2xl bg-[#3FC07A] text-[#121215] flex items-center justify-center">
                      <Check className="w-6 h-6 stroke-[3]" />
                    </div>
                    <h3 className="font-heading text-2xl sm:text-3xl font-extrabold text-white">
                      Solicitud de Demo y Despliegue Registrada
                    </h3>
                    <p className="text-sm sm:text-base text-[#E4E4E7] leading-relaxed">
                      {encargoSuccess}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEncargoSuccess(null);
                        setEncargoForm({
                          condoName: "",
                          structureType: "torre_vertical",
                          unitCount: "",
                          adminName: "",
                          adminEmail: "",
                          adminPhone: "",
                          notes: "",
                        });
                      }}
                      className="px-7 py-3.5 rounded-full bg-[#C9A227] hover:bg-[#D4AF37] text-white font-heading text-xs font-extrabold uppercase tracking-wider transition-colors"
                    >
                      Agendar otra propiedad
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleEncargoSubmit}
                    className="rounded-[32px] p-7 sm:p-10 bg-white text-[#121215] shadow-beautiful-lg space-y-5"
                  >
                    <div className="border-b border-[#E8E4D9] pb-4">
                      <h3 className="font-heading text-2xl font-extrabold text-[#121215]">
                        Agenda tu demostración o despliegue
                      </h3>
                      <p className="text-xs sm:text-sm text-[#6B6B76] mt-1">
                        Completa los datos de tu comunidad y te contactaremos hoy mismo.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="condoName"
                          className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B]"
                        >
                          Nombre del Condominio / Edificio *
                        </label>
                        <input
                          id="condoName"
                          type="text"
                          required
                          value={encargoForm.condoName}
                          onChange={(e) =>
                            setEncargoForm({ ...encargoForm, condoName: e.target.value })
                          }
                          placeholder="Ej. Torre Residencial Parque Central"
                          className="w-full px-4 py-3 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215] focus:border-[#C9A227]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="structureType"
                          className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B]"
                        >
                          Tipo de Comunidad *
                        </label>
                        <select
                          id="structureType"
                          value={encargoForm.structureType}
                          onChange={(e) =>
                            setEncargoForm({ ...encargoForm, structureType: e.target.value })
                          }
                          className="w-full px-4 py-3 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215] focus:border-[#C9A227]"
                        >
                          <option value="torre_vertical">Torre Residencial Vertical</option>
                          <option value="conjunto_residencial">
                            Conjunto Residencial / Urbanización
                          </option>
                          <option value="edificio_mixto">
                            Complejo Mixto (Residencial + Comercial)
                          </option>
                          <option value="administradora">
                            Empresa Administradora (Varios Condominios)
                          </option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="unitCount"
                          className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B]"
                        >
                          Número de Unidades *
                        </label>
                        <input
                          id="unitCount"
                          type="number"
                          min="1"
                          required
                          value={encargoForm.unitCount}
                          onChange={(e) =>
                            setEncargoForm({ ...encargoForm, unitCount: e.target.value })
                          }
                          placeholder="Ej. 84"
                          className="w-full px-4 py-3 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215] focus:border-[#C9A227]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="adminName"
                          className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B]"
                        >
                          Tu Nombre y Apellido *
                        </label>
                        <input
                          id="adminName"
                          type="text"
                          required
                          value={encargoForm.adminName}
                          onChange={(e) =>
                            setEncargoForm({ ...encargoForm, adminName: e.target.value })
                          }
                          placeholder="Ej. Andrea Méndez"
                          className="w-full px-4 py-3 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215] focus:border-[#C9A227]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="adminEmail"
                          className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B]"
                        >
                          Correo Electrónico *
                        </label>
                        <input
                          id="adminEmail"
                          type="email"
                          required
                          value={encargoForm.adminEmail}
                          onChange={(e) =>
                            setEncargoForm({ ...encargoForm, adminEmail: e.target.value })
                          }
                          placeholder="administracion@condominio.com"
                          className="w-full px-4 py-3 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215] focus:border-[#C9A227]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="adminPhone"
                          className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B]"
                        >
                          Teléfono / WhatsApp
                        </label>
                        <input
                          id="adminPhone"
                          type="tel"
                          value={encargoForm.adminPhone}
                          onChange={(e) =>
                            setEncargoForm({ ...encargoForm, adminPhone: e.target.value })
                          }
                          placeholder="+58 412 0000000"
                          className="w-full px-4 py-3 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215] focus:border-[#C9A227]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="notes"
                        className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B]"
                      >
                        ¿Qué deseas resolver primero en tu comunidad?
                      </label>
                      <textarea
                        id="notes"
                        rows={3}
                        value={encargoForm.notes}
                        onChange={(e) =>
                          setEncargoForm({ ...encargoForm, notes: e.target.value })
                        }
                        placeholder="Ej. Automatizar la conciliación bancaria en dólares y bolívares, y activar accesos con lector facial en garita."
                        className="w-full px-4 py-3 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215] focus:border-[#C9A227]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={encargoSubmitting}
                      className="w-full py-4 rounded-full bg-[#C9A227] hover:bg-[#1A1A1F] text-white font-heading text-sm sm:text-base font-extrabold transition-colors flex items-center justify-center gap-2.5 shadow-lg disabled:opacity-60 cursor-pointer"
                    >
                      {encargoSubmitting ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Agendando tu demostración...</span>
                        </>
                      ) : (
                        <>
                          <span>Agendar Demo Gratis ahora</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =========================================================================
          HABITANTO-INSPIRED FOOTER
          ========================================================================= */}
      <footer className="bg-[#0D0D10] text-[#E4E4E7] py-16 sm:py-24 border-t border-white/10">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 space-y-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-14 border-b border-white/10">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C9A227] to-[#D4AF37] flex items-center justify-center text-white">
                  <Building2 className="w-5 h-5" />
                </div>
                <span className="font-heading text-xl font-extrabold tracking-tight text-white">
                  ResidManager
                </span>
              </div>
              <p className="text-sm text-[#9EA7B4] max-w-sm leading-relaxed">
                Plataforma integral de administración de condominios y residencias con Inteligencia
                Artificial, contabilidad bimoneda y control de accesos con lector facial.
              </p>
            </div>

            {/* Perfiles Column */}
            <nav className="lg:col-span-2 space-y-3" aria-label="Perfiles">
              <span className="font-heading text-xs font-extrabold tracking-widest uppercase text-white block">
                PERFILES
              </span>
              <ul className="space-y-2.5 text-sm text-[#9EA7B4]">
                <li>
                  <a href="#perfiles" className="hover:text-white transition-colors">
                    Administrador
                  </a>
                </li>
                <li>
                  <a href="#perfiles" className="hover:text-white transition-colors">
                    Residentes
                  </a>
                </li>
                <li>
                  <a href="#perfiles" className="hover:text-white transition-colors">
                    Guardias y Garita
                  </a>
                </li>
                <li>
                  <a href="#perfiles" className="hover:text-white transition-colors">
                    Junta Directiva
                  </a>
                </li>
              </ul>
            </nav>

            {/* Módulos Column */}
            <nav className="lg:col-span-3 space-y-3" aria-label="Módulos">
              <span className="font-heading text-xs font-extrabold tracking-widest uppercase text-white block">
                MÓDULOS DEL SISTEMA
              </span>
              <ul className="space-y-2.5 text-sm text-[#9EA7B4]">
                <li>
                  <a href="#modulos" className="hover:text-white transition-colors">
                    Finanzas y Cobranza Bimoneda
                  </a>
                </li>
                <li>
                  <a href="#modulos" className="hover:text-white transition-colors">
                    Control de Accesos con Lector Facial
                  </a>
                </li>
                <li>
                  <a href="#modulos" className="hover:text-white transition-colors">
                    Reserva de Áreas Comunales
                  </a>
                </li>
                <li>
                  <a href="#modulos" className="hover:text-white transition-colors">
                    Comunicación Segura y Votaciones
                  </a>
                </li>
                <li>
                  <a href="#plataforma" className="hover:text-white transition-colors">
                    Copilot IA Financiero
                  </a>
                </li>
              </ul>
            </nav>

            {/* Acceso Directo Column */}
            <div className="lg:col-span-3 space-y-3">
              <span className="font-heading text-xs font-extrabold tracking-widest uppercase text-white block">
                ACCESO A LA PLATAFORMA
              </span>
              <div className="flex flex-col gap-2.5 text-sm">
                <button
                  type="button"
                  onClick={() => setShowLoginModal(true)}
                  className="text-left text-[#F0D47A] hover:text-white font-semibold transition-colors"
                >
                  Iniciar Sesión →
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateCondoModal(true)}
                  className="text-left text-[#9EA7B4] hover:text-white transition-colors"
                >
                  Registrar Nuevo Condominio
                </button>
                <button
                  type="button"
                  onClick={() => setShowResidentRegisterModal(true)}
                  className="text-left text-[#9EA7B4] hover:text-white transition-colors"
                >
                  Alta de Propietario / Residente
                </button>
                <Link
                  href="/dashboard"
                  className="text-left text-[#9EA7B4] hover:text-white transition-colors"
                >
                  Ir al Panel Administrativo
                </Link>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#71717A]">
            <span>
              © {new Date().getFullYear()} ResidManager PropTech Cloud. Todos los derechos
              reservados.
            </span>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setMotionPaused(!motionPaused)}
                className="hover:text-white transition-colors"
              >
                {motionPaused ? "Reanudar animaciones" : "Pausar animaciones"}
              </button>
              <a href="#precios" className="hover:text-white transition-colors">
                Seguridad RLS
              </a>
              <a href="#encargo" className="hover:text-white transition-colors">
                Contacto y Soporte
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Action Button (Habitanto .fab style) */}
      <button
        type="button"
        onClick={scrollToEncargo}
        className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2.5 px-5 py-3.5 rounded-full bg-[#C9A227] hover:bg-[#1A1A1F] text-white font-heading text-xs sm:text-sm font-extrabold shadow-[0_20px_40px_-10px_rgba(201, 162, 39,0.75)] border border-white/25 transition-all hover:scale-105 cursor-pointer"
      >
        <Calendar className="w-4 h-4" />
        <span>Agendar una reunión</span>
      </button>

      {/* =========================================================================
          FUNCTIONAL SAAS MODALS (Preserved 100% with PropTech Navy & Cobalt Styling)
          ========================================================================= */}

      {/* 1. LOGIN MODAL */}
      {showLoginModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121215]/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-title"
        >
          <div className="relative w-full max-w-md rounded-3xl bg-white border border-[#F3E7C3] p-8 sm:p-10 shadow-beautiful-lg animate-in fade-in zoom-in-95 duration-150 text-[#121215]">
            <button
              onClick={() => setShowLoginModal(false)}
              className="absolute top-6 right-6 w-9 h-9 rounded-full bg-[#FAF9F6] hover:bg-[#F3E7C3] flex items-center justify-center text-[#52525B] transition-colors"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <span className="font-heading text-[11px] font-bold uppercase tracking-widest text-[#C9A227] block">
                AUTENTICACIÓN SEGURA
              </span>
              <h3
                id="login-title"
                className="font-heading text-2xl font-extrabold tracking-tight text-[#121215] mt-1"
              >
                Iniciar Sesión
              </h3>
              <p className="text-xs text-[#6B6B76] mt-1">
                Ingresa con tus credenciales de administrador, junta o copropietario.
              </p>
            </div>

            {loginError && (
              <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1.5">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@sgc.app"
                  className="w-full px-4 py-3 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215] focus:border-[#C9A227]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B]">
                    Contraseña
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLoginModal(false);
                      setRecoveryEmail(loginEmail);
                      setRecoveryStep("email");
                      setRecoveryCode("");
                      setRecoveryError(null);
                      setRecoverySuccess(null);
                      setShowForgotPasswordModal(true);
                    }}
                    className="text-xs font-semibold text-[#C9A227] hover:underline"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    name="password"
                    autoComplete="current-password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215] focus:border-[#C9A227]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3.5 top-3 text-[#71717A] hover:text-[#121215]"
                    aria-label={showLoginPassword ? "Ocultar contraseña" : "Ver contraseña"}
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-2.5 cursor-pointer select-none group">
                  <input
                    type="checkbox"
                    checked={rememberCredentials}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setRememberCredentials(checked);
                      if (!checked) {
                        localStorage.removeItem("sgc_saved_credentials");
                      }
                    }}
                    className="w-4 h-4 rounded border-[#F3E7C3] text-[#C9A227] focus:ring-[#C9A227] accent-[#C9A227] cursor-pointer"
                  />
                  <span className="text-xs font-medium text-[#52525B] group-hover:text-[#121215] transition-colors">
                    Guardar datos de acceso en este dispositivo
                  </span>
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-3.5 rounded-full bg-[#C9A227] hover:bg-[#1A1A1F] text-white font-heading text-xs font-extrabold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loginLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verificando...</span>
                    </>
                  ) : (
                    <span>Entrar al Panel</span>
                  )}
                </button>
              </div>
            </form>

            <div className="mt-6 pt-5 border-t border-[#E8E4D9] flex flex-col gap-2.5 text-center text-xs text-[#6B6B76]">
              <button
                onClick={() => {
                  setShowLoginModal(false);
                  setRecoveryEmail(loginEmail);
                  setRecoveryStep("email");
                  setRecoveryCode("");
                  setRecoveryError(null);
                  setRecoverySuccess(null);
                  setShowForgotPasswordModal(true);
                }}
                className="underline hover:text-[#C9A227] font-semibold text-[#121215]"
              >
                ¿Olvidaste tu contraseña? Recupérala con código por correo
              </button>
              <button
                onClick={() => {
                  setShowLoginModal(false);
                  setShowResidentRegisterModal(true);
                }}
                className="underline hover:text-[#C9A227]"
              >
                ¿Eres residente? Regístrate aquí
              </button>
              <button
                onClick={() => {
                  setShowLoginModal(false);
                  setShowCreateCondoModal(true);
                }}
                className="underline hover:text-[#C9A227]"
              >
                ¿Deseas registrar un nuevo condominio?
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1.5 PASSWORD RECOVERY MODAL (8-character code + 15-minute real-time countdown) */}
      {showForgotPasswordModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121215]/75 backdrop-blur-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="recovery-title"
        >
          <div className="relative w-full max-w-md rounded-3xl bg-white border border-[#F3E7C3] p-8 sm:p-10 shadow-beautiful-lg my-8 animate-in fade-in zoom-in-95 duration-150 text-[#121215]">
            <button
              onClick={() => setShowForgotPasswordModal(false)}
              className="absolute top-6 right-6 w-9 h-9 rounded-full bg-[#FAF9F6] hover:bg-[#F3E7C3] flex items-center justify-center text-[#52525B]"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <span className="font-heading text-[11px] font-bold uppercase tracking-widest text-[#C9A227] block">
                SEGURIDAD // RECUPERACIÓN DE ACCESO
              </span>
              <h3
                id="recovery-title"
                className="font-heading text-2xl font-extrabold tracking-tight text-[#121215] mt-1"
              >
                Recuperar Contraseña
              </h3>
              <p className="text-xs text-[#6B6B76] mt-1">
                {recoveryStep === "email"
                  ? "Ingresa tu correo electrónico y te enviaremos un código de seguridad de 8 caracteres válido por 15 minutos."
                  : `Introduce el código de 8 caracteres enviado a ${recoveryEmail}.`}
              </p>
            </div>

            {recoveryError && (
              <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {recoveryError}
              </div>
            )}

            {recoverySuccess && (
              <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
                {recoverySuccess}
              </div>
            )}

            {recoveryStep === "email" ? (
              <form onSubmit={handleRequestPasswordRecovery} className="space-y-4">
                <div>
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1.5">
                    Correo Electrónico Registrado
                  </label>
                  <input
                    type="email"
                    required
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="usuario@residemanager.com"
                    className="w-full px-4 py-3 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={recoveryLoading}
                    className="w-full py-3.5 rounded-full bg-[#C9A227] hover:bg-[#1A1A1F] text-white font-heading text-xs font-extrabold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {recoveryLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Enviando código...</span>
                      </>
                    ) : (
                      <>
                        <Mail className="w-4 h-4" />
                        <span>Enviar Código de 8 Caracteres</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div
                  className={`p-3.5 rounded-2xl border ${
                    recoveryRemainingSeconds > 180
                      ? "bg-[#FAF9F6] border-[#F3E7C3]"
                      : recoveryRemainingSeconds > 0
                      ? "bg-amber-50 border-amber-200"
                      : "bg-red-50 border-red-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#52525B]">
                      Tiempo restante de validez:
                    </span>
                    <span
                      data-testid="recovery-countdown"
                      className={`font-mono text-base font-bold tracking-wider ${
                        recoveryRemainingSeconds > 180
                          ? "text-[#138A5E]"
                          : recoveryRemainingSeconds > 0
                          ? "text-amber-700"
                          : "text-red-700"
                      }`}
                    >
                      {formatCountdown(recoveryRemainingSeconds)}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#F3E7C3] rounded-full mt-2 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-1000 ${
                        recoveryRemainingSeconds > 180
                          ? "bg-[#C9A227]"
                          : recoveryRemainingSeconds > 0
                          ? "bg-amber-500"
                          : "bg-red-600"
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, (recoveryRemainingSeconds / 900) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px]">
                    <span className="text-[#6B6B76]">
                      {recoveryRemainingSeconds > 0
                        ? "Validez total del token: 15 minutos"
                        : "El código ha expirado"}
                    </span>
                    <button
                      type="button"
                      onClick={handleResendRecoveryCode}
                      disabled={recoveryResending}
                      className="inline-flex items-center gap-1 font-semibold text-[#C9A227] hover:underline disabled:opacity-50"
                    >
                      {recoveryResending ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Reenviando...</span>
                        </>
                      ) : (
                        <>
                          <RotateCcw className="w-3 h-3" />
                          <span>Reenviar código</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* 8-Character Code Input */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B]">
                      Código de Verificación (8 caracteres)
                    </label>
                    <span className="text-[11px] font-mono text-[#6B6B76]">
                      {recoveryCode.replace(/\s/g, "").length}/8
                    </span>
                  </div>
                  <div className="grid grid-cols-8 gap-1.5" onPaste={handleCodePaste}>
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          codeInputsRef.current[idx] = el;
                        }}
                        type="text"
                        inputMode="text"
                        maxLength={1}
                        value={recoveryCode[idx] || ""}
                        onChange={(e) => handleCodeCharChange(idx, e.target.value)}
                        onKeyDown={(e) => handleCodeKeyDown(idx, e)}
                        aria-label={`Carácter ${idx + 1} del código de recuperación`}
                        className="w-full h-11 rounded-lg text-center font-mono text-base font-bold uppercase border border-[#F3E7C3] bg-[#FCFBFA] text-[#121215] focus:border-[#C9A227]"
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                    Nueva Contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={showRecoveryPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={recoveryNewPassword}
                      onChange={(e) => setRecoveryNewPassword(e.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRecoveryPassword(!showRecoveryPassword)}
                      className="absolute right-3 top-2.5 text-[#6B6B76]"
                      aria-label={showRecoveryPassword ? "Ocultar contraseña" : "Ver contraseña"}
                    >
                      {showRecoveryPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                    Confirmar Nueva Contraseña
                  </label>
                  <input
                    type={showRecoveryPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={recoveryConfirmPassword}
                    onChange={(e) => setRecoveryConfirmPassword(e.target.value)}
                    placeholder="Repite la nueva contraseña"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                  />
                </div>

                <div className="pt-2 space-y-2">
                  <button
                    type="submit"
                    disabled={recoveryLoading || recoveryRemainingSeconds <= 0}
                    className="w-full py-3.5 rounded-full bg-[#C9A227] hover:bg-[#1A1A1F] text-white font-heading text-xs font-extrabold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {recoveryLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Actualizando Contraseña...</span>
                      </>
                    ) : (
                      <>
                        <KeyRound className="w-4 h-4" />
                        <span>Restablecer Contraseña</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryStep("email");
                      setRecoveryError(null);
                      setRecoverySuccess(null);
                    }}
                    className="w-full py-2 text-xs text-[#6B6B76] hover:text-[#121215] underline"
                  >
                    Cambiar correo electrónico
                  </button>
                </div>
              </form>
            )}

            <div className="mt-6 pt-4 border-t border-[#E8E4D9] text-center text-xs text-[#6B6B76]">
              <button
                onClick={() => {
                  setShowForgotPasswordModal(false);
                  setShowLoginModal(true);
                }}
                className="underline hover:text-[#C9A227]"
              >
                Volver a Iniciar Sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. RESIDENT REGISTRATION MODAL */}
      {showResidentRegisterModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121215]/75 backdrop-blur-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resident-title"
        >
          <div className="relative w-full max-w-lg rounded-3xl bg-white border border-[#F3E7C3] p-8 sm:p-10 shadow-beautiful-lg my-8 animate-in fade-in zoom-in-95 duration-150 text-[#121215]">
            <button
              onClick={() => setShowResidentRegisterModal(false)}
              className="absolute top-6 right-6 w-9 h-9 rounded-full bg-[#FAF9F6] hover:bg-[#F3E7C3] flex items-center justify-center text-[#52525B]"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <span className="font-heading text-[11px] font-bold uppercase tracking-widest text-[#C9A227] block">
                PORTAL RESIDENCIAL // ALTA DE PROPIETARIO
              </span>
              <h3
                id="resident-title"
                className="font-heading text-2xl font-extrabold tracking-tight text-[#121215] mt-1"
              >
                Registro de Propietario / Residente
              </h3>
              <p className="text-xs text-[#6B6B76] mt-1">
                Crea tu cuenta para consultar estados de cuenta, reportar pagos y reservar áreas.
              </p>
            </div>

            {residentError && (
              <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {residentError}
              </div>
            )}
            {residentSuccess && (
              <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
                {residentSuccess}
              </div>
            )}

            <form onSubmit={handleRegisterResident} className="space-y-4">
              <div>
                <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  value={residentFullName}
                  onChange={(e) => setResidentFullName(e.target.value)}
                  placeholder="Ej. Sofía Hernández"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                    Tipo Doc
                  </label>
                  <select
                    value={residentDocumentType}
                    onChange={(e: any) => setResidentDocumentType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                  >
                    <option value="V">V</option>
                    <option value="E">E</option>
                    <option value="J">J</option>
                    <option value="P">P</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                    Número de Documento *
                  </label>
                  <input
                    type="text"
                    required
                    value={residentDocumentNumber}
                    onChange={(e) => setResidentDocumentNumber(e.target.value)}
                    placeholder="12345678"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                    Correo Electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    value={residentEmail}
                    onChange={(e) => setResidentEmail(e.target.value)}
                    placeholder="sofia@ejemplo.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                  />
                </div>
                <div>
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    value={residentPhone}
                    onChange={(e) => setResidentPhone(e.target.value)}
                    placeholder="+58 412 1234567"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                    Contraseña *
                  </label>
                  <input
                    type="password"
                    required
                    value={residentPassword}
                    onChange={(e) => setResidentPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                  />
                </div>
                <div>
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                    Confirmar Contraseña *
                  </label>
                  <input
                    type="password"
                    required
                    value={residentConfirmPassword}
                    onChange={(e) => setResidentConfirmPassword(e.target.value)}
                    placeholder="Repite la contraseña"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                  />
                </div>
              </div>

              {/* Optional condominium lookup */}
              <div className="pt-2 border-t border-[#E8E4D9]">
                <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                  Vincular a Condominio (Opcional)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={residentSearchCondoQuery}
                    onChange={(e) => handleSearchResidentCondo(e.target.value)}
                    placeholder="Buscar por código o nombre del edificio..."
                    className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                  />
                  {isSearchingResidentCondo && (
                    <Loader2 className="w-4 h-4 animate-spin absolute right-3 top-3 text-[#C9A227]" />
                  )}
                </div>

                {residentCondoResults.length > 0 && (
                  <div className="mt-1 rounded-xl border border-[#F3E7C3] max-h-32 overflow-y-auto bg-[#FAF9F6] text-xs">
                    {residentCondoResults.map((condo) => (
                      <button
                        key={condo.id}
                        type="button"
                        onClick={() => {
                          setSelectedResidentCondo(condo);
                          setResidentSearchCondoQuery(condo.name);
                          setResidentCondoResults([]);
                        }}
                        className="w-full text-left p-2.5 hover:bg-[#F3E7C3] border-b border-[#F3E7C3] last:border-none"
                      >
                        <span className="font-bold">{condo.name}</span> ({condo.code})
                      </button>
                    ))}
                  </div>
                )}

                {selectedResidentCondo && (
                  <div className="mt-2 p-2.5 rounded-xl bg-[#FBF6E6] text-xs flex justify-between items-center">
                    <span>
                      Seleccionado: <strong>{selectedResidentCondo.name}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedResidentCondo(null)}
                      className="text-red-600 font-semibold hover:underline"
                    >
                      Quitar
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={residentLoading}
                  className="w-full py-3.5 rounded-full bg-[#C9A227] hover:bg-[#1A1A1F] text-white font-heading text-xs font-extrabold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {residentLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Registrando Residente...</span>
                    </>
                  ) : (
                    <span>Completar Registro</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. CREATE CONDO MODAL */}
      {showCreateCondoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121215]/75 backdrop-blur-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="condo-title"
        >
          <div className="relative w-full max-w-xl rounded-3xl bg-white border border-[#F3E7C3] p-8 sm:p-10 shadow-beautiful-lg my-8 animate-in fade-in zoom-in-95 duration-150 text-[#121215]">
            <button
              onClick={() => setShowCreateCondoModal(false)}
              className="absolute top-6 right-6 w-9 h-9 rounded-full bg-[#FAF9F6] hover:bg-[#F3E7C3] flex items-center justify-center text-[#52525B]"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <span className="font-heading text-[11px] font-bold uppercase tracking-widest text-[#C9A227] block">
                ADMINISTRACIÓN // NUEVA CUENTA MULTI-CONDOMINIO
              </span>
              <h3
                id="condo-title"
                className="font-heading text-2xl font-extrabold tracking-tight text-[#121215] mt-1"
              >
                Registro de Administrador
              </h3>
              <p className="text-xs text-[#6B6B76] mt-1">
                Crea tu cuenta administradora. Puedes gestionar múltiples condominios desde un
                único panel centralizado.
              </p>
            </div>

            {condoError && (
              <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {condoError}
              </div>
            )}
            {condoSuccess && (
              <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
                {condoSuccess}
              </div>
            )}

            <form onSubmit={handleCreateCondo} className="space-y-4">
              <div className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#121215] border-b border-[#E8E4D9] pb-1.5">
                Datos del Administrador Responsable
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                    Nombre del Administrador *
                  </label>
                  <input
                    type="text"
                    required
                    value={adminFullName}
                    onChange={(e) => setAdminFullName(e.target.value)}
                    placeholder="Carlos Méndez"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                  />
                </div>
                <div>
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                    Correo del Administrador *
                  </label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="administracion@condominio.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                    Contraseña *
                  </label>
                  <div className="relative">
                    <input
                      type={showAdminPassword ? "text" : "password"}
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215] pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPassword(!showAdminPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6B76]"
                      tabIndex={-1}
                    >
                      {showAdminPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    value={adminPhone}
                    onChange={(e) => setAdminPhone(e.target.value)}
                    placeholder="+58 414 0000000"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                  Nombre de la Administradora / Empresa (Opcional)
                </label>
                <input
                  type="text"
                  value={adminTenantName}
                  onChange={(e) => setAdminTenantName(e.target.value)}
                  placeholder="ej: Inversiones y Servicios Condominiales S.A."
                  className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                />
              </div>

              {/* OPCIONAL: CREACIÓN DE CONDOMINIO */}
              <div className="pt-2">
                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#F3E7C3]">
                  <label className="flex items-start gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeCondo}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setIncludeCondo(checked);
                        if (checked && condoName) {
                          setCondoCode(generateCondominiumCode(condoName));
                        }
                      }}
                      className="mt-0.5 w-4 h-4 rounded text-[#C9A227] border-[#F3E7C3] cursor-pointer"
                    />
                    <div>
                      <span className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#121215] block">
                        Registrar mi primer condominio ahora (Opcional)
                      </span>
                      <span className="text-[11px] text-[#6B6B76] block mt-0.5 leading-snug">
                        Un administrador no está atado a un solo condominio y puede administrar
                        varios. Puedes omitir esto y agregarlos después desde tu panel.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {includeCondo && (
                <div className="space-y-4 pt-2 border-t border-dashed border-[#F3E7C3] animate-in fade-in duration-200">
                  <div className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#121215]">
                    Datos del Condominio
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                        Nombre del Condominio *
                      </label>
                      <input
                        type="text"
                        required={includeCondo}
                        value={condoName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCondoName(val);
                          setCondoCode(generateCondominiumCode(val));
                        }}
                        placeholder="ej: Guaicaipuro"
                        className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B]">
                          Código del Condominio
                        </label>
                        <span className="text-[9px] font-mono font-bold tracking-wider uppercase text-[#138A5E] bg-[#3FC07A]/20 px-2 py-0.5 rounded-full">
                          AUTO
                        </span>
                      </div>
                      <input
                        type="text"
                        readOnly
                        value={condoCode || (condoName ? generateCondominiumCode(condoName) : "")}
                        placeholder="ej: RES-GUAICAIPURO20261022"
                        className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] text-sm text-[#121215] bg-[#FBF6E6] font-mono font-bold cursor-default select-all"
                      />
                      <p className="text-[10px] text-[#6B6B76] mt-1 font-mono">
                        Nomenclatura: RES- + Nombre + Incremental
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                        Tipo de Estructura
                      </label>
                      <select
                        value={condoType}
                        onChange={(e: any) => setCondoType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#F3E7C3] text-sm text-[#121215] bg-[#FCFBFA]"
                      >
                        <option value="buildings">Edificio / Torre Vertical</option>
                        <option value="houses">Casas / Urbanismo</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                        Moneda Principal
                      </label>
                      <select
                        value={condoCurrency}
                        onChange={(e) => setCondoCurrency(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#F3E7C3] text-sm text-[#121215] bg-[#FCFBFA]"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="VES">VES (Bs.)</option>
                        <option value="EUR">EUR (€)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#52525B] mb-1">
                      Dirección
                    </label>
                    <input
                      type="text"
                      value={condoAddress}
                      onChange={(e) => setCondoAddress(e.target.value)}
                      placeholder="Av. Principal, Municipio Chacao"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#F3E7C3] bg-[#FCFBFA] text-sm text-[#121215]"
                    />
                  </div>
                </div>
              )}

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={condoLoading}
                  className="w-full py-3.5 rounded-full bg-[#C9A227] hover:bg-[#1A1A1F] text-white font-heading text-xs font-extrabold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {condoLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Procesando Registro...</span>
                    </>
                  ) : (
                    <span>
                      {includeCondo
                        ? "Registrar Administrador y Condominio"
                        : "Registrar Cuenta de Administrador"}
                    </span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
