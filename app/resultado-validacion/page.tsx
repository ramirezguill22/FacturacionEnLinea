import Link from "next/link";

type StatusPresentation = {
  eyebrow: string;
  title: string;
  description: string;
  accentColor: string;
  primaryActionLabel: string;
  primaryActionHref: string;
  secondaryActionLabel: string;
  secondaryActionHref: string;
  followUp: string;
};

const statusPresentationMap: Record<string, StatusPresentation> = {
  encontrado: {
    eyebrow: "Ticket localizado",
    title: "Encontramos tu ticket",
    description:
      "Tu ticket fue localizado correctamente. Revisa los datos encontrados antes de continuar con el siguiente paso del proceso.",
    accentColor: "#196b43",
    primaryActionLabel: "Validar otro ticket",
    primaryActionHref: "/iniciar-facturacion",
    secondaryActionLabel: "Regresar al inicio",
    secondaryActionHref: "/",
    followUp: ""
  },
  no_encontrado: {
    eyebrow: "Sin coincidencias",
    title: "No encontramos información con ese ticket",
    description:
      "Revisa el número capturado y vuelve a intentarlo. Si el dato es correcto, puede que la orden todavía no esté disponible para consulta.",
    accentColor: "#8a5a12",
    primaryActionLabel: "Capturar otro ticket",
    primaryActionHref: "/iniciar-facturacion",
    secondaryActionLabel: "Regresar al inicio",
    secondaryActionHref: "/",
    followUp:
      "Verifica que no falten dígitos y que el número coincida exactamente con el comprobante del cliente."
  },
  duplicado: {
    eyebrow: "Revisión requerida",
    title: "Se detectaron múltiples coincidencias",
    description:
      "Encontramos más de una orden asociada al mismo ticket. Este caso necesita revisión antes de continuar con el proceso.",
    accentColor: "#9b4a10",
    primaryActionLabel: "Capturar otro ticket",
    primaryActionHref: "/iniciar-facturacion",
    secondaryActionLabel: "Regresar al inicio",
    secondaryActionHref: "/",
    followUp:
      "Si este resultado persiste, conviene revisar el dato directamente en el sistema antes de seguir con la solicitud."
  },
  no_elegible: {
    eyebrow: "Validación incompleta",
    title: "El ticket existe, pero no puede continuar",
    description:
      "Localizamos el ticket, pero por ahora no cumple las condiciones necesarias para seguir con el proceso de facturación.",
    accentColor: "#7d4f14",
    primaryActionLabel: "Capturar otro ticket",
    primaryActionHref: "/iniciar-facturacion",
    secondaryActionLabel: "Regresar al inicio",
    secondaryActionHref: "/",
    followUp:
      "La Orden de Venta debe tener el estado requerido para continuar con la facturación en línea."
  },
  error_validacion: {
    eyebrow: "Corrección necesaria",
    title: "Revisa el formato del ticket",
    description:
      "El número capturado no cumple el formato mínimo esperado. Corrige el dato y vuelve a intentarlo.",
    accentColor: "#a4412b",
    primaryActionLabel: "Corregir ticket",
    primaryActionHref: "/iniciar-facturacion",
    secondaryActionLabel: "Regresar al inicio",
    secondaryActionHref: "/",
    followUp:
      "Captura el número completo tal como aparece en el comprobante para evitar una nueva validación fallida."
  },
  error_interno: {
    eyebrow: "Validación no disponible",
    title: "No pudimos validar el ticket por ahora",
    description:
      "El portal no pudo completar la validación en este momento. Intenta nuevamente en unos minutos.",
    accentColor: "#a4412b",
    primaryActionLabel: "Intentar nuevamente",
    primaryActionHref: "/iniciar-facturacion",
    secondaryActionLabel: "Regresar al inicio",
    secondaryActionHref: "/",
    followUp:
      "Si el problema continúa, conviene revisar la disponibilidad del servicio antes de seguir atendiendo tickets."
  },
  sin_resultado: {
    eyebrow: "Sin consulta previa",
    title: "Aún no hay un resultado disponible",
    description:
      "Primero captura un ticket para que el portal pueda ejecutar la validación y mostrar un resultado real.",
    accentColor: "#355c7d",
    primaryActionLabel: "Capturar ticket",
    primaryActionHref: "/iniciar-facturacion",
    secondaryActionLabel: "Regresar al inicio",
    secondaryActionHref: "/",
    followUp:
      "La validación comenzará una vez que envíes un número de ticket desde la pantalla anterior."
  }
};

function parseNetSuiteBoolean(value: string | undefined): boolean | null {
  if (!value) {
    return null;
  }

  const normalizedValue = value.trim().toLowerCase();

  if (normalizedValue === "true" || normalizedValue === "t") {
    return true;
  }

  if (normalizedValue === "false" || normalizedValue === "f") {
    return false;
  }

  return null;
}

