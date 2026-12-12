"use client";

import InstallHint from "../dashboard/InstallHint";
import Link from "next/link";
import SignOutButton from "./SignOutButton";
import FirstSteps from "./FirstSteps";
import PageChecklist from "./PageChecklist";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { Appointment } from "../../data/appointments";
import ShareCard from "./ShareCard";
import SocialImages from "./SocialImages";
import EditPageCard from "./EditPageCard";
import StoriesCard from "./StoriesCard";
import BeforeAfterCard from "./BeforeAfterCard";
import Icon from "./Icon";
import { pendingCards, rememberedTabs, TABS, type Tab } from "./panelTabs";
import { StaffDot, StaffLegend } from "./StaffColors";
import MessageTemplates, { type MessagePrefs } from "./MessageTemplates";
import ReminderSettings, { type ReminderPrefs } from "./ReminderSettings";
import StatsPanel from "./StatsPanel";
import { PaidFeatureCard, PlanUsageBar } from "./PlanCards";
import { loadFreePlanUsage, type FreePlanUsage } from "../../lib/plans";
import TodaySummary from "./TodaySummary";
import CustomersPanel from "./CustomersPanel";
import OwnerReviews from "./OwnerReviews";
import MyExplore from "./MyExplore";
import WeekView from "./WeekView";
import WeekGrid from "./WeekGrid";
import PrintAgenda from "./PrintAgenda";
import NewAppointmentsNotice from "./NewAppointmentsNotice";
import ShortcutsHelp from "./ShortcutsHelp";
import { useRouter } from "next/navigation";
import { PanelSkeleton, Spinner } from "./Loading";
import { getBusinessBySlug } from "../../data/businesses";
import { downloadCsv } from "../../lib/csv";
import { toLocalISODate } from "../../lib/dates";
import { inDateRange, presetRange, type RangePreset } from "../../lib/dateRange";
import { businessDbId } from "../../lib/dbIds";
import { getExampleDashboardData } from "../../lib/exampleData";
import { staffColor } from "../../lib/staffColors";
import { estimatedIncome, freeGaps } from "../../lib/todaySummary";
import { cancellationTemplateKey, confirmationTemplateKey, remindedKey, rescheduleTemplateKey } from "../../lib/panelPrefs";
import { readPref, reminderDayKey, reminderTemplateKey, sharedKey, staffFilterKey, statusFilterKey, weeklySummaryKey, writePref } from "../../lib/panelPrefs";
import { archivedKey, reviewRequestedKey, statusLogKey } from "../../lib/panelPrefs";
import { appointmentLock, logEntryFromDb, MAX_LOG, mustArchive, parseIds, parseLog, ruleRejection, stateLabel, undoMinutesLeft, UNDO_WINDOW_MINUTES, type StatusLogEntry } from "../../lib/appointmentRules";
import { getReviewedAppointmentIds } from "../../lib/reviews";
import {
  appointmentMessage,
  reviewMessage,
  buildWhatsAppLink,
  DEFAULT_CANCELLATION_TEMPLATE,
  DEFAULT_CONFIRMATION_TEMPLATE,
  DEFAULT_REMINDER_TEMPLATE,
  DEFAULT_RESCHEDULE_TEMPLATE,
  reminderMessage,
  templateMessage,
} from "../../lib/whatsapp";
import { formatDateLong, formatDateShort, formatPrice, formatTime } from "../../lib/format";