function parseNetSuiteDate(value: string | undefined): Date | null {
  if (!value) {
    return null;
  }

  const normalizedValue = value.trim();
  const match = normalizedValue.match(
    /^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{1,2}):(\d{2})\s+(AM|PM)$/i
  );

  if (!match) {
    return null;
  }

  const [, dayText, monthText, yearText, hourText, minuteText, meridiemText] = match;
  const day = Number(dayText);
  const monthIndex = Number(monthText) - 1;
  const year = Number(yearText);
  const minute = Number(minuteText);
  let hour = Number(hourText);
  const meridiem = meridiemText.toUpperCase();

  if (
    !Number.isInteger(day) ||
    !Number.isInteger(monthIndex) ||
    !Number.isInteger(year) ||
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    monthIndex < 0 ||
    monthIndex > 11 ||
    day < 1 ||
    day > 31 ||
    hour < 1 ||
    hour > 12 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  if (meridiem === "AM") {
    hour = hour === 12 ? 0 : hour;
  } else {
    hour = hour === 12 ? 12 : hour + 12;
  }

  const parsedDate = new Date(year, monthIndex, day, hour, minute, 0, 0);

  if (
    parsedDate.getFullYear() !== year ||
    parsedDate.getMonth() !== monthIndex ||
    parsedDate.getDate() !== day ||
    parsedDate.getHours() !== hour ||
    parsedDate.getMinutes() !== minute
  ) {
    return null;
  }

  return parsedDate;
}

function isDateInCurrentMonth(value: string | undefined): boolean {
  const parsedDate = parseNetSuiteDate(value);

  if (!parsedDate) {
    return false;
  }

  const currentDate = new Date();

  return (
    parsedDate.getFullYear() === currentDate.getFullYear() &&
    parsedDate.getMonth() === currentDate.getMonth()
  );
}

type ValidationResultPageProps = {
  searchParams: Promise<{
    success?: string;
    status?: string;
    message?: string;
    ticket?: string;
    salesOrderId?: string;
    salesOrderTranId?: string;
    customerId?: string;
    total?: string;
    currency?: string;
    matches?: string;
    dateCreated?: string;
    ovFacturableEnPortal?: string;
    ticketFacturado?: string;
    orderStatus?: string;
  }>;
};