import {
  deleteAppointmentInSupabase,
  getSaveOutcome,
  getStatusLogFromSupabase,
  loadDashboardDataFromSupabase,
  setArchivedInSupabase,
  type SaveOutcome,
  type StatusLogRow,
  withTimeout,
  updateAppointmentInSupabase,
  setNoShowInSupabase,
  setClosingInSupabase,
} from "../../lib/storage";
import { logWarning } from "../../lib/log";
import { hasEnded, isReviewable } from "../../lib/visits";
import { closingState, mondayOf, tracksClosing, type ClosingState } from "../../lib/closing";
import ClosingTotals from "./ClosingTotals";
import BusinessNumbers from "./BusinessNumbers";
import ExampleMonth from "./ExampleMonth";
import { resenasDeEjemplo, tieneDatosDeEjemplo, turnosDeEjemplo } from "../../lib/demo";

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0"
  )}`;
}

// Botones de cada turno: grandes para tocarlos con el dedo.
const actionClass =
  "flex min-h-11 items-center justify-center rounded-full px-4 py-2 text-sm transition disabled:cursor-wait disabled:opacity-60";

const EXAMPLE_MODE_FAILURE =
  "No se pudo guardar: el panel está en modo ejemplo porque no se pudo conectar con el sistema. Recargá la página para intentar de nuevo.";

const STATUS_NAMES: Record<Appointment["status"], string> = {
  confirmed: "Confirmado",
  pending: "Pendiente",
  cancelled: "Cancelado",
};

const STATUS_MESSAGES: Record<Appointment["status"], string> = {
  confirmed: "Turno confirmado correctamente.",
  pending: "Turno marcado como pendiente.",
  cancelled: "Turno cancelado correctamente.",
};

// Con "cerrar turnos", la etiqueta de cada turno dice si cuenta (sólido) o no (gris, trama o borde).
const CLOSING_BADGES: Record<ClosingState, { label: string; className: string }> = {
  pending: { label: "Pendiente", className: "bg-white/10 text-[var(--ui-muted)]" },
  expected: { label: "Previsto", className: "border border-dashed border-sky-300/60 bg-sky-300/10 text-sky-200" },
  unclosed: { label: "Falta cerrar", className: "border border-white/30 bg-white/10 text-[var(--ui-muted)]" },
  done: { label: "✓ Realizado", className: "bg-blue-700 font-semibold text-white" },
  excluded: { label: "No asistió", className: "bg-white/10 text-[var(--ui-muted)]" },
};

// "done" y "noShow" salen de las marcas del turno, no de su estado.
type StatusFilter = "all" | Appointment["status"] | "done" | "noShow";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendientes" },
  { value: "confirmed", label: "Confirmados" },
  { value: "cancelled", label: "Cancelados" },
  { value: "done", label: "Realizados" },
  { value: "noShow", label: "No asistieron" },
];

function matchesStatus(appointment: Appointment, filter: StatusFilter) {
  if (filter === "all") return true;
  if (filter === "done") return Boolean(appointment.completedAt) && appointment.status !== "cancelled";
  if (filter === "noShow") return Boolean(appointment.noShowAt) && appointment.status !== "cancelled";
  return appointment.status === filter;
}

// Por nombre (sin tildes) o por teléfono (solo los números, desde 3).
function matchesSearch(appointment: Appointment, term: string) {
  if (normalizeText(appointment.customer).includes(normalizeText(term))) return true;
  const digits = term.replace(/\D/g, "");
  const onlyPhone = /^[\d\s()+.-]+$/.test(term.trim());
  return onlyPhone && digits.length >= 3 && (appointment.customerPhone ?? "").replace(/\D/g, "").includes(digits);
}

// Para buscar sin que importen las mayúsculas ni las tildes ("maria" encuentra "María").
function normalizeText(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

// "2026-12-01" → "martes 1 de diciembre", para escribirla dentro de un mensaje.
function dateForMessage(date: string) {
  return formatDateLong(date).toLowerCase();
}

function getTodayDate() {
  return toLocalISODate();
}

// Los turnos activos que todavía no empezaron, de hoy o de más adelante, en orden.
function findUpcoming(appointments: Appointment[]) {
  const now = new Date();
  const moment = `${toLocalISODate(now)} ${minutesToTime(now.getHours() * 60 + now.getMinutes())}`;

  return appointments
    .filter(
      (appointment) =>
        appointment.status !== "cancelled" &&
        `${appointment.date} ${appointment.time.slice(0, 5)}` >= moment
    )
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
}

function countAppointments(count: number) {
  return count === 1 ? "1 turno" : `${count} turnos`;
}

function addDays(date: string, days: number) {
  const currentDate = new Date(`${date}T00:00:00`);
  currentDate.setDate(currentDate.getDate() + days);
  return toLocalISODate(currentDate);
}

export default function BusinessDashboard({ slug, siteOrigin }: { slug: string; siteOrigin?: string }) {
  const site = getBusinessBySlug(slug);
  const businessId = businessDbId(slug) ?? 1;
  const [example] = useState(() => getExampleDashboardData(slug));

  const [isLoaded, setIsLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState<string | false>(false);
  // Detalle del aviso de "Modo ejemplo": cerrado, es una sola línea.
  const [showDemoDetails, setShowDemoDetails] = useState(false);
  // null: plan pago (o no se sabe): no se limita nada.
  const [freePlan, setFreePlan] = useState<FreePlanUsage | null>(null);
  const [showCsvLocked, setShowCsvLocked] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    () => STATUS_FILTERS.find((filter) => filter.value === readPref(statusFilterKey(slug)))?.value ?? "all"
  );
  // 0 = todos los profesionales.
  const [staffFilter, setStaffFilter] = useState(() => Number(readPref(staffFilterKey(slug))) || 0);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const router = useRouter();
  // Filtro por fechas para el CSV y los totales (vacío = todos los turnos)
  const [rangeOpen, setRangeOpen] = useState(false);
  const [rangeFrom, setRangeFrom] = useState("");
  const [rangeTo, setRangeTo] = useState("");
  const [appointmentToDelete, setAppointmentToDelete] =
    useState<Appointment | null>(null);
  const [message, setMessage] = useState("");
  // "Cerrar el día": la lista para confirmar y lo último cerrado (para deshacer).
  const [isClosingDay, setIsClosingDay] = useState(false);
  const [closedDay, setClosedDay] = useState<number[]>([]);
  // Resumen semanal: lo que se había visto al abrir el panel, y si se cerró el aviso.
  const [weekSeen] = useState(() => readPref(weeklySummaryKey(slug)));
  const [weekDismissed, setWeekDismissed] = useState(false);
  // Turno con el menú "Más" abierto (uno solo a la vez).
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  // Turnos con un cambio en camino y, por turno, el motivo si no se pudo guardar.
  const [savingIds, setSavingIds] = useState<number[]>([]);
  const [saveErrors, setSaveErrors] = useState<Record<number, string>>({});
  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  // Qué agenda se imprime: la del día que se mira (null), la de hoy o la de la semana.
  const [printScope, setPrintScope] = useState<"today" | "week" | null>(null);
  // La música elegida en "Mi Explorar", para mostrarla en la vista previa de la página.
  const [previewMusic, setPreviewMusic] = useState(site?.music);

  useEffect(() => {
    const reset = () => setPrintScope(null);
    window.addEventListener("afterprint", reset);
    return () => window.removeEventListener("afterprint", reset);
  }, []);
  // "Confirmar todos": la ventana abierta y los turnos que no se pudieron confirmar.
  const [isConfirmingAll, setIsConfirmingAll] = useState(false);
  const [bulkFailedIds, setBulkFailedIds] = useState<number[]>([]);
  const confirmAllButton = useRef<HTMLButtonElement>(null);
  const [reminder, setReminder] = useState<ReminderPrefs>(() => ({
    template: readPref(reminderTemplateKey(slug)) ?? DEFAULT_REMINDER_TEMPLATE,
    day: readPref(reminderDayKey(slug)) === "hoy" ? "hoy" : "mañana",
  }));
  const [messages, setMessages] = useState<MessagePrefs>(() => ({
    confirmation: readPref(confirmationTemplateKey(slug)) ?? DEFAULT_CONFIRMATION_TEMPLATE,
    reschedule: readPref(rescheduleTemplateKey(slug)) ?? DEFAULT_RESCHEDULE_TEMPLATE,
    cancellation: readPref(cancellationTemplateKey(slug)) ?? DEFAULT_CANCELLATION_TEMPLATE,
  }));
  // Turnos ya recordados por WhatsApp (solo en este navegador): se marcan "Recordado".
  const [reminded, setReminded] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(readPref(remindedKey(slug)) ?? "[]");
      return Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string") : [];
    } catch {
      return [];
    }
  });
  // Turnos protegidos (tarea 290): reseña pedida, archivados e historial de cambios (en este navegador),
  // y los turnos que ya tienen reseña en la base. `clock` avanza solo para que el "Deshacer" de 30 minutos venza.
  const [reviewRequested, setReviewRequested] = useState<number[]>(() => parseIds(readPref(reviewRequestedKey(slug))));
  const [archived, setArchived] = useState<number[]>(() => parseIds(readPref(archivedKey(slug))));
  const [statusLog, setStatusLog] = useState<StatusLogEntry[]>(() => parseLog(readPref(statusLogKey(slug))));
  const [reviewedIds, setReviewedIds] = useState<number[]>([]);
  // Con la base real (tarea 292): el historial que anota la base (null = no se pudo leer),
  // si se ven los archivados y, por turno, el aviso cuando la base rechazó un cambio.
  const [dbLogRows, setDbLogRows] = useState<StatusLogRow[] | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [ruleNotices, setRuleNotices] = useState<Record<number, string>>({});
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 20000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    let active = true;
    getReviewedAppointmentIds(businessId).then((ids) => {
      if (active && ids) setReviewedIds(ids);
    });
    return () => {
      active = false;
    };
  }, [businessId]);

  const refreshLog = useCallback(() => {
    void getStatusLogFromSupabase(businessId).then((rows) => {
      if (rows) setDbLogRows(rows);
    });
  }, [businessId]);

  // Archivados: los de la base, más los que este navegador todavía no pudo pasar a la base.
  const applyArchived = useCallback(
    (fromDb: number[]) => setArchived([...new Set([...fromDb, ...parseIds(readPref(archivedKey(slug)))])]),
    [slug]
  );

  // Lo que antes se archivaba solo en este navegador (tarea 290) se pasa a la base una vez.
  const migrateArchived = useCallback(
    async (fromDb: number[], appointments: Appointment[]) => {
      const local = parseIds(readPref(archivedKey(slug)));
      if (!local.length) return;
      const pending = local.filter((id) => !fromDb.includes(id) && appointments.some((appointment) => appointment.id === id));
      const results = await Promise.all(pending.map((id) => getSaveOutcome(setArchivedInSupabase(id, new Date().toISOString()))));
      const failed = pending.filter((_, index) => results[index].failure);
      writePref(archivedKey(slug), failed.length ? JSON.stringify(failed) : null);
      setArchived([...new Set([...fromDb, ...pending])]);
      if (failed.length < pending.length) refreshLog();
    },
    [slug, refreshLog]
  );
  // "Primeros pasos": si ya se copió o compartió el link desde este navegador.
  const [hasShared, setHasShared] = useState(() => readPref(sharedKey(slug)) === "1");
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  // Turno resaltado al saltar al próximo.
  const [highlightId, setHighlightId] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>(() => rememberedTabs.get(slug) ?? "today");
  const tabButtons = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  const [dashboardAppointments, setDashboardAppointments] =
    useState<Appointment[]>(example.appointments);

  const [dashboardServices, setDashboardServices] =
    useState(example.services);

  const [dashboardStaff, setDashboardStaff] =
    useState(example.staff);

  useEffect(() => {
    void loadFreePlanUsage(businessId).then(setFreePlan);
  }, [businessId]);

  // Llegó desde Configuración a una tarjeta puntual (mensajes, link y QR, datos): se la muestra.
  useEffect(() => {
    const target = pendingCards.get(slug);
    if (!isLoaded || !target) return;
    pendingCards.delete(slug);
    const show = (tries: number) => {
      const card = document.querySelector<HTMLElement>(`[data-testid="${target}"]`);
      if (!card) {
        if (tries > 0) setTimeout(() => show(tries - 1), 100);
        return;
      }
      card.setAttribute("tabindex", "-1");
      card.focus({ preventScroll: true });
      card.scrollIntoView({ block: "start" });
    };
    setTimeout(() => show(20));
  }, [isLoaded, slug]);

  useEffect(() => {
    queueMicrotask(async () => {
      try {
        const data = await withTimeout(loadDashboardDataFromSupabase(businessId));

        setDashboardAppointments(data.appointments);
        setDashboardServices(data.services);
        setDashboardStaff(data.staff);
        applyArchived(data.archivedIds);
        void migrateArchived(data.archivedIds, data.appointments);
        refreshLog();
      } catch (error) {
        logWarning("No se pudieron cargar los datos del panel", error);
        // Negocios de muestra: el modo ejemplo se llena para ver cómo queda con actividad.
        const sample = getBusinessBySlug(slug);
        if (sample && tieneDatosDeEjemplo(sample)) {
          setDashboardAppointments(turnosDeEjemplo(example.appointments, example.services, example.staff));
        }
        setLoadFailed(
          error instanceof Error ? error.message : "Error desconocido"
        );
      } finally {
        setIsLoaded(true);
      }
    });
  }, [businessId, slug, example, applyArchived, migrateArchived, refreshLog]);

  // Después de que la base rechaza un cambio: se vuelve a leer cómo quedó el turno.
  async function reloadAppointments() {
    try {
      const data = await withTimeout(loadDashboardDataFromSupabase(businessId));
      setDashboardAppointments(data.appointments);
      applyArchived(data.archivedIds);
    } catch (error) {
      logWarning("No se pudieron volver a cargar los turnos", error);
    }
    const ids = await getReviewedAppointmentIds(businessId);
    if (ids) setReviewedIds(ids);
    refreshLog();
  }

  useEffect(() => {
    if (!message) {
      return;
    }

    const timer = setTimeout(() => {
      setMessage("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    if (highlightId === null) {
      return;
    }

    const timer = setTimeout(() => setHighlightId(null), 3000);

    return () => clearTimeout(timer);
  }, [highlightId]);

  // Se recuerda lo que se ve: también cuando un atajo vuelve a mostrar todo.
  function chooseStatus(next: StatusFilter) {
    writePref(statusFilterKey(slug), next === "all" ? null : next);
    setStatusFilter(next);
  }

  function chooseStaff(next: number) {
    writePref(staffFilterKey(slug), next ? String(next) : null);
    setStaffFilter(next);
  }

  function markShared() {
    writePref(sharedKey(slug), "1");
    setHasShared(true);
  }

  // El mensaje original no se guarda: así, si mejora, el negocio recibe la versión nueva.
  function changeReminder(next: ReminderPrefs) {
    writePref(reminderTemplateKey(slug), next.template === DEFAULT_REMINDER_TEMPLATE ? null : next.template);
    writePref(reminderDayKey(slug), next.day);
    setReminder(next);
  }

  function changeMessages(next: MessagePrefs) {
    writePref(confirmationTemplateKey(slug), next.confirmation === DEFAULT_CONFIRMATION_TEMPLATE ? null : next.confirmation);
    writePref(rescheduleTemplateKey(slug), next.reschedule === DEFAULT_RESCHEDULE_TEMPLATE ? null : next.reschedule);
    writePref(cancellationTemplateKey(slug), next.cancellation === DEFAULT_CANCELLATION_TEMPLATE ? null : next.cancellation);
    setMessages(next);
  }

  const reminderId = (appointment: { id: number; date: string; time: string }) => `${appointment.id}|${appointment.date}|${appointment.time}`;
  // Se marca al tocar "Recordar por WhatsApp" (el chat se abre en otra pestaña; el negocio decide si lo envía).
  function markReminded(appointment: { id: number; date: string; time: string }) {
    const id = reminderId(appointment);
    setReminded((current) => {
      if (current.includes(id)) return current;
      const next = [...current, id].slice(-200);
      writePref(remindedKey(slug), JSON.stringify(next));
      return next;
    });
  }

  // Historial: quién (este panel), cuándo y de qué estado a cuál. En Modo ejemplo vale solo mientras la pantalla siga abierta.
  function logChange(appointment: Appointment, from: string, to: string) {
    if (from === to) return;
    const entry: StatusLogEntry = { id: appointment.id, customer: appointment.customer, date: appointment.date, time: appointment.time, from, to, at: new Date().toISOString() };
    setStatusLog((current) => {
      const next = [entry, ...current].slice(0, MAX_LOG);
      if (!loadFailed) writePref(statusLogKey(slug), JSON.stringify(next));
      return next;
    });
  }

  function markReviewRequested(appointment: Appointment) {
    setReviewRequested((current) => {
      if (current.includes(appointment.id)) return current;
      const next = [...current, appointment.id].slice(-500);
      if (!loadFailed) writePref(reviewRequestedKey(slug), JSON.stringify(next));
      return next;
    });
  }

  // Archivar: el turno sale de la lista pero no se borra (ni de la base ni de las cuentas).
  // Con la base real se guarda en `archived_at`; en Modo ejemplo vale mientras la pantalla siga abierta.
  async function archiveAppointment(appointment: Appointment, archive = true) {
    setOpenMenuId(null);
    const successMessage = archive
      ? `Turno de ${appointment.customer} archivado: ya no aparece en la lista, pero no se borró.`
      : `Turno de ${appointment.customer} de vuelta en la lista.`;
    const update = (current: number[]) =>
      archive ? (current.includes(appointment.id) ? current : [...current, appointment.id]) : current.filter((id) => id !== appointment.id);

    if (loadFailed) {
      setArchived(update);
      logChange(appointment, archive ? stateLabel(appointment) : "Archivado", archive ? "Archivado" : stateLabel(appointment));
      setMessage(successMessage);
      return;
    }

    const saved = await saveChange(
      appointment.id,
      () => setArchivedInSupabase(appointment.id, archive ? new Date().toISOString() : null),
      (list) => list,
      successMessage
    );
    if (!saved) return;
    setArchived(update);
    // Si estaba archivado solo en este navegador, ya no hace falta recordarlo acá.
    const local = parseIds(readPref(archivedKey(slug))).filter((id) => id !== appointment.id);
    writePref(archivedKey(slug), local.length ? JSON.stringify(local) : null);
  }

  function goToShareCard() {
    chooseTab("business");
    // Cuando la pestaña ya está dibujada.
    setTimeout(() => document.getElementById("share-title")?.focus());
  }

  function goToCard(testId: string) {
    chooseTab("business");
    // Cuando la pestaña ya está dibujada.
    setTimeout(() => {
      const card = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
      card?.setAttribute("tabindex", "-1");
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ block: "start" });
    });
  }

  function chooseTab(next: Tab) {
    rememberedTabs.set(slug, next);
    setTab(next);
  }

  // Con el teclado, las flechas cambian de pestaña.
  function handleTabKey(event: KeyboardEvent<HTMLDivElement>) {
    const current = TABS.findIndex((item) => item.value === tab);
    const target = {
      ArrowLeft: (current + TABS.length - 1) % TABS.length,
      ArrowRight: (current + 1) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    }[event.key];

    if (target === undefined) return;

    event.preventDefault();
    chooseTab(TABS[target].value);
    tabButtons.current[TABS[target].value]?.focus();
  }

  // Al tocar un día de la semana se abre "Hoy" con los turnos de ese día.
  function openDay(date: string) {
    setSelectedDate(date);
    chooseTab("today");
    tabButtons.current.today?.focus();
  }

  // El menú "Más" se cierra con Escape o al tocar afuera.
  useEffect(() => {
    if (openMenuId === null) {
      return;
    }

    const menu = () => document.querySelector<HTMLElement>(`[data-menu="${openMenuId}"]`);
    // Con "click" (y no al apoyar el dedo): si se cerrara antes, la pantalla se correría
    // y el toque podría errarle al botón. Si se tocó el "Más" de otro turno, ese queda abierto.
    const handleClick = (event: MouseEvent) => {
      if (!menu()?.contains(event.target as Node)) {
        setOpenMenuId((current) => (current === openMenuId ? null : current));
      }
    };
    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      menu()?.querySelector<HTMLElement>("[aria-expanded]")?.focus();
      setOpenMenuId(null);
    };

    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [openMenuId]);

  // Atajos de teclado de "Hoy". No hacen nada mientras se escribe o hay una ventana abierta.
  useEffect(() => {
    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.closest?.('input, textarea, select, [contenteditable="true"], [role="tablist"], [role="dialog"]')) return;
      if (document.querySelector('[role="dialog"]')) return;

      if (event.key === "?") setIsHelpOpen((open) => !open);
      else if (event.key === "Escape") setIsHelpOpen(false);
      else if (tab !== "today") return;
      else if (event.key === "n" || event.key === "N") router.push(`/dashboard/${slug}/new-appointment`);
      else if (event.key === "ArrowLeft") setSelectedDate((date) => addDays(date, -1));
      else if (event.key === "ArrowRight") setSelectedDate((date) => addDays(date, 1));
      else if (event.key === "/") searchInput.current?.focus();
      else return;

      event.preventDefault();
    };

    document.addEventListener("keydown", handleKey);

    return () => document.removeEventListener("keydown", handleKey);
  }, [tab, slug, router]);

  // Al elegir algo del menú se cierra y el foco vuelve a "Más" del mismo turno.
  function chooseFromMenu(appointmentId: number, action: () => void) {
    document.querySelector<HTMLElement>(`[data-menu="${appointmentId}"] [aria-expanded]`)?.focus();
    setOpenMenuId(null);
    action();
  }

  // Las ventanas (eliminar y confirmar todos): Escape las cierra, Tab no sale de ellas
  // y al cerrar el foco vuelve al botón desde el que se abrieron.
  const dialog = useRef<HTMLDivElement>(null);
  const listTitle = useRef<HTMLHeadingElement>(null);
  const deletingId = appointmentToDelete?.id ?? null;
  const isDialogOpen = deletingId !== null || isConfirmingAll;

  function closeDeleteDialog() {
    const id = deletingId;
    setAppointmentToDelete(null);
    // Después de que la pantalla de atrás vuelve a estar activa.
    setTimeout(() => document.querySelector<HTMLElement>(`[data-menu="${id}"] [aria-expanded]`)?.focus());
  }

  function closeConfirmAllDialog() {
    setIsConfirmingAll(false);
    setTimeout(() => confirmAllButton.current?.focus());
  }

  useEffect(() => {
    if (!isDialogOpen) {
      return;
    }

    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setAppointmentToDelete(null);
        setIsConfirmingAll(false);
        setTimeout(() => {
          if (deletingId === null) confirmAllButton.current?.focus();
          else document.querySelector<HTMLElement>(`[data-menu="${deletingId}"] [aria-expanded]`)?.focus();
        });
        return;
      }
      if (event.key !== "Tab") return;

      const buttons = [...(dialog.current?.querySelectorAll<HTMLElement>("button") ?? [])];
      const current = buttons.indexOf(document.activeElement as HTMLElement);
      const next = current + (event.shiftKey ? -1 : 1);

      event.preventDefault();
      buttons[(next + buttons.length) % buttons.length]?.focus();
    };

    document.addEventListener("keydown", handleKey);

    return () => document.removeEventListener("keydown", handleKey);
  }, [isDialogOpen, deletingId]);

  // La pantalla solo cambia cuando la base confirma que guardó.
  // En modo ejemplo no se escribe nada: los turnos de ejemplo podrían pisar turnos reales.
  async function saveChange(
    appointmentId: number,
    send: () => ReturnType<typeof updateAppointmentInSupabase | typeof deleteAppointmentInSupabase>,
    apply: (list: Appointment[]) => Appointment[],
    successMessage: string,
    // Modo ejemplo: lo que respondería la base a este cambio (null si lo acepta).
    simulate?: () => string | null
  ) {
    setSavingIds((ids) => [...ids, appointmentId]);
    setSaveErrors((errors) => ({ ...errors, [appointmentId]: "" }));
    setRuleNotices((notices) => ({ ...notices, [appointmentId]: "" }));
    setMessage("");

    let outcome: SaveOutcome;
    if (loadFailed) {
      const rule = simulate?.() ?? null;
      outcome = rule ? { failure: rule, rejectedByRule: true } : { failure: EXAMPLE_MODE_FAILURE, rejectedByRule: false };
    } else {
      outcome = await getSaveOutcome(send());
    }
    const { failure } = outcome;

    setSavingIds((ids) => ids.filter((id) => id !== appointmentId));

    if (failure) {
      // La base no lo permite (turno con reseña, cerrado, que no se borra): su mensaje, tal cual, y se recarga el turno.
      if (outcome.rejectedByRule) {
        setRuleNotices((notices) => ({ ...notices, [appointmentId]: failure }));
        if (!loadFailed) void reloadAppointments();
      } else {
        setSaveErrors((errors) => ({ ...errors, [appointmentId]: failure }));
      }
      return false;
    }

    setDashboardAppointments(apply);
    setMessage(successMessage);
    if (!loadFailed) refreshLog();
    return true;
  }

  // Lo que la base respondería a un cambio de este turno (para el Modo ejemplo).
  const isReviewed = (appointment: Appointment) => reviewedIds.includes(appointment.id) || reviewRequested.includes(appointment.id);
  const simulateRule = (appointment: Appointment, kind: "change" | "delete") => () =>
    ruleRejection(appointment, kind, isReviewed(appointment), getTodayDate());

  function handleStatusChange(
    appointment: Appointment,
    status: Appointment["status"],
    successMessage = STATUS_MESSAGES[status]
  ) {
    const updated = { ...appointment, status };

    return saveChange(
      appointment.id,
      () => updateAppointmentInSupabase(updated),
      (list) => list.map((item) => (item.id === updated.id ? updated : item)),
      successMessage,
      simulateRule(appointment, "change")
    ).then((saved) => {
      if (saved) logChange(appointment, stateLabel(appointment), stateLabel(updated));
      return saved;
    });
  }

  // "No asistió" saca el turno de las reseñas; se puede deshacer.
  function handleNoShow(appointment: Appointment, noShow: boolean) {
    const noShowAt = noShow ? new Date().toISOString() : null;

    return saveChange(
      appointment.id,
      () => setNoShowInSupabase(appointment.id, noShowAt),
      (list) => list.map((item) => (item.id === appointment.id ? { ...item, noShowAt } : item)),
      noShow ? "Turno marcado como No asistió." : "Listo: el turno ya no figura como No asistió.",
      simulateRule(appointment, "change")
    ).then((saved) => {
      if (saved) logChange(appointment, stateLabel(appointment), stateLabel({ ...appointment, noShowAt }));
      return saved;
    });
  }

  // "Realizado" y "No asistió" se excluyen entre sí; con los dos en false, se deshace.
  function handleClosing(appointment: Appointment, mark: "done" | "noShow" | null, successMessage?: string) {
    const stamp = new Date().toISOString();
    const completedAt = mark === "done" ? stamp : null;
    const noShowAt = mark === "noShow" ? stamp : null;

    return saveChange(
      appointment.id,
      () => setClosingInSupabase(appointment.id, completedAt, noShowAt),
      (list) => list.map((item) => (item.id === appointment.id ? { ...item, completedAt, noShowAt } : item)),
      successMessage ??
        (mark === "done"
          ? "Turno marcado como Realizado."
          : mark === "noShow"
            ? "Turno marcado como No asistió."
            : "Listo: el turno quedó sin cerrar."),
      simulateRule(appointment, "change")
    ).then((saved) => {
      if (saved) logChange(appointment, stateLabel(appointment), stateLabel({ ...appointment, completedAt, noShowAt }));
      return saved;
    });
  }

  async function handleCloseDay(list: Appointment[]) {
    setIsClosingDay(false);
    const saved = await Promise.all(list.map((appointment) => handleClosing(appointment, "done", "")));
    const done = list.filter((_, index) => saved[index]).map((appointment) => appointment.id);
    setClosedDay(done);
    if (done.length) setMessage(`Se cerraron ${countAppointments(done.length)}.`);
  }

  async function handleUndoCloseDay() {
    const list = dashboardAppointments.filter((appointment) => closedDay.includes(appointment.id) && appointment.completedAt);
    setClosedDay([]);
    const saved = await Promise.all(list.map((appointment) => handleClosing(appointment, null, "")));
    setClosedDay(list.filter((_, index) => !saved[index]).map((appointment) => appointment.id));
    if (saved.some(Boolean)) setMessage("Listo: se deshizo el cierre del día.");
  }

  // Deja a la vista los turnos de ese día, sin búsqueda ni filtro que escondan alguno.
  function showDay(date: string) {
    setSelectedDate(date);
    clearFilters();
  }

  function clearRange() {
    setRangeFrom("");
    setRangeTo("");
  }

  function clearFilters() {
    setSearchTerm("");
    chooseStatus("all");
    chooseStaff(0);
    clearRange();
  }

  // Cada turno se guarda por separado: si alguno falla, los demás quedan confirmados.
  async function handleConfirmAll(list: Appointment[]) {
    setIsConfirmingAll(false);
    setBulkFailedIds([]);
    setOpenMenuId(null);
    showDay(getTodayDate());
    setTimeout(() => listTitle.current?.focus());

    const saved = await Promise.all(
      list.map((appointment) => handleStatusChange(appointment, "confirmed", ""))
    );
    const done = saved.filter(Boolean).length;

    setBulkFailedIds(list.filter((_, index) => !saved[index]).map((appointment) => appointment.id));

    if (done > 0) {
      setMessage(
        done === 1 ? "Se confirmó 1 turno correctamente." : `Se confirmaron ${done} turnos correctamente.`
      );
    }
  }

  function goToAppointment(next: Appointment) {
    showDay(next.date);
    setHighlightId(next.id);
    // Cuando ya está dibujado el día de ese turno.
    setTimeout(() => {
      const card = document.getElementById(`turno-${next.id}`);
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ block: "center" });
    });
  }

  function handleDeleteAppointment(appointmentId: number) {
    setAppointmentToDelete(null);
    const appointment = dashboardAppointments.find((item) => item.id === appointmentId);

    return saveChange(
      appointmentId,
      () => deleteAppointmentInSupabase(appointmentId),
      (list) => list.filter((item) => item.id !== appointmentId),
      "Turno eliminado correctamente.",
      appointment && simulateRule(appointment, "delete")
    );
  }

  // Los turnos del rango elegido (sin rango, todos), de cualquier estado, del más viejo al más nuevo.
  const rangeActive = Boolean(rangeFrom || rangeTo);
  const rangeInverted = Boolean(rangeFrom && rangeTo && rangeFrom > rangeTo);
  const rangeAppointments = dashboardAppointments.filter((appointment) =>
    inDateRange(appointment.date, rangeFrom, rangeTo)
  );

  function handleDownloadCsv() {
    const rows = [...rangeAppointments]
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
      .map((appointment) => [
        appointment.date,
        appointment.time,
        appointment.customer,
        appointment.customerPhone ?? "",
        dashboardServices.find((service) => service.id === appointment.serviceId)?.name ?? "",
        dashboardStaff.find((employee) => employee.id === appointment.staffId)?.name ?? "",
        STATUS_NAMES[appointment.status],
      ]);

    // En modo ejemplo el nombre lo avisa, para que no se confunda con los turnos reales.
    const kind = loadFailed ? "turnos-de-ejemplo" : "turnos";

    const suffix = rangeActive ? `_${rangeFrom || "inicio"}_a_${rangeTo || "hoy"}` : "";

    downloadCsv(`${kind}-${slug}-${getTodayDate()}${suffix}.csv`, [
      ["Fecha", "Hora", "Clienta", "Teléfono", "Servicio", "Profesional", "Estado"],
      ...rows,
    ]);
  }

  const activeAppointments = dashboardAppointments.filter(
    (appointment) => appointment.status !== "cancelled"
  );

  const todayAppointments = activeAppointments.filter(
    (appointment) => appointment.date === selectedDate
  );

  function revenueOf(appointmentList: Appointment[]) {
    return appointmentList.reduce((total, appointment) => {
      const service = dashboardServices.find(
        (service) => service.id === appointment.serviceId
      );

      return total + (service?.price ?? 0);
    }, 0);
  }

  // Con la columna `completed_at`, la facturación y los clientes cuentan solo lo realizado.
  const closing = !loadFailed && tracksClosing(dashboardAppointments);
  const durationOf = (serviceId: number) => dashboardServices.find((service) => service.id === serviceId)?.duration ?? 0;
  const stateOf = (appointment: Appointment) => closingState(appointment, durationOf(appointment.serviceId));
  const inState = (list: Appointment[], state: ClosingState) => list.filter((appointment) => stateOf(appointment) === state);
  const billed = (list: Appointment[]) => (closing ? inState(list, "done") : list);

  const todayRevenue = revenueOf(billed(todayAppointments));

  // Turnos sin cerrar de cualquier día, el más reciente primero.
  const toClose = closing ? inState(dashboardAppointments, "unclosed").sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)) : [];
  const thisMonday = mondayOf(getTodayDate());
  const lastWeek = dashboardAppointments.filter(
    (appointment) => appointment.date >= addDays(thisMonday, -7) && appointment.date < thisMonday
  );
  const weekDone = closing ? inState(lastWeek, "done") : [];
  const weekUnclosed = closing ? inState(lastWeek, "unclosed").length : 0;
  const showWeek = closing && weekSeen !== thisMonday && !weekDismissed && weekDone.length + weekUnclosed > 0;

  // Comparación real con el día anterior al que se mira. Si ese día no facturó, no se muestra.
  const previousDate = addDays(selectedDate, -1);
  const previousRevenue = revenueOf(
    billed(activeAppointments.filter((appointment) => appointment.date === previousDate))
  );
  const revenueChange = previousRevenue
    ? Math.round(((todayRevenue - previousRevenue) / previousRevenue) * 100)
    : null;
  const comparedWith = selectedDate === getTodayDate() ? "ayer" : "el día anterior";

  const uniqueTodayCustomers = new Set(
    billed(todayAppointments).map((appointment) => appointment.customer)
  ).size;

  const cancelledTodayAppointments = dashboardAppointments.filter(
    (appointment) =>
      appointment.date === selectedDate &&
      appointment.status === "cancelled"
  );

  const dayAppointments = dashboardAppointments.filter(
    (appointment) => appointment.date === selectedDate
  );

  const dayToClose = closing ? inState(dayAppointments, "unclosed").sort((a, b) => a.time.localeCompare(b.time)) : [];
  const canUndoDay = dashboardAppointments.some(
    (appointment) => appointment.date === selectedDate && closedDay.includes(appointment.id) && appointment.completedAt
  );

  // Un profesional recordado que ya no está no filtra nada.
  const activeStaffFilter = dashboardStaff.some((member) => member.id === staffFilter) ? staffFilter : 0;

  // "Realizados" y "No asistieron" solo si la base guarda esas marcas.
  const statusChoices = STATUS_FILTERS.filter(
    (filter) =>
      (filter.value !== "done" || closing) &&
      (filter.value !== "noShow" || dashboardAppointments.some((appointment) => appointment.noShowAt !== undefined))
  );
  const activeStatus = statusChoices.some((filter) => filter.value === statusFilter) ? statusFilter : "all";

  // Con un rango de fechas la lista muestra todos esos días; sin rango, el día que se está mirando.
  const listBase = rangeActive ? rangeAppointments : dayAppointments;
  const filteredAppointments = listBase.filter(
    (appointment) =>
      (showArchived || !archived.includes(appointment.id)) &&
      matchesStatus(appointment, activeStatus) &&
      (!activeStaffFilter || appointment.staffId === activeStaffFilter) &&
      matchesSearch(appointment, searchTerm)
  );

  // Historial: el de la base si se pudo leer; si no (o en Modo ejemplo), lo anotado en este navegador.
  const shownLog = dbLogRows ? dbLogRows.map((row) => logEntryFromDb(row, dashboardAppointments)) : statusLog;

  // Archivados de los días que se miran: se ven solo con "Ver archivados".
  const archivedHere = listBase.filter((appointment) => archived.includes(appointment.id)).length;

  const activeFilters = [
    searchTerm.trim() && { key: "search", label: `Búsqueda: ${searchTerm.trim()}`, remove: () => setSearchTerm("") },
    activeStatus !== "all" && {
      key: "status",
      label: `Estado: ${statusChoices.find((filter) => filter.value === activeStatus)?.label}`,
      remove: () => chooseStatus("all"),
    },
    activeStaffFilter !== 0 && {
      key: "staff",
      label: `Profesional: ${dashboardStaff.find((member) => member.id === activeStaffFilter)?.name}`,
      remove: () => chooseStaff(0),
    },
    rangeActive && {
      key: "range",
      label: `Fechas: ${rangeFrom ? formatDateShort(rangeFrom) : "inicio"} al ${rangeTo ? formatDateShort(rangeTo) : "final"}`,
      remove: clearRange,
    },
  ].filter((chip) => !!chip);

  const sortedAppointments = [...filteredAppointments].sort((a, b) => {
    const dateA = new Date(`${a.date}T${a.time}`);
    const dateB = new Date(`${b.date}T${b.time}`);

    return dateA.getTime() - dateB.getTime();
  });

  // Siempre "hoy" o "mañana" de verdad, aunque en el panel se esté mirando otro día.
  const reminderDate = reminder.day === "hoy" ? getTodayDate() : addDays(getTodayDate(), 1);
  const reminderAppointments = dashboardAppointments
    .filter(
      (appointment) =>
        appointment.date === reminderDate && appointment.status !== "cancelled"
    )
    .sort((a, b) => a.time.localeCompare(b.time));

  // Un conflicto = misma persona, mismo día y misma hora con más de un turno activo. Se muestra
  // una sola vez (no una por cada turno que choca) y solo de hoy en adelante.
  const scheduleConflicts = Object.values(
    dashboardAppointments
      .filter((appointment) => appointment.status !== "cancelled" && appointment.date >= getTodayDate())
      .reduce<Record<string, { id: string; staffId: number; date: string; time: string; count: number }>>((groups, appointment) => {
        const key = `${appointment.staffId}|${appointment.date}|${formatTime(appointment.time)}`;
        const group = groups[key] ?? { id: key, staffId: appointment.staffId, date: appointment.date, time: appointment.time, count: 0 };
        group.count += 1;
        groups[key] = group;
        return groups;
      }, {})
  )
    .filter((group) => group.count > 1)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  // Siempre los de hoy de verdad, aunque en el panel se esté mirando otro día.
  const todayPending = dashboardAppointments
    .filter((appointment) => appointment.date === getTodayDate() && appointment.status === "pending")
    .sort((a, b) => a.time.localeCompare(b.time));
  const isConfirmingPending = todayPending.some((appointment) => savingIds.includes(appointment.id));
  const bulkFailures = todayPending.filter(
    (appointment) => bulkFailedIds.includes(appointment.id) && saveErrors[appointment.id]
  ).length;
  const upcoming = findUpcoming(dashboardAppointments);
  const nextAppointment = upcoming[0];
  const now = new Date();

  // Cada paso se tilda según lo cargado. Un negocio que ya junta varios turnos está en marcha,
  // aunque el link no se haya copiado desde este navegador.
  const firstSteps = [
    {
      id: "services",
      title: "Cargar tus servicios",
      help: "Con su precio y duración. Por ahora los carga quien te dio el alta.",
      done: dashboardServices.length > 0,
      action: "Ver servicios",
      href: `/dashboard/${slug}/settings/services`,
    },
    {
      id: "staff",
      title: "Cargar tu personal y sus horarios",
      help: "Quiénes atienden y a qué hora. Por ahora los carga quien te dio el alta.",
      done:
        dashboardStaff.length > 0 &&
        dashboardStaff.every((employee) => employee.workingHours.start && employee.workingHours.end),
      action: "Ver personal",
      href: `/dashboard/${slug}/settings/staff`,
    },
    {
      id: "share",
      title: "Compartir tu página",
      help: "Copiá el link y ponelo en Instagram o mandalo por WhatsApp.",
      done: hasShared || dashboardAppointments.length >= 3,
      action: "Ir a compartir",
      onClick: goToShareCard,
    },
    {
      id: "booking",
      title: "Hacer una reserva de prueba",
      help: "Reservá desde tu página como si fueras cliente y mirá cómo aparece acá.",
      done: dashboardAppointments.length > 0,
      action: "Abrir mi página",
      href: `/site/${slug}/services`,
    },
  ];
  // En modo ejemplo no se muestra: los datos no son los del negocio.
  const showFirstSteps = !loadFailed && firstSteps.some((step) => !step.done);

  // Modo ejemplo de un negocio de muestra: turnos, mes, reseñas y avance inventados.
  const showSample = Boolean(loadFailed) && site !== undefined && tieneDatosDeEjemplo(site);

  const pageChecklist = isLoaded && (!loadFailed || showSample) && (
    <PageChecklist
      example={showSample}
      slug={slug}
      businessId={businessId}
      hasServices={dashboardServices.length > 0}
      hasStaff={dashboardStaff.length > 0}
      hasHours={dashboardStaff.length > 0 && dashboardStaff.every((member) => member.workingHours.start && member.workingHours.end)}
      onGoTo={goToCard}
    />
  );

  const dateNav = (
    <div
      data-testid="date-nav"
      className="grid grid-cols-[2.75rem_1fr_2.75rem_auto] items-center gap-2 sm:flex sm:flex-wrap sm:gap-3"
    >
      <button
        type="button"
        onClick={() => setSelectedDate(addDays(selectedDate, -1))}
        className="order-1 ui-btn ui-btn-sm ui-btn-outline font-medium max-sm:!px-0 sm:!px-4"
      >
        <span aria-hidden="true" className="sm:hidden">‹</span>
        <span className="max-sm:sr-only">← Día anterior</span>
      </button>

      <span className="panel-card order-2 flex min-h-11 items-center justify-center !rounded-full px-3 py-2 text-sm font-semibold text-[var(--ui-accent)]">
        {formatDateShort(selectedDate)}
      </span>

      <button
        type="button"
        onClick={() => setSelectedDate(addDays(selectedDate, 1))}
        className="order-3 ui-btn ui-btn-sm ui-btn-outline font-medium max-sm:!px-0 sm:!px-4"
      >
        <span aria-hidden="true" className="sm:hidden">›</span>
        <span className="max-sm:sr-only">Día siguiente →</span>
      </button>

      <button
        type="button"
        onClick={() => setSelectedDate(getTodayDate())}
        className="order-4 ui-btn ui-btn-sm panel-btn-accent max-sm:!px-3"
      >
        Ir a hoy
      </button>
    </div>
  );

  useEffect(() => {
    if (showWeek) writePref(weeklySummaryKey(slug), thisMonday);
  }, [showWeek, slug, thisMonday]);

  if (!isLoaded) {
    return (
      <main className="theme-dark panel-page min-h-screen px-4 py-6 sm:px-6 sm:py-8">
        <PanelSkeleton label="Cargando panel..." />
      </main>
    );
  }

  return (
    <main className="theme-dark panel-page relative min-h-screen px-4 py-6 sm:px-6 sm:py-8">
      {/* Resplandor violeta y coral de TurnoFlow, solo arriba */}
      <div aria-hidden="true" className="ui-glow !bottom-auto h-96" />

      {site?.example && (
        <p data-testid="example-panel" className="ui-card relative mx-auto mb-4 max-w-6xl px-4 py-2 text-sm font-semibold print:hidden">
          Negocio de ejemplo: es ficticio y sirve para probar el panel.
        </p>
      )}

      <InstallHint className="relative mx-auto mb-4 max-w-6xl" />

      <PrintAgenda
        businessName={site?.name ?? "Agenda"}
        date={printScope === "week" ? mondayOf(getTodayDate()) : printScope === "today" ? getTodayDate() : selectedDate}
        to={printScope === "week" ? addDays(mondayOf(getTodayDate()), 6) : undefined}
        appointments={
          printScope === "week"
            ? dashboardAppointments.filter((appointment) => appointment.date >= mondayOf(getTodayDate()) && appointment.date <= addDays(mondayOf(getTodayDate()), 6))
            : printScope === "today"
              ? dashboardAppointments.filter((appointment) => appointment.date === getTodayDate())
              : dayAppointments
        }
        services={dashboardServices}
        staff={dashboardStaff}
      />

      {appointmentToDelete && (
        <div className="ui-fade fixed left-0 top-0 z-50 flex h-screen w-screen items-center justify-center bg-black/60 px-6">
          <div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            aria-describedby="delete-text"
            className="panel-card ui-pop max-h-full w-full max-w-md overflow-y-auto p-6 shadow-xl"
          >
            <h2 id="delete-title" className="text-xl font-bold text-white">
              ¿Eliminar este turno?
            </h2>

            <p id="delete-text" className="mt-3 break-words text-[var(--ui-muted)]">
              Vas a eliminar para siempre el turno de{" "}
              <span className="font-semibold text-white">
                {appointmentToDelete.customer}
              </span>{" "}
              ({formatDateShort(appointmentToDelete.date)} a las{" "}
              {formatTime(appointmentToDelete.time)}). No se puede deshacer.
            </p>

            {appointmentToDelete.status !== "cancelled" && (
              <p className="mt-2 text-sm text-[var(--ui-muted)]">
                Si solo se suspende, usá “Cancelar turno”: así queda registrado.
              </p>
            )}

            <div className="theme-panel mt-6 grid grid-cols-2 gap-3 sm:flex sm:justify-end">
              <button
                type="button"
                autoFocus
                onClick={closeDeleteDialog}
                className="ui-btn ui-btn-sm ui-btn-outline"
              >
                No, volver
              </button>

              <button
                type="button"
                onClick={() => {
                  handleDeleteAppointment(appointmentToDelete.id);
                  // El turno desaparece: el foco queda en la lista y no se pierde.
                  setTimeout(() => listTitle.current?.focus());
                }}
                className="ui-btn ui-btn-sm panel-btn-delete"
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
      {isConfirmingAll && (
        <div className="ui-fade fixed left-0 top-0 z-50 flex h-screen w-screen items-center justify-center bg-black/60 px-6">
          <div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-all-title"
            aria-describedby="confirm-all-text"
            className="panel-card ui-pop max-h-full w-full max-w-md overflow-y-auto p-6 shadow-xl"
          >
            <h2 id="confirm-all-title" className="text-xl font-bold text-white">
              ¿Confirmar {countAppointments(todayPending.length)} de hoy?
            </h2>

            <ul className="mt-3 space-y-1 text-[var(--ui-muted)]">
              {todayPending.map((appointment) => (
                <li key={appointment.id} className="break-words">
                  <span className="font-semibold text-white">{formatTime(appointment.time)}</span>{" "}
                  {appointment.customer}
                </li>
              ))}
            </ul>

            <p id="confirm-all-text" className="mt-3 text-sm text-[var(--ui-muted)]">
              Confirmar no envía ningún aviso: usá “WhatsApp” en el menú “Más” de cada turno.
            </p>

            <div className="theme-panel mt-6 grid grid-cols-2 gap-3 sm:flex sm:justify-end">
              <button
                type="button"
                autoFocus
                onClick={closeConfirmAllDialog}
                className="ui-btn ui-btn-sm ui-btn-outline"
              >
                No, volver
              </button>

              <button
                type="button"
                onClick={() => handleConfirmAll(todayPending)}
                disabled={isConfirmingPending || todayPending.length === 0}
                className="ui-btn ui-btn-sm ui-btn-primary disabled:cursor-wait disabled:opacity-60"
              >
                Sí, confirmar
              </button>
            </div>
          </div>
        </div>
      )}
      <section inert={isDialogOpen} className="relative mx-auto max-w-6xl max-sm:pb-24">
        {loadFailed ? (
          // Una línea que siempre se ve; el motivo y "Reintentar" se despliegan con "Detalles".
          <div data-testid="demo-strip" className="mb-3 rounded-2xl border border-amber-300/40 bg-amber-300/10 px-3 py-1 text-sm text-amber-200">
            <div className="flex min-h-11 items-center justify-between gap-2">
              <p className="min-w-0 truncate font-semibold">⚠ Modo ejemplo · datos de muestra</p>
              <button
                type="button"
                aria-expanded={showDemoDetails}
                aria-controls="demo-details"
                onClick={() => setShowDemoDetails((open) => !open)}
                className="flex min-h-11 shrink-0 items-center px-2 text-sm font-semibold underline"
              >
                {showDemoDetails ? "Ocultar" : "Detalles"}
              </button>
            </div>
            {showDemoDetails && (
              <div id="demo-details" className="pb-2">
                <p>No se está usando Supabase: se muestran datos de ejemplo y los cambios no se guardan.</p>
                <p className="mt-1 text-xs">Motivo: {loadFailed}</p>
                <button type="button" onClick={() => window.location.reload()} className="ui-btn ui-btn-sm ui-btn-outline mt-2">
                  Reintentar
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="max-sm:sr-only mb-3 inline-block rounded-full border border-emerald-300/30 bg-emerald-300/10 px-3 py-1 text-xs font-semibold text-emerald-200">
            ✔ Datos reales de Supabase
          </p>
        )}

        <header className="flex flex-col gap-3 sm:gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            {/* El título dice las dos cosas: qué pantalla es y de qué negocio. */}
            <h1>
              <span className="panel-eyebrow">Panel del negocio</span>{" "}
              <span className="mt-1 block break-words text-[2rem] font-extrabold leading-tight tracking-tight sm:mt-2 sm:text-5xl">
                {site?.name}
              </span>
            </h1>

            <div className="mt-1 flex items-center justify-between gap-2 sm:mt-2">
              <p data-testid="panel-today" className="text-sm text-[var(--ui-muted)] sm:text-base">
                Hoy es {dateForMessage(getTodayDate())}
              </p>

              {/* Solo en el celular y en "Hoy". Los márgenes negativos dan 44px para el dedo sin sumar alto. */}
              {tab === "today" && (
                <button
                  type="button"
                  aria-expanded={isSummaryOpen}
                  aria-controls="today-summary"
                  onClick={() => setIsSummaryOpen((open) => !open)}
                  className="-my-3 flex min-h-11 shrink-0 items-center px-2 text-sm font-semibold text-[var(--ui-accent)] underline underline-offset-4 sm:hidden"
                >
                  Resumen {isSummaryOpen ? "▴" : "▾"}
                </button>
              )}
            </div>
          </div>

          <nav
            aria-label="Acciones del panel"
            className="flex gap-2 sm:flex-wrap sm:gap-3 lg:shrink-0"
          >
            <Link
              href={`/dashboard/${slug}/new-appointment`}
              className="ui-btn ui-btn-primary max-sm:min-w-0 max-sm:flex-1 max-sm:whitespace-nowrap max-sm:!px-3"
            >
              + Nuevo turno
            </Link>

            <Link
              href={`/dashboard/${slug}/settings`}
              className="ui-btn ui-btn-outline !px-4 max-sm:shrink-0 max-sm:!px-2.5 max-sm:text-sm"
            >
              Configuración
            </Link>

            <div className="flex empty:hidden max-sm:shrink-0 [&>button]:min-h-12 [&>button]:w-full [&>button]:rounded-full [&>button]:border-[var(--ui-border-strong)] [&>button]:px-4 [&>button]:text-[var(--ui-text)] max-sm:[&>button]:!px-2.5 max-sm:[&>button]:text-sm">
              <SignOutButton />
            </div>
          </nav>
        </header>

        <div
          role="tablist"
          aria-label="Vistas del panel"
          onKeyDown={handleTabKey}
          data-testid="panel-tabbar" className="panel-card mt-6 grid grid-cols-5 gap-1 !rounded-full p-1 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-30 max-sm:mt-0 max-sm:!rounded-none max-sm:border-x-0 max-sm:border-b-0 max-sm:bg-[var(--tf-surface)] max-sm:px-2 max-sm:pb-[calc(0.25rem+env(safe-area-inset-bottom))] sm:mt-8 sm:inline-grid sm:min-w-[38rem]"
        >
          {TABS.map((item) => (
            <button
              key={item.value}
              ref={(element) => {
                tabButtons.current[item.value] = element;
              }}
              type="button"
              role="tab"
              id={`tab-${item.value}`}
              aria-selected={tab === item.value}
              aria-controls={tab === item.value ? `panel-${item.value}` : undefined}
              tabIndex={tab === item.value ? 0 : -1}
              onClick={() => chooseTab(item.value)}
              aria-describedby={
                item.value === "today" && todayPending.length > 0 ? "today-pending-description" : undefined
              }
              className={`relative flex min-h-11 items-center justify-center gap-1 whitespace-nowrap rounded-full px-1 py-2 text-sm font-semibold transition max-sm:min-h-14 max-sm:flex-col max-sm:gap-0.5 max-[360px]:text-xs sm:gap-2 sm:px-2 sm:text-sm ${
                tab === item.value
                  ? "panel-selected"
                  : "text-[var(--ui-muted)] hover:bg-white/10"
              }`}
            >
              <Icon name={item.icon} className="h-5 w-5 sm:hidden" />
              {item.label}
              {item.value === "today" && todayPending.length > 0 && (
                <span aria-hidden="true" data-testid="pending-badge" className="panel-badge max-sm:absolute max-sm:right-2 max-sm:top-1">
                  {todayPending.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {todayPending.length > 0 && (
          <span id="today-pending-description" className="sr-only">
            {countAppointments(todayPending.length)} de hoy sin confirmar
          </span>
        )}

        {freePlan && !loadFailed && <PlanUsageBar {...freePlan} />}

        {showWeek && (
          <div data-testid="week-summary" role="status" className="panel-card mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="min-w-0">
              La semana pasada: {weekDone.length === 1 ? "1 turno realizado" : `${weekDone.length} turnos realizados`},{" "}
              {formatPrice(revenueOf(weekDone))} facturados, {weekUnclosed} sin cerrar.
            </p>
            <button type="button" onClick={() => setWeekDismissed(true)} className="ui-btn ui-btn-sm ui-btn-outline">
              Entendido
            </button>
          </div>
        )}

        {toClose.length > 0 && (
          <div data-testid="to-close" className="theme-panel mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4">
            <p className="min-w-0 text-amber-200">
              Tenés {countAppointments(toClose.length)} por cerrar. Cerralos para que tus estadísticas sean reales.
            </p>
            <button
              type="button"
              onClick={() => {
                chooseTab("today");
                showDay(toClose[0].date);
                // Cuando ya está dibujado ese día.
                setTimeout(() => {
                  const target = document.querySelector<HTMLElement>('[data-testid="close-day"] button');
                  target?.focus({ preventScroll: true });
                  target?.scrollIntoView({ block: "center" });
                });
              }}
              className="ui-btn ui-btn-sm ui-btn-primary"
            >
              Cerrar turnos
            </button>
          </div>
        )}

        {message && (
          <div className="ui-appear mt-4 rounded-2xl border border-emerald-300/30 bg-emerald-400/10 p-4 text-emerald-300">
            {message}
          </div>
        )}

        <div
          key={tab}
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          className="ui-tab-in mt-4 sm:mt-8"
        >
          {tab === "today" && (
            <>
              {showFirstSteps && <FirstSteps steps={firstSteps} />}
              {/* "Completá tu página": arriba si el día no tiene turnos; si los tiene, justo después de la lista
                  (antes de los recordatorios), para que el primer turno siga entrando en la primera pantalla. */}
              {dayAppointments.length === 0 && pageChecklist}

              <TodaySummary
                shownOnPhone={isSummaryOpen}
                today={getTodayDate()}
                upcoming={upcoming.slice(0, 3)}
                gaps={freeGaps(dashboardAppointments, dashboardServices, dashboardStaff, getTodayDate(), now.getHours() * 60 + now.getMinutes())}
                pending={todayPending.length}
                income={estimatedIncome(dashboardAppointments, dashboardServices, getTodayDate())}
                newAppointmentHref={`/dashboard/${slug}/new-appointment`}
                onOpenAppointment={goToAppointment}
                onShowPending={() => {
                  showDay(getTodayDate());
                  setStatusFilter("pending");
                  setTimeout(() => listTitle.current?.focus());
                }}
                onShowToday={() => {
                  showDay(getTodayDate());
                  setTimeout(() => listTitle.current?.focus());
                }}
              />

              {dateNav}

              <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-6 sm:gap-5 xl:grid-cols-4">
                <div className="panel-card panel-stat">
                  <p className="panel-stat-label">{closing ? "Facturado hoy" : "Facturación hoy"}</p>

                  <h2 className="panel-stat-value">
                    <span className="ui-gradient-text">{formatPrice(todayRevenue)}</span>
                  </h2>

                  {closing && (
                    <ClosingTotals
                      testId="today-closing"
                      expected={revenueOf(inState(todayAppointments, "expected"))}
                      unclosed={revenueOf(inState(todayAppointments, "unclosed"))}
                    />
                  )}

                  {revenueChange !== null && (
                    <p
                      data-testid="revenue-change"
                      className={`mt-2 text-sm ${revenueChange < 0 ? "text-amber-300" : "text-emerald-300"}`}
                    >
                      {revenueChange === 0
                        ? `Igual que ${comparedWith}`
                        : `${revenueChange > 0 ? "+" : ""}${revenueChange}% que ${comparedWith}`}
                    </p>
                  )}
                </div>

                <div className="panel-card panel-stat">
                  <p className="panel-stat-label">Turnos de hoy</p>

                  <h2 className="panel-stat-value">
                    {todayAppointments.length}
                  </h2>

                  <p className="panel-stat-note">
                    Turnos registrados
                  </p>
                </div>

                <div className="panel-card panel-stat">
                  <p className="panel-stat-label">Clientes atendidos</p>

                  <h2 className="panel-stat-value">
                    {uniqueTodayCustomers}
                  </h2>

                  <p className="panel-stat-note">
                    {closing ? "Con turno realizado" : "Clientes únicos"}
                  </p>
                </div>

                <div className="panel-card panel-stat">
                  <p className="panel-stat-label">Cancelados hoy</p>

                  <h2 data-testid="today-cancelled" className="panel-stat-value text-yellow-300">
                    {cancelledTodayAppointments.length}
                  </h2>

                  <p className="panel-stat-note">
                    Turnos cancelados
                  </p>
                </div>
              </div>

              {scheduleConflicts.length > 0 && (
                <details data-testid="schedule-alerts" className="mt-4 rounded-2xl border border-red-400/30 bg-red-400/10 px-4 py-3 sm:mt-6">
                  <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-red-200">
                    <span aria-hidden="true">⚠</span>
                    {scheduleConflicts.length === 1 ? "1 alerta de agenda" : `${scheduleConflicts.length} alertas de agenda`}
                    <span className="text-sm font-normal text-[var(--ui-muted)] underline">ver</span>
                  </summary>

                  <ul className="mt-2 space-y-2">
                    {scheduleConflicts.map((conflict) => {
                      const employee = dashboardStaff.find((staff) => staff.id === conflict.staffId);
                      return (
                        <li key={conflict.id} data-testid="schedule-alert" className="rounded-xl bg-black/30 px-3 py-2 text-sm">
                          <span className="font-semibold text-red-200">Dos turnos a la vez: </span>
                          <span className="text-[var(--ui-muted)]">
                            {employee?.name ?? "Alguien del equipo"} tiene {conflict.count} turnos el {formatDateLong(conflict.date).toLowerCase()} a las {formatTime(conflict.time)}.
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              )}

              <div className="panel-card mt-4 min-w-0 p-4 sm:mt-6 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 ref={listTitle} tabIndex={-1} className="panel-title">
                    Turnos registrados
                  </h2>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsHelpOpen((open) => !open)}
                      aria-expanded={isHelpOpen}
                      aria-label="Atajos de teclado"
                      title="Atajos de teclado (?)"
                      className="ui-btn ui-btn-sm ui-btn-outline !px-4 font-medium max-sm:hidden"
                    >
                      ?
                    </button>

                    <button
                      type="button"
                      onClick={() => { flushSync(() => setPrintScope(null)); window.print(); }}
                      disabled={dayAppointments.every((appointment) => appointment.status === "cancelled")}
                      title={`Imprimir la agenda del ${formatDateShort(selectedDate)}`}
                      className="ui-btn ui-btn-sm ui-btn-outline !px-3 font-medium max-sm:hidden sm:!px-4 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Imprimir agenda
                    </button>

                    <button
                      type="button"
                      onClick={() => setRangeOpen((open) => !open)}
                      aria-expanded={rangeOpen}
                      aria-controls="range-filter"
                      className="ui-btn ui-btn-sm ui-btn-outline !px-3 font-medium sm:!px-4"
                    >
                      Fechas{rangeActive ? " ✓" : ""}
                    </button>

                    <button
                      type="button"
                      onClick={freePlan ? () => setShowCsvLocked((open) => !open) : handleDownloadCsv}
                      disabled={rangeAppointments.length === 0}
                      aria-label="Descargar CSV"
                      className="ui-btn ui-btn-sm ui-btn-outline !px-3 font-medium sm:!px-4 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {/* En el celular entra "CSV" nomás, para que los botones no pasen a otra fila */}
                      <span aria-hidden="true" className="sm:hidden">CSV</span>
                      <span aria-hidden="true" className="max-sm:hidden">Descargar CSV</span>
                    </button>
                  </div>
                </div>

                {isHelpOpen && <ShortcutsHelp />}

                {freePlan && showCsvLocked && <PaidFeatureCard title="Descargar turnos (CSV)" />}

                {(rangeOpen || rangeActive) && (
                  <div id="range-filter" data-testid="range-filter" className="panel-item mt-3 p-3 sm:p-4">
                    {rangeOpen && (
                      <>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block text-sm font-semibold">
                            Desde
                            <input
                              type="date"
                              name="range-from"
                              value={rangeFrom}
                              onChange={(event) => setRangeFrom(event.target.value)}
                              className="ui-field panel-field mt-1"
                            />
                          </label>

                          <label className="block text-sm font-semibold">
                            Hasta
                            <input
                              type="date"
                              name="range-to"
                              value={rangeTo}
                              onChange={(event) => setRangeTo(event.target.value)}
                              className="ui-field panel-field mt-1"
                            />
                          </label>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {([
                            ["week", "Esta semana"],
                            ["month", "Este mes"],
                            ["lastMonth", "Mes pasado"],
                          ] as [RangePreset, string][]).map(([preset, label]) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                const range = presetRange(preset, getTodayDate());
                                setRangeFrom(range.from);
                                setRangeTo(range.to);
                              }}
                              className="ui-btn ui-btn-sm ui-btn-outline !px-3 font-medium"
                            >
                              {label}
                            </button>
                          ))}

                          <button
                            type="button"
                            onClick={() => {
                              setRangeFrom("");
                              setRangeTo("");
                            }}
                            disabled={!rangeActive}
                            className="ui-btn ui-btn-sm ui-btn-outline !px-3 font-medium disabled:opacity-60"
                          >
                            Todos los turnos
                          </button>
                        </div>
                      </>
                    )}

                    {rangeInverted ? (
                      <p role="alert" data-testid="range-error" className="mt-3 text-sm font-semibold text-red-300">
                        La fecha «Desde» es posterior a «Hasta».
                      </p>
                    ) : (
                      <p role="status" data-testid="range-summary" className="mt-3 text-sm text-[var(--ui-muted)]">
                        {rangeActive
                          ? `Del ${rangeFrom ? formatDateShort(rangeFrom) : "primer turno"} al ${rangeTo ? formatDateShort(rangeTo) : "último turno"}: `
                          : "Todos los turnos: "}
                        <strong className="text-[var(--ui-text)]">{countAppointments(rangeAppointments.length)}</strong> ·{" "}
                        <strong className="text-[var(--ui-text)]">
                          {formatPrice(revenueOf(billed(rangeAppointments.filter((appointment) => appointment.status !== "cancelled"))))}
                        </strong>{" "}
                        {closing
                          ? `facturado (realizados). Previsto: ${formatPrice(revenueOf(inState(rangeAppointments, "expected")))}. Falta cerrar: ${formatPrice(revenueOf(inState(rangeAppointments, "unclosed")))}.`
                          : "de facturación (sin contar cancelados)."}
                      </p>
                    )}
                  </div>
                )}

                {(todayPending.length > 0 || nextAppointment) && (
                  <div data-testid="pending-summary" className="mt-4 flex flex-col gap-2">
                    <div className="theme-panel flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                      {todayPending.length > 0 && (
                        <button
                          ref={confirmAllButton}
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            setIsConfirmingAll(true);
                          }}
                          disabled={isConfirmingPending}
                          className="ui-btn ui-btn-sm ui-btn-primary !px-3 disabled:cursor-wait disabled:opacity-60"
                        >
                          <span aria-hidden="true" className="panel-badge shrink-0">
                            {todayPending.length}
                          </span>
                          Confirmar todos los pendientes de hoy
                        </button>
                      )}

                      {nextAppointment && (
                        <button
                          type="button"
                          onClick={() => goToAppointment(nextAppointment)}
                          className="ui-btn ui-btn-sm ui-btn-outline !px-3 font-medium"
                        >
                          Próximo turno:{" "}
                          {nextAppointment.date === getTodayDate()
                            ? "hoy"
                            : formatDateShort(nextAppointment.date)}{" "}
                          {formatTime(nextAppointment.time)} →
                        </button>
                      )}
                    </div>

                    {bulkFailures > 0 && (
                      <p
                        role="alert"
                        data-testid="bulk-error"
                        className="ui-appear rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-semibold text-red-300"
                      >
                        No se pudo confirmar {countAppointments(bulkFailures)}. El motivo está en cada turno.
                      </p>
                    )}
                  </div>
                )}

                {(dayToClose.length > 0 || canUndoDay) && (
                  <div data-testid="close-day" className="theme-panel mt-4">
                    {isClosingDay && dayToClose.length > 0 ? (
                      <div role="group" aria-label="Confirmar el cierre del día" className="panel-item p-4">
                        <p className="font-semibold">¿Marcar como realizados {countAppointments(dayToClose.length)}?</p>
                        <ul className="mt-2 space-y-1 text-sm text-[var(--ui-muted)]">
                          {dayToClose.map((appointment) => (
                            <li key={appointment.id} className="break-words">
                              {formatTime(appointment.time)} {appointment.customer}
                            </li>
                          ))}
                        </ul>
                        <p className="mt-2 text-sm text-[var(--ui-muted)]">Después tocá “No asistió” en quien no haya venido.</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" onClick={() => handleCloseDay(dayToClose)} className="ui-btn ui-btn-sm ui-btn-primary">
                            Sí, marcar realizados
                          </button>
                          <button type="button" onClick={() => setIsClosingDay(false)} className="ui-btn ui-btn-sm ui-btn-outline">
                            No, volver
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {dayToClose.length > 0 && (
                          <button type="button" onClick={() => setIsClosingDay(true)} className="ui-btn ui-btn-sm ui-btn-primary">
                            Cerrar el día ({dayToClose.length})
                          </button>
                        )}
                        {canUndoDay && (
                          <button type="button" onClick={handleUndoCloseDay} className="ui-btn ui-btn-sm ui-btn-outline">
                            Deshacer el cierre
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                <input
                  ref={searchInput}
                  type="text"
                  placeholder="Buscar cliente..."
                  aria-label="Buscar turnos por nombre de la clienta o teléfono"
                  value={searchTerm}
                  onChange={(event) =>
                    setSearchTerm(event.target.value)
                  }
                  className="ui-field panel-field min-w-[10.5rem] flex-1"
                />

                  <select
                    aria-label="Filtrar por profesional"
                    value={activeStaffFilter}
                    onChange={(event) => chooseStaff(Number(event.target.value))}
                    className="ui-field panel-field !w-auto shrink-0 sm:!w-52"
                  >
                    {/* "Equipo" (y no "Todo el equipo"): entra entero en el celular al lado del buscador (tarea 284) */}
                    <option value={0}>Equipo</option>
                    {dashboardStaff.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div
                  role="group"
                  aria-label="Filtrar por estado"
                  data-testid="status-chips"
                  className="mt-3 flex gap-2 max-sm:-mx-1 max-sm:overflow-x-auto max-sm:px-1 max-sm:pb-1 max-sm:[&>button]:shrink-0 sm:flex-wrap"
                >
                  {statusChoices.map((filter) => (
                    <button
                      key={filter.value}
                      type="button"
                      aria-pressed={activeStatus === filter.value}
                      onClick={() => chooseStatus(filter.value)}
                      className={`${actionClass} border ${
                        activeStatus === filter.value
                          ? "panel-filter-selected font-semibold"
                          : "border-[var(--ui-border)] text-[var(--ui-muted)] hover:bg-white/10"
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>

                {activeFilters.length > 0 && (
                  <div data-testid="active-filters" className="mt-3 flex flex-wrap items-center gap-2">
                    {activeFilters.map((chip) => (
                      <button
                        key={chip.key}
                        type="button"
                        onClick={chip.remove}
                        aria-label={`Quitar filtro. ${chip.label}`}
                        className="ui-btn ui-btn-sm ui-btn-outline max-w-full !px-3 font-medium"
                      >
                        <span className="truncate">{chip.label}</span>
                        <span aria-hidden="true">✕</span>
                      </button>
                    ))}
                    <button type="button" onClick={clearFilters} className="min-h-11 px-2 text-sm font-semibold underline underline-offset-4">
                      Limpiar
                    </button>
                    <p role="status" className="w-full text-sm text-[var(--ui-muted)]">
                      {countAppointments(sortedAppointments.length)}
                      {rangeActive ? " en esas fechas" : ` el ${formatDateShort(selectedDate)}`}
                    </p>
                  </div>
                )}

                {(archivedHere > 0 || showArchived) && (
                  <div data-testid="archived-filter" className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={showArchived}
                      onClick={() => setShowArchived((current) => !current)}
                      className="ui-btn ui-btn-sm ui-btn-outline"
                    >
                      {showArchived ? "Ocultar archivados" : `Ver archivados (${archivedHere})`}
                    </button>
                  </div>
                )}

                {sortedAppointments.length > 0 && (
                  <div className="mt-3">
                    <StaffLegend staff={dashboardStaff} />
                  </div>
                )}

                <div className="mt-3 space-y-3">
                  {sortedAppointments.length === 0 ? (
                    <div className="panel-empty">
                      <p className="font-semibold text-[var(--ui-text)]">
                        {listBase.length > 0 || rangeActive
                          ? "No hay turnos con ese filtro"
                          : selectedDate === getTodayDate()
                            ? "Todavía no hay turnos hoy"
                            : "No hay turnos para esta fecha"}
                      </p>
                      <p className="mt-1 text-sm">
                        {listBase.length > 0 || rangeActive
                          ? "Probá con otro nombre o tocá “Todos”."
                          : "Los que reserven desde tu página van a aparecer acá."}
                      </p>
                      {listBase.length > 0 || rangeActive ? (
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="ui-btn ui-btn-sm ui-btn-outline mt-4"
                        >
                          Ver todos los turnos
                        </button>
                      ) : (
                        <Link
                          href={`/dashboard/${slug}/new-appointment`}
                          className="ui-btn ui-btn-sm ui-btn-outline mt-4"
                        >
                          Cargar un turno
                        </Link>
                      )}
                    </div>
                  ) : (
                    sortedAppointments.map((appointment) => {


                    const service = dashboardServices.find(
                      (service) => service.id === appointment.serviceId
                    );

                    const employee = dashboardStaff.find(
                      (staff) => staff.id === appointment.staffId
                    );

                    const messageData = {
                      customer: appointment.customer,
                      service: service?.name ?? "tu servicio",
                      date: dateForMessage(appointment.date),
                      time: formatTime(appointment.time),
                      business: site?.name ?? "el negocio",
                    };
                    const whatsappLink = appointment.customerPhone
                      ? buildWhatsAppLink(
                          appointment.customerPhone,
                          appointment.status === "confirmed"
                            ? templateMessage(messageData, messages.confirmation, DEFAULT_CONFIRMATION_TEMPLATE)
                            : appointment.status === "cancelled"
                              ? templateMessage(messageData, messages.cancellation, DEFAULT_CANCELLATION_TEMPLATE)
                              : appointmentMessage({ ...messageData, status: appointment.status })
                        )
                      : null;
                    const rescheduleLink =
                      appointment.customerPhone && appointment.status !== "cancelled"
                        ? buildWhatsAppLink(
                            appointment.customerPhone,
                            templateMessage(messageData, messages.reschedule, DEFAULT_RESCHEDULE_TEMPLATE)
                          )
                        : null;

                    // Recordatorio por WhatsApp de este turno: solo para hoy y mañana, y si no está cancelado.
                    const remindDay: "hoy" | "mañana" | null =
                      appointment.status === "cancelled" ? null : appointment.date === getTodayDate() ? "hoy" : appointment.date === addDays(getTodayDate(), 1) ? "mañana" : null;
                    const cardReminderLink =
                      remindDay && appointment.customerPhone
                        ? buildWhatsAppLink(
                            appointment.customerPhone,
                            reminderMessage({ ...messageData, status: appointment.status }, { template: reminder.template, day: remindDay })
                          )
                        : null;
                    // Un solo botón "WhatsApp": hoy y mañana manda el recordatorio; si no, el aviso según el estado.
                    const cardWhatsAppLink = cardReminderLink ?? whatsappLink;

                    const isSaving = savingIds.includes(appointment.id);
                const isMenuOpen = openMenuId === appointment.id && !isSaving;
                const editHref = `/dashboard/${slug}/edit-appointment/${appointment.id}`;

                    const start = timeToMinutes(appointment.time);
                    const end = start + (service?.duration ?? 0);
                    const endTime = minutesToTime(end);

                    const statusText = STATUS_NAMES[appointment.status];

                    // Solo si la base tiene la columna (con datos de ejemplo no aparece).
                    const visit = appointment.noShowAt !== undefined && isReviewable(appointment, service?.duration ?? 0);
                    const closingNow = closing ? stateOf(appointment) : null;
                    const canClose =
                      closing && appointment.status !== "cancelled" && hasEnded(appointment.date, appointment.time, service?.duration ?? 0);
                    const reviewLink =
                      visit && !appointment.noShowAt && appointment.reviewToken && appointment.customerPhone
                        ? buildWhatsAppLink(
                            appointment.customerPhone,
                            reviewMessage({
                              customer: appointment.customer,
                              business: messageData.business,
                              link: `${siteOrigin ?? window.location.origin}/resena/${appointment.reviewToken}`,
                            })
                          )
                        : null;
                    // Turno protegido: con reseña no se toca; cerrado hace más de 30 minutos ya no se cambia.
                    const lock = appointmentLock(appointment, reviewedIds.includes(appointment.id) || reviewRequested.includes(appointment.id), clock);
                    const canChange = !lock.reviewed && !lock.sealed;
                    const isArchived = archived.includes(appointment.id);
                    const showConfirm = appointment.status === "pending" && canChange;
                    const actionCount = (showConfirm ? 1 : 0) + (canChange ? 1 : 0) + 1;

                        const statusClass =
                          appointment.status === "confirmed"
                            ? "bg-emerald-400/10 text-emerald-300"
                            : appointment.status === "cancelled"
                            ? "bg-red-400/10 text-red-300"
                            : "bg-yellow-400/10 text-yellow-300";

                        // El cancelado se distingue sin bajarle la transparencia: así se sigue leyendo.
                        const cardClass =
                          appointment.status === "cancelled"
                            ? "panel-item-cancelled"
                            : "panel-item";

                    return (
                      <article
                        key={appointment.id}
                        id={`turno-${appointment.id}`}
                        tabIndex={-1}
                        data-testid="appointment-card"
                        data-highlighted={highlightId === appointment.id || undefined}
                        className={`staff-stripe flex flex-col gap-3 p-4 sm:gap-4 sm:p-5 ${cardClass}`}
                        style={{ borderLeftColor: staffColor(appointment.staffId) }}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <p className="min-w-0 break-words font-bold sm:text-lg">
                              {rangeActive && `${formatDateShort(appointment.date)} · `}
                              {formatTime(appointment.time)} - {appointment.customer}
                            </p>

                            <span
                              data-testid="appointment-status"
                              className={`rounded-full px-3 py-1 text-sm ${
                                closingNow && appointment.status !== "cancelled" ? CLOSING_BADGES[closingNow].className : statusClass
                              }`}
                            >
                              {closingNow && appointment.status !== "cancelled" ? CLOSING_BADGES[closingNow].label : statusText}
                            </span>
                            {isArchived && (
                              <span data-testid="archived-badge" className="rounded-full border border-[var(--ui-border)] px-3 py-1 text-sm text-[var(--ui-muted)]">
                                Archivado
                              </span>
                            )}
                          </div>

                          {appointment.customerPhone && (
                            <p className="mt-1 break-words text-sm text-[var(--ui-muted)]">
                              Tel: {appointment.customerPhone}
                            </p>
                          )}

                          <p className="mt-1 break-words text-sm text-[var(--ui-muted)]">
                            {service?.name}
                            <span className="text-[var(--ui-accent)]"> · Termina: {endTime}</span>
                          </p>

                          <p className="flex items-center gap-2 text-sm text-[var(--ui-muted)]">
                            <StaffDot staffId={appointment.staffId} />
                            Atiende: {employee?.name}
                          </p>
                        </div>

                        {/* La base no aceptó el cambio: su mensaje, tal cual, sin asustar. */}
                        {ruleNotices[appointment.id] && (
                          <p
                            role="status"
                            data-testid="rule-notice"
                            className="ui-appear rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-hover)] px-4 py-3 text-sm"
                          >
                            <span className="font-semibold">{ruleNotices[appointment.id]}</span>{" "}
                            <span className="text-[var(--ui-muted)]">Ya actualizamos el turno para que veas cómo quedó.</span>
                          </p>
                        )}

                        {saveErrors[appointment.id] && (
                          <p
                            role="alert"
                            data-testid="save-error"
                            className="ui-appear rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-semibold text-red-300"
                          >
                            {saveErrors[appointment.id]}
                          </p>
                        )}

                        {isSaving && (
                          <p role="status" className="text-sm text-[var(--ui-muted)]">
                            <Spinner />
                            Guardando...
                          </p>
                        )}

                        <div data-menu={appointment.id} className="theme-panel flex flex-col gap-2">
                          {/* A la vista: Confirmar (si está pendiente) y Editar; el resto va en "Más". */}
                          <div data-testid="card-actions" className={`grid gap-2 sm:flex sm:flex-wrap ${actionCount === 3 ? "grid-cols-3" : actionCount === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
                            {showConfirm && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  handleStatusChange(appointment, "confirmed");
                                }}
                                disabled={isSaving}
                                className="ui-btn ui-btn-sm ui-btn-primary disabled:cursor-wait disabled:opacity-60"
                              >
                                Confirmar
                              </button>
                            )}

                            {canChange && (
                              <Link href={editHref} className="ui-btn ui-btn-sm panel-btn-accent">
                                Editar
                              </Link>
                            )}

                            <button
                              type="button"
                              aria-expanded={isMenuOpen}
                              aria-controls={isMenuOpen ? `menu-${appointment.id}` : undefined}
                              onClick={() => setOpenMenuId(isMenuOpen ? null : appointment.id)}
                              disabled={isSaving}
                              className="ui-btn ui-btn-sm ui-btn-outline disabled:cursor-wait disabled:opacity-60"
                            >
                              Más
                              <span aria-hidden="true">{isMenuOpen ? "▴" : "▾"}</span>
                            </button>
                          </div>

                          {lock.reviewed ? (
                            <div data-testid="visit-actions" className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                              <p data-testid="review-lock" className="text-sm font-semibold text-[var(--ui-muted)]">
                                Este turno tiene una reseña y no se puede cambiar.
                              </p>
                              <button type="button" onClick={() => goToCard("owner-reviews")} className="ui-btn ui-btn-sm ui-btn-outline">
                                Ver y responder reseñas
                              </button>
                            </div>
                          ) : (visit || canClose) && (
                            <div data-testid="visit-actions" className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                              {lock.sealed ? (
                                <>
                                  <p data-testid="closed-lock" className="text-sm font-semibold text-[var(--ui-muted)]">
                                    {lock.closedAs === "done" ? "Realizado" : "No asistió"}: ya pasaron {UNDO_WINDOW_MINUTES} minutos y quedó cerrado.
                                  </p>
                                  <Link href="/ayuda" className="ui-btn ui-btn-sm ui-btn-outline">
                                    ¿Fue un error? Escribinos
                                  </Link>
                                </>
                              ) : appointment.noShowAt ? (
                                <>
                                  <p className="text-sm font-semibold text-[var(--ui-muted)]">No asistió: no se le puede pedir reseña.</p>
                                  <button
                                    type="button"
                                    onClick={() => (closing ? handleClosing(appointment, null) : handleNoShow(appointment, false))}
                                    disabled={isSaving}
                                    className="ui-btn ui-btn-sm ui-btn-outline disabled:cursor-wait disabled:opacity-60"
                                  >
                                    Deshacer ({undoMinutesLeft(appointment, clock)} min)
                                  </button>
                                </>
                              ) : (
                                <>
                                  {canClose && !appointment.completedAt && (
                                    <button
                                      type="button"
                                      onClick={() => handleClosing(appointment, "done")}
                                      disabled={isSaving}
                                      className="ui-btn ui-btn-sm ui-btn-primary disabled:cursor-wait disabled:opacity-60"
                                    >
                                      Realizado
                                    </button>
                                  )}
                                  {reviewLink && (
                                    <a
                                      href={reviewLink}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => markReviewRequested(appointment)}
                                      className="ui-btn ui-btn-sm panel-btn-accent"
                                    >
                                      Pedir reseña por WhatsApp
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => (closing ? handleClosing(appointment, "noShow") : handleNoShow(appointment, true))}
                                    disabled={isSaving}
                                    className="ui-btn ui-btn-sm ui-btn-outline disabled:cursor-wait disabled:opacity-60"
                                  >
                                    No asistió
                                  </button>
                                  {appointment.completedAt && (
                                    <button
                                      type="button"
                                      onClick={() => handleClosing(appointment, null)}
                                      disabled={isSaving}
                                      className="ui-btn ui-btn-sm ui-btn-outline disabled:cursor-wait disabled:opacity-60"
                                    >
                                      Deshacer realizado ({undoMinutesLeft(appointment, clock)} min)
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          )}

                          {isMenuOpen && (
                            <div
                              id={`menu-${appointment.id}`}
                              role="group"
                              aria-label={`Más acciones para el turno de ${appointment.customer}`}
                              className="panel-card ui-appear flex flex-col gap-1 !rounded-2xl p-2 sm:max-w-xs"
                            >
                              {cardWhatsAppLink ? (
                                <a
                                  href={cardWhatsAppLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  data-testid="card-whatsapp"
                                  onClick={() => cardReminderLink && markReminded(appointment)}
                                  className="panel-menu-item"
                                >
                                  WhatsApp
                                  {cardReminderLink && reminded.includes(reminderId(appointment)) && (
                                    <span className="text-sm font-normal text-[var(--ui-muted)]"> · ✓ recordado</span>
                                  )}
                                </a>
                              ) : (
                                <p data-testid="card-whatsapp-missing" className="flex min-h-11 items-center px-3 py-2 text-sm text-[var(--ui-muted)]">
                                  Sin WhatsApp: falta un teléfono válido.
                                </p>
                              )}

                              {appointment.customerPhone && (
                                <a
                                  href={`tel:${appointment.customerPhone.replace(/[^\d+]/g, "")}`}
                                  aria-label={`Llamar a ${appointment.customer}`}
                                  className="panel-menu-item"
                                >
                                  Llamar
                                </a>
                              )}

                              {appointment.status === "confirmed" && canChange && !lock.closedAs && (
                                <button
                                  type="button"
                                  onClick={() => chooseFromMenu(appointment.id, () => handleStatusChange(appointment, "pending"))}
                                  className="panel-menu-item"
                                >
                                  Marcar como pendiente
                                </button>
                              )}

                              {rescheduleLink && (
                                <a href={rescheduleLink} target="_blank" rel="noopener noreferrer" className="panel-menu-item">
                                  Avisar cambio de horario
                                </a>
                              )}

                              {appointment.status !== "cancelled" && canChange && !lock.closedAs && (
                                <button
                                  type="button"
                                  onClick={() => chooseFromMenu(appointment.id, () => handleStatusChange(appointment, "cancelled"))}
                                  className="panel-menu-item"
                                >
                                  Cancelar turno
                                </button>
                              )}

                              {/* Con reseña no se borra ni se archiva. La base no deja borrar los realizados,
                                  "No asistió" ni los confirmados que ya pasaron: esos solo se archivan. */}
                              {isArchived ? (
                                <button type="button" onClick={() => archiveAppointment(appointment, false)} className="panel-menu-item">
                                  Sacar de archivados
                                </button>
                              ) : lock.reviewed ? null : mustArchive(appointment, getTodayDate()) ? (
                                <button type="button" onClick={() => archiveAppointment(appointment)} className="panel-menu-item">
                                  Archivar
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => chooseFromMenu(appointment.id, () => setAppointmentToDelete(appointment))}
                                  className="panel-menu-item panel-menu-item-delete"
                                >
                                  Eliminar
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
                </div>
              </div>

              {dayAppointments.length > 0 && <div className="mt-4 sm:mt-6">{pageChecklist}</div>}

              {reminderAppointments.length === 0 ? (
                <section data-testid="reminders" className="panel-card mt-4 flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:mt-6">
                  <div className="min-w-0">
                    <h2 className="font-semibold">
                      Recordatorios de {reminder.day}{" "}
                      <span className="text-sm font-normal text-[var(--ui-muted)]">{formatDateLong(reminderDate)}</span>
                    </h2>
                    <p className="text-sm text-[var(--ui-muted)]">
                      No hay turnos para {reminder.day}. Cuando haya, vas a poder recordárselos por WhatsApp desde acá.
                    </p>
                  </div>
                  <Link href={`/dashboard/${slug}/new-appointment`} className="ui-btn ui-btn-sm ui-btn-outline shrink-0">
                    Anotar un turno para {reminder.day}
                  </Link>
                </section>
              ) : (
                <details data-testid="reminders" className="panel-card mt-4 px-4 py-3 sm:mt-6">
                  <summary className="flex min-h-11 cursor-pointer flex-wrap items-baseline gap-x-2">
                    <h2 className="inline font-semibold">
                      Recordatorios de {reminder.day} ({reminderAppointments.length})
                    </h2>
                    <span className="text-sm text-[var(--ui-muted)]">{formatDateLong(reminderDate)}</span>
                  </summary>

                  <ul className="mt-2 divide-y divide-[var(--ui-border)]">
                    {reminderAppointments.map((appointment) => {
                      const serviceName =
                        dashboardServices.find(
                          (service) => service.id === appointment.serviceId
                        )?.name ?? "tu servicio";

                      const reminderLink = appointment.customerPhone
                        ? buildWhatsAppLink(
                            appointment.customerPhone,
                            reminderMessage({
                              customer: appointment.customer,
                              service: serviceName,
                              date: dateForMessage(reminderDate),
                              time: formatTime(appointment.time),
                              business: site?.name ?? "el negocio",
                              status: appointment.status,
                            }, reminder)
                          )
                        : null;
                      const wasReminded = reminded.includes(reminderId(appointment));

                      return (
                        <li key={appointment.id} className="flex items-center justify-between gap-3 py-2">
                          <p className="min-w-0 break-words text-sm">
                            <span className="font-semibold">{formatTime(appointment.time)} {appointment.customer}</span>
                            <span className="text-[var(--ui-muted)]">
                              {" · "}{serviceName}
                              {appointment.status === "pending" && " · Pendiente"}
                            </span>
                            {wasReminded && (
                              <span data-testid="reminded" className="ml-1 font-semibold">
                                <span aria-hidden="true">✓ </span>Recordado
                              </span>
                            )}
                          </p>

                          {reminderLink ? (
                            <a
                              href={reminderLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => markReminded(appointment)}
                              className={`ui-btn ui-btn-sm shrink-0 ${wasReminded ? "ui-btn-outline" : "panel-btn-accent"}`}
                            >
                              {wasReminded ? "Recordar de nuevo" : "Recordar por WhatsApp"}
                            </a>
                          ) : (
                            <p className="shrink-0 text-xs text-yellow-300">Sin teléfono válido</p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </details>
              )}
            </>
          )}

          {tab === "week" && freePlan && <PaidFeatureCard title="Semana y estadísticas" />}

          {tab === "week" && !freePlan && (
            <div className="[&>section:first-child]:mt-0">
              <WeekView
                appointments={dashboardAppointments}
                staff={dashboardStaff}
                selectedDate={selectedDate}
                onSelectDate={openDay}
              />

              <WeekGrid
                appointments={dashboardAppointments}
                staff={dashboardStaff}
                services={dashboardServices}
                onSelectDate={openDay}
              />

              {showSample && <ExampleMonth appointments={dashboardAppointments} services={dashboardServices} />}

              <StatsPanel
                newAppointmentHref={`/dashboard/${slug}/new-appointment`}
                staff={dashboardStaff.map((member) => ({ id: member.id, name: member.name }))}
                appointments={dashboardAppointments.map((appointment) => {
                  const service = dashboardServices.find((item) => item.id === appointment.serviceId);
                  return {
                    date: appointment.date,
                    status: appointment.status,
                    serviceName: service?.name ?? "Servicio",
                    price: service?.price ?? 0,
                    time: appointment.time,
                    staffId: appointment.staffId,
                    closing: closing ? stateOf(appointment) : undefined,
                  };
                })}
              />

            <div className="panel-card mt-6 min-w-0 p-4 sm:mt-8 sm:p-6">
              <h2 className="panel-title">Servicios más pedidos</h2>

              <p className="mt-1 text-sm text-[var(--ui-muted)]">
                Del día elegido: {formatDateShort(selectedDate)}.
              </p>

              {todayAppointments.length === 0 ? (
                <div className="panel-empty mt-4">
                  <p className="font-semibold text-[var(--ui-text)]">Sin turnos ese día</p>
                  <p className="mt-1 text-sm">Tocá otro día de la semana para ver qué se pidió.</p>
                </div>
              ) : (
                <div className="mt-6 grid gap-x-8 gap-y-4 lg:grid-cols-2">
                  {dashboardServices.map((service) => {
                    const count = todayAppointments.filter(
                      (appointment) => appointment.serviceId === service.id
                    ).length;

                    return (
                      <div key={service.id}>
                        <div className="mb-2 flex justify-between gap-3 text-sm">
                          <span>{service.name}</span>
                          <span className="font-bold">{count}</span>
                        </div>

                        <div className="h-2 rounded-full bg-white/10">
                          <div
                            className="panel-bar h-2 rounded-full"
                            style={{
                              width: `${Math.min(count * 20, 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

              <section className="panel-card mt-6 p-4 sm:mt-8 sm:p-6">
                <h2 className="panel-title">Agenda por personal</h2>

                <div className="mt-4">{dateNav}</div>

                <div className="mt-4">
                  <StaffLegend staff={dashboardStaff} />
                </div>

                <div className="panel-fill mt-5">
                  {dashboardStaff.map((employee) => {
                    const employeeAppointments = dashboardAppointments
                      .filter(
                        (appointment) =>
                          appointment.staffId === employee.id &&
                          appointment.date === selectedDate
                      );

                    return (
                      <div key={employee.id} className="panel-item min-w-0 p-4">
                        <h3 className="flex items-center gap-2 font-semibold">
                          <StaffDot staffId={employee.id} />
                          {employee.name}
                        </h3>

                        <p className="mt-1 text-sm text-[var(--ui-muted)]">
                          Horario: {formatTime(employee.workingHours.start)} -{" "}
                          {formatTime(employee.workingHours.end)}
                        </p>

                        <div className="mt-4 space-y-3">
                          {employeeAppointments.length === 0 && (
                            <p className="panel-empty !p-3 text-sm">Sin turnos ese día</p>
                          )}

                          {employeeAppointments.map((appointment) => {
                            const service = dashboardServices.find(
                              (service) => service.id === appointment.serviceId
                            );

                            return (
                              <div
                                key={appointment.id}
                                className="staff-stripe min-w-0 rounded-xl bg-black/25 p-3"
                                style={{ borderLeftColor: staffColor(employee.id) }}
                              >
                                <p className="break-words font-medium">
                                  {formatTime(appointment.time)} -{" "}
                                  {appointment.customer}
                                </p>

                                <p className="text-sm text-[var(--ui-muted)]">
                                  {service?.name}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {tab === "business" && (
            <>
              <ShareCard
                slug={slug}
                businessName={site?.name ?? "mi negocio"}
                siteOrigin={siteOrigin}
                onShared={markShared}
              />

              <SocialImages slug={slug} />

              <EditPageCard slug={slug} businessId={businessId} music={previewMusic} />

              {!loadFailed && <MyExplore businessId={businessId} fallback={site?.music} onSelect={setPreviewMusic} />}

              <StoriesCard businessId={businessId} />

              <BeforeAfterCard businessId={businessId} />

              {!loadFailed && <OwnerReviews businessId={businessId} />}
              {showSample && site && <OwnerReviews businessId={businessId} examples={resenasDeEjemplo(site)} />}

            </>
          )}

          {tab === "services" && (
            <div className="[&>section:first-child]:mt-0">
              <div className="mb-4 flex flex-wrap gap-2">
                <Link href={`/dashboard/${slug}/settings/services`} className="ui-btn ui-btn-sm ui-btn-primary">
                  Editar servicios
                </Link>
                <Link href={`/dashboard/${slug}/settings/staff`} className="ui-btn ui-btn-sm ui-btn-outline">
                  Editar personal
                </Link>
              </div>

              <section className="panel-card mt-6 p-4 sm:mt-8 sm:p-6">
                <h2 className="panel-title">Servicios configurados</h2>

                {dashboardServices.length === 0 ? (
                  <div className="panel-empty mt-5">
                    <p className="font-semibold text-[var(--ui-text)]">Todavía no hay servicios cargados</p>
                    <Link href={`/dashboard/${slug}/settings/services`} className="ui-btn ui-btn-sm ui-btn-outline mt-4">
                      Ir a servicios
                    </Link>
                  </div>
                ) : (
                  <div className="panel-fill panel-fill-tight mt-5">
                    {dashboardServices.map((service) => (
                      <div key={service.id} className="panel-item p-4">
                        <h3 className="font-semibold">{service.name}</h3>

                        <p className="mt-2 text-sm text-[var(--ui-muted)]">
                          Duración: {service.duration} min
                        </p>

                        <p className="mt-1 text-lg font-bold text-[var(--ui-accent)]">{formatPrice(service.price)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="panel-card mt-6 p-4 sm:mt-8 sm:p-6">
                <h2 className="panel-title">Personal</h2>

                {dashboardStaff.length === 0 ? (
                  <div className="panel-empty mt-5">
                    <p className="font-semibold text-[var(--ui-text)]">Todavía no hay personal cargado</p>
                    <Link href={`/dashboard/${slug}/settings/staff`} className="ui-btn ui-btn-sm ui-btn-outline mt-4">
                      Ir a personal
                    </Link>
                  </div>
                ) : (
                  <div className="panel-fill mt-5">
                    {dashboardStaff.map((employee) => (
                      <div key={employee.id} className="panel-item p-4">
                        <h3 className="font-semibold">{employee.name}</h3>

                        <p className="mt-2 text-sm text-[var(--ui-muted)]">
                          Horario: {formatTime(employee.workingHours.start)} -{" "}
                          {formatTime(employee.workingHours.end)}
                        </p>

                        <div className="mt-3">
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--ui-muted)]">
                            Servicios
                          </p>

                          <div className="flex flex-wrap gap-2">
                            {employee.services.length === 0 && (
                              <p className="text-sm text-[var(--ui-muted)]">Todavía sin servicios asignados</p>
                            )}
                            {employee.services.map((serviceId) => {
                              const service = dashboardServices.find(
                                (service) => service.id === serviceId
                              );

                              return (
                                <span key={serviceId} className="panel-chip">
                                  {service?.name}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {tab === "more" && (
            <>
            <BusinessNumbers
              appointments={dashboardAppointments}
              services={dashboardServices}
              staff={dashboardStaff}
              today={getTodayDate()}
              example={showSample}
            />
            <section data-testid="print-card" aria-labelledby="print-card-title" className="panel-card mb-6 p-4 sm:mb-8 sm:p-6">
              <h2 id="print-card-title" className="panel-title">Agenda en papel</h2>
              <p className="mt-1 text-sm text-[var(--ui-muted)]">Para imprimir o guardar como PDF: hora, cliente, teléfono, servicio y estado, una hoja por profesional.</p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                {(["today", "week"] as const).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => { flushSync(() => setPrintScope(scope)); window.print(); }}
                    className="ui-btn ui-btn-sm ui-btn-outline"
                  >
                    {scope === "today" ? "Imprimir agenda de hoy" : "Imprimir agenda de la semana"}
                  </button>
                ))}
              </div>
            </section>
            <section data-testid="status-log" aria-labelledby="status-log-title" className="panel-card mb-6 p-4 sm:mb-8 sm:p-6">
              <h2 id="status-log-title" className="panel-title">Historial</h2>
              <p className="mt-1 text-sm text-[var(--ui-muted)]">
                Cada cambio de estado de un turno: cuándo y de qué a qué. Lo anota el sistema y nadie lo puede editar. Los turnos con reseña no se pueden cambiar ni borrar.
              </p>
              {shownLog.length === 0 ? (
                <p className="mt-3 text-sm">Todavía no hay cambios anotados.</p>
              ) : (
                <ol className="mt-3 flex flex-col divide-y divide-[var(--ui-border)]">
                  {shownLog.slice(0, 30).map((entry, index) => (
                    <li key={`${entry.at}-${entry.id}-${index}`} data-testid="status-log-item" className="py-2 text-sm">
                      <span className="font-semibold">{entry.customer}</span>{" "}
                      {entry.date && (
                        <span className="text-[var(--ui-muted)]">
                          (turno del {formatDateShort(entry.date)} a las {formatTime(entry.time)})
                        </span>
                      )}
                      : {entry.from} → {entry.to}
                      <span className="block text-xs text-[var(--ui-muted)]">
                        {new Date(entry.at).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                        {entry.source === "db" ? " · guardado en el sistema" : " · desde este panel"}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              {archived.length > 0 && (
                <p data-testid="archived-count" className="mt-3 text-sm text-[var(--ui-muted)]">
                  {archived.length === 1 ? "1 turno archivado" : `${archived.length} turnos archivados`}: no aparecen en la lista, pero siguen guardados y cuentan en los números.
                </p>
              )}
            </section>
            <CustomersPanel
              appointments={
                // Con cierre de turnos, "Visitas" cuenta solo los realizados.
                closing
                  ? dashboardAppointments.map((appointment) => ({ ...appointment, done: stateOf(appointment) === "done" }))
                  : dashboardAppointments
              }
              services={dashboardServices}
              businessName={site?.name ?? "tu negocio"}
            />

              <MessageTemplates
                prefs={messages}
                onChange={changeMessages}
                example={{
                  business: site?.name ?? "tu negocio",
                  service: dashboardServices[0]?.name ?? "tu servicio",
                  date: dateForMessage(addDays(getTodayDate(), 1)),
                }}
              />

              <ReminderSettings
                prefs={reminder}
                onChange={changeReminder}
                example={{
                  business: site?.name ?? "tu negocio",
                  service: dashboardServices[0]?.name ?? "tu servicio",
                  date: dateForMessage(reminder.day === "hoy" ? getTodayDate() : addDays(getTodayDate(), 1)),
                }}
              />
            </>
          )}
        </div>
        {/* Al final: el cartel aparece abajo, fijo sobre la barra en el celular, y no empuja la agenda. */}
        {!loadFailed && (
          <NewAppointmentsNotice
            slug={slug}
            businessId={businessId}
            known={dashboardAppointments}
            onNew={(fresh) => setDashboardAppointments((list) => [...list, ...fresh.filter((item) => !list.some((other) => other.id === item.id))])}
            onShow={(appointment) => {
              chooseTab("today");
              goToAppointment(appointment);
            }}
          />
        )}
      </section>
    </main>
  );
}