export default async function ValidationResultPage({
  searchParams
}: ValidationResultPageProps) {
  const resolvedSearchParams = await searchParams;
  const success = resolvedSearchParams.success === "true";
  const status = resolvedSearchParams.status ?? "sin_resultado";
  const message =
    resolvedSearchParams.message ??
    "Aún no hay una validación ejecutada desde la pantalla de captura.";
  const ticket = resolvedSearchParams.ticket ?? "";
  const salesOrderId = resolvedSearchParams.salesOrderId ?? "";
  const salesOrderTranId = resolvedSearchParams.salesOrderTranId ?? "";
  const customerId = resolvedSearchParams.customerId ?? "";
  const total = resolvedSearchParams.total ?? "";
  const currency = resolvedSearchParams.currency ?? "";
  const matches = resolvedSearchParams.matches ?? "";
  const dateCreated = resolvedSearchParams.dateCreated ?? "";
  const ovFacturableEnPortal = resolvedSearchParams.ovFacturableEnPortal ?? "";
  const ticketFacturado = resolvedSearchParams.ticketFacturado ?? "";
  const orderStatus = resolvedSearchParams.orderStatus ?? "";
  const totalDisplay = [total, currency].filter(Boolean).join(" ");
  const shouldShowTotalCard = Boolean(totalDisplay || salesOrderId);
  const isCreatedInCurrentMonth = isDateInCurrentMonth(dateCreated);
  const isOvFacturableEnPortal = parseNetSuiteBoolean(ovFacturableEnPortal) === true;
  const isTicketNotFacturado = parseNetSuiteBoolean(ticketFacturado) === false;
  const hasEligibleOrderStatus = orderStatus === "F";
  const isTicketValidForOnlineBilling =
    isCreatedInCurrentMonth &&
    isOvFacturableEnPortal &&
    isTicketNotFacturado &&
    hasEligibleOrderStatus;
  const fiscalDataQuery = new URLSearchParams({
    customerId: customerId,
    ticket: ticket,
    salesOrderTranId: salesOrderTranId,
    total: total,
    currency: currency
  }).toString();
  const shouldShowTicketValidationSection = Boolean(
    dateCreated || ovFacturableEnPortal || ticketFacturado || orderStatus
  );
  const presentation =
    statusPresentationMap[status] ?? statusPresentationMap.sin_resultado;

  const statusTone = success
    ? { background: "#eefaf3", border: "#c9e9d5", color: "#196b43", badge: "#dff4e8" }
    : status === "no_encontrado" || status === "duplicado" || status === "no_elegible"
      ? { background: "#fff8ea", border: "#ecd8a4", color: "#8a5a12", badge: "#fbecc7" }
      : { background: "#fff5f2", border: "#f2d1c8", color: "#a4412b", badge: "#f8ddd6" };

  return (
    <div className="portal-page">
      <section className="portal-grid-two portal-grid-single">
        <div className="portal-card portal-result-card">
          <div className="portal-section-head">
            <span className="portal-eyebrow">Resultado del proceso</span>
            <h1>Resultado de validación</h1>
          </div>

          <div
            className="portal-status-hero"
            style={{
              background: statusTone.background,
              border: `1px solid ${statusTone.border}`
            }}
          >
            <span
              style={{
                fontSize: "13px",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: presentation.accentColor
              }}
            >
              {presentation.eyebrow}
            </span>

            <strong
              style={{
                fontSize: "1.4rem",
                color: presentation.accentColor
              }}
            >
              {presentation.title}
            </strong>

            <p style={{ margin: 0, color: "#52667a", lineHeight: 1.7 }}>
              {presentation.description}
            </p>

            <div
              className="portal-status-badge"
              style={{ backgroundColor: statusTone.badge, color: statusTone.color }}
            >
              {success ? "Resultado favorable" : "Resultado por revisar"}
            </div>
          </div>

          <div className="portal-result-grid">
            {presentation.followUp ? (
              <div className="portal-detail-card">{presentation.followUp}</div>
            ) : null}
            {ticket || salesOrderTranId || totalDisplay || salesOrderId ? (
              <div className="portal-result-summary">
                <div className="portal-result-summary__head">
                  <span className="portal-eyebrow">Datos localizados</span>
                  <strong>Resumen de la orden encontrada</strong>
                </div>

                <div className="portal-result-summary__grid">
                  {ticket ? (
                    <div className="portal-result-meta">
                      <span className="portal-result-meta__label">Ticket</span>
                      <strong className="portal-result-meta__value">{ticket}</strong>
                    </div>
                  ) : null}

                  {salesOrderTranId ? (
                    <div className="portal-result-meta">
                      <span className="portal-result-meta__label">Orden de venta</span>
                      <strong className="portal-result-meta__value">{salesOrderTranId}</strong>
                    </div>
                  ) : null}

                  {customerId ? (
                    <div className="portal-result-meta">
                      <span className="portal-result-meta__label">Customer ID</span>
                      <strong className="portal-result-meta__value">{customerId}</strong>
                    </div>
                  ) : null}

                  {shouldShowTotalCard ? (
                    <div className="portal-result-meta">
                      <span className="portal-result-meta__label">Total</span>
                      <strong className="portal-result-meta__value">
                        {totalDisplay || "No disponible"}
                      </strong>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
            {matches ? (
              <div className="portal-detail-card">Coincidencias detectadas: {matches}</div>
            ) : null}
            {shouldShowTicketValidationSection ? (
              <div className="portal-result-summary">
                <div className="portal-result-summary__head">
                  <span className="portal-eyebrow">Validación de ticket</span>
                  <strong>
                    {isTicketValidForOnlineBilling
                      ? "Tu ticket es válido para facturar en línea"
                      : "Tu ticket no es válido para facturar en línea"}
                  </strong>
                </div>

                <div className="portal-result-summary__grid">
                  <div className="portal-result-meta">
                    <span className="portal-result-meta__label">dateCreated</span>
                    <strong className="portal-result-meta__value">
                      {dateCreated || "No disponible"}
                    </strong>
                  </div>

                  <div className="portal-result-meta">
                    <span className="portal-result-meta__label">ovFacturableEnPortal</span>
                    <strong className="portal-result-meta__value">
                      {ovFacturableEnPortal || "No disponible"}
                    </strong>
                  </div>

                  <div className="portal-result-meta">
                    <span className="portal-result-meta__label">ticketFacturado</span>
                    <strong className="portal-result-meta__value">
                      {ticketFacturado || "No disponible"}
                    </strong>
                  </div>

                  <div className="portal-result-meta">
                    <span className="portal-result-meta__label">orderstatus</span>
                    <strong className="portal-result-meta__value">
                      {orderStatus || "No disponible"}
                    </strong>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="portal-cta-row">
            <Link href={presentation.primaryActionHref} className="portal-button">
              {presentation.primaryActionLabel}
            </Link>
            <Link href={presentation.secondaryActionHref} className="portal-link-button">
              {presentation.secondaryActionLabel}
            </Link>
            {isTicketValidForOnlineBilling && customerId ? (
              <Link
                href={`/datos-fiscales?${fiscalDataQuery}`}
                className="portal-button portal-button--success"
              >
                Continuar y revisar datos fiscales
              </Link>
            ) : null}
          </div>
        </div>

      </section>
    </div>
  );
}
