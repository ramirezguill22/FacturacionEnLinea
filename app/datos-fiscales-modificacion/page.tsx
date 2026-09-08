"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

type CustomerFiscalInfoResponse = {
  success: boolean;
  status: string;
  message: string;
  data?: {
    customerId?: string;
    razonSocial?: string;
    rfc?: string;
    correo?: string;
    usoCfdiId?: string;
    usoCfdi?: string;
    regimenFiscalId?: string;
    regimenFiscal?: string;
    calle?: string;
    colonia?: string;
    estadoId?: string;
    estado?: string;
    paisId?: string;
    pais?: string;
    codigoPostal?: string;
    delegacion?: string;
  };
};

type CatalogOption = {
  id: string;
  text: string;
};

type CatalogResponse = {
  success: boolean;
  status: string;
  message: string;
  data?: {
    options?: CatalogOption[];
  };
};

type InvoiceResponse = {
  success: boolean;
  estatusTimbrado?: "EXITO" | "ERROR";
  mensaje?: string;
  message?: string;
  data?: {
    facturaTranId?: string;
    uuid?: string | null;
    fechaTimbrado?: string | null;
  };
};

const MEXICO_COUNTRY_ID = "157";
const MEXICO_COUNTRY_NAME = "México";
const INVOICE_ERROR_MESSAGE =
  "Estimado cliente: Hubo un error al generar su factura en línea. Por favor, comuníquese con el área de atención a clientes al teléfono 01800 700 5050 o escríbanos a atencion.clientes@grupocoresa.com y con gusto le atenderemos. Pedimos disculpas por las molestias causadas. Atentamente: Grupo Coresa.";
const RFC_PATTERN = /^([A-ZÑ&]{3}\d{6}[A-Z0-9]{3}|[A-ZÑ&]{4}\d{6}[A-Z0-9]{3})$/;
const STATE_ID_BY_CODE: Record<string, string> = {
  AG: "500", BC: "532", BS: "502", CM: "503", CS: "504", CH: "505",
  CO: "30000", CL: "507", DF: "533", DG: "509", GT: "510", GR: "511",
  HG: "512", JA: "513", MX: "514", MI: "515", MO: "516", NA: "517",
  NL: "518", OA: "519", PU: "520", QT: "521", QR: "522", SL: "523",
  SI: "524", SO: "525", TB: "526", TM: "527", TL: "528", VE: "529",
  YU: "530", ZA: "531"
};

function normalizeCatalogText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().trim();
}

function resolveStateId(stateId: string, stateText: string, options: CatalogOption[]): string {
  if (options.some((option) => option.id === stateId)) {
    return stateId;
  }

  const mappedId = STATE_ID_BY_CODE[stateId.toUpperCase()] ?? STATE_ID_BY_CODE[stateText.toUpperCase()];

  if (mappedId && options.some((option) => option.id === mappedId)) {
    return mappedId;
  }

  const normalizedState = normalizeCatalogText(stateText || stateId);
  return options.find((option) => normalizeCatalogText(option.text) === normalizedState)?.id ?? "";
}

function FiscalDataModificationPageContent() {
  const searchParams = useSearchParams();
  const invoiceRequestStarted = useRef(false);
  const customerId = searchParams.get("customerId")?.trim() ?? "";
  const ticket = searchParams.get("ticket")?.trim() ?? "";
  const salesOrderTranId = searchParams.get("salesOrderTranId")?.trim() ?? "";
  const total = searchParams.get("total")?.trim() ?? "";
  const currency = searchParams.get("currency")?.trim() ?? "";
  const totalDisplay = [total, currency].filter(Boolean).join(" ");
  const [result, setResult] = useState<CustomerFiscalInfoResponse | null>(null);
  const [usoCfdiOptions, setUsoCfdiOptions] = useState<CatalogOption[]>([]);
  const [fiscalRegimeOptions, setFiscalRegimeOptions] = useState<CatalogOption[]>([]);
  const [stateOptions, setStateOptions] = useState<CatalogOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [isGeneratingInvoice, setIsGeneratingInvoice] = useState(false);
  const [invoiceResult, setInvoiceResult] = useState<InvoiceResponse | null>(null);
  const [isAmbiguousResult, setIsAmbiguousResult] = useState(false);
  const [razonSocial, setRazonSocial] = useState("");
  const [rfc, setRfc] = useState("");
  const [correo, setCorreo] = useState("");
  const [calle, setCalle] = useState("");
  const [colonia, setColonia] = useState("");
  const [estadoId, setEstadoId] = useState("");
  const [codigoPostal, setCodigoPostal] = useState("");
  const [delegacion, setDelegacion] = useState("");
  const [usoCfdiId, setUsoCfdiId] = useState("");
  const [regimenFiscalId, setRegimenFiscalId] = useState("");

  useEffect(() => {
    if (!customerId) {
      setResult(null);
      setErrorMessage("No se recibió un id interno de cliente para modificar los datos fiscales.");
      setIsLoading(false);
      return;
    }

    let isCancelled = false;

    async function loadData() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const fiscalResponse = await fetch("/api/clientes/datos-fiscales", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ customerId: customerId })
        });
        const fiscalInfo = (await fiscalResponse.json()) as CustomerFiscalInfoResponse;

        if (isCancelled) {
          return;
        }

        setResult(fiscalInfo);

        if (!fiscalInfo.success || !fiscalInfo.data) {
          setErrorMessage(fiscalInfo.message);
          return;
        }

        const [usoCfdiResponse, fiscalRegimeResponse, stateResponse] = await Promise.all([
          fetch("/api/catalogos/usos-cfdi", { method: "GET", cache: "no-store" }),
          fetch("/api/catalogos/regimenes-fiscales", { method: "GET", cache: "no-store" }),
          fetch("/api/catalogos/estados", { method: "GET", cache: "no-store" })
        ]);
        const [usoCfdiCatalog, fiscalRegimeCatalog, stateCatalog] = await Promise.all([
          usoCfdiResponse.json() as Promise<CatalogResponse>,
          fiscalRegimeResponse.json() as Promise<CatalogResponse>,
          stateResponse.json() as Promise<CatalogResponse>
        ]);

        if (isCancelled) {
          return;
        }

        const failedCatalog = [usoCfdiCatalog, fiscalRegimeCatalog, stateCatalog].find(
          (catalog) => !catalog.success
        );

        if (failedCatalog) {
          setErrorMessage(failedCatalog.message);
          return;
        }

        const loadedStateOptions = stateCatalog.data?.options ?? [];

        setRazonSocial(fiscalInfo.data.razonSocial ?? "");
        setRfc((fiscalInfo.data.rfc ?? "").toUpperCase());
        setCorreo(fiscalInfo.data.correo ?? "");
        setCalle(fiscalInfo.data.calle ?? "");
        setColonia(fiscalInfo.data.colonia ?? "");
        setEstadoId(resolveStateId(fiscalInfo.data.estadoId ?? "", fiscalInfo.data.estado ?? "", loadedStateOptions));
        setCodigoPostal(fiscalInfo.data.codigoPostal ?? "");
        setDelegacion(fiscalInfo.data.delegacion ?? "");
        setUsoCfdiId(fiscalInfo.data.usoCfdiId ?? "");
        setRegimenFiscalId(fiscalInfo.data.regimenFiscalId ?? "");
        setUsoCfdiOptions(usoCfdiCatalog.data?.options ?? []);
        setFiscalRegimeOptions(fiscalRegimeCatalog.data?.options ?? []);
        setStateOptions(loadedStateOptions);
      } catch {
        if (isCancelled) {
          return;
        }

        setResult(null);
        setErrorMessage("No fue posible obtener la información necesaria para modificar los datos fiscales.");
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      isCancelled = true;
    };
  }, [customerId]);

  useEffect(() => {
    if (!isConfirmationOpen || isGeneratingInvoice) {
      return;
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsConfirmationOpen(false);
      }
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isConfirmationOpen, isGeneratingInvoice]);

  function handleReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!RFC_PATTERN.test(rfc.trim().toUpperCase())) {
      setErrorMessage("Ingresa un RFC válido de 12 o 13 caracteres.");
      return;
    }

    if (!/^\d{5}$/.test(codigoPostal.trim())) {
      setErrorMessage("El código postal debe contener exactamente 5 dígitos.");
      return;
    }

    if (!estadoId || !usoCfdiId || !regimenFiscalId) {
      setErrorMessage("Selecciona Estado, Uso de CFDI y Régimen fiscal.");
      return;
    }

    if (!ticket || !salesOrderTranId) {
      setErrorMessage("No fue posible identificar el ticket y la orden de venta.");
      return;
    }

    setIsConfirmationOpen(true);
  }

  async function handleGenerateInvoice() {
    if (invoiceRequestStarted.current || isGeneratingInvoice || invoiceResult) {
      return;
    }

    invoiceRequestStarted.current = true;
    setIsGeneratingInvoice(true);
    setErrorMessage(null);
    setIsAmbiguousResult(false);

    try {
      const response = await fetch("/api/facturas/generar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          salesorder: salesOrderTranId,
          ticket: ticket,
          datosFacturacion: {
            nombre: razonSocial,
            rfc: rfc,
            correo: correo,
            calle: calle,
            colonia: colonia,
            estado: Number(estadoId),
            pais: Number(MEXICO_COUNTRY_ID),
            cp: codigoPostal,
            usoCfdi: Number(usoCfdiId),
            regimen: Number(regimenFiscalId),
            delegacion: delegacion
          }
        })
      });
      const invoice = (await response.json()) as InvoiceResponse;

      setInvoiceResult(invoice);
      setIsConfirmationOpen(false);
    } catch {
      setInvoiceResult({ success: false });
      setIsAmbiguousResult(true);
      setIsConfirmationOpen(false);
    } finally {
      setIsGeneratingInvoice(false);
    }
  }

  const selectedState = stateOptions.find((option) => option.id === estadoId)?.text ?? "";
  const selectedUsoCfdi = usoCfdiOptions.find((option) => option.id === usoCfdiId)?.text ?? "";
  const selectedRegime = fiscalRegimeOptions.find((option) => option.id === regimenFiscalId)?.text ?? "";
  const isInvoiceSuccess = invoiceResult?.success === true && invoiceResult.estatusTimbrado === "EXITO";

  return (
    <div className="portal-page">
      <section className="portal-grid-two portal-grid-single">
        <div className="portal-card portal-result-card">
          <div className="portal-section-head">
            <span className="portal-eyebrow">{invoiceResult ? "Proceso finalizado" : "Siguiente paso"}</span>
            <h1>
              {invoiceResult
                ? isInvoiceSuccess
                  ? "Factura generada"
                  : "Resultado de facturación"
                : "Modificación de datos fiscales"}
            </h1>
            {invoiceResult ? (
              <div className={`portal-guidance-box ${isInvoiceSuccess ? "is-success" : "is-error"}`}>
                {isInvoiceSuccess
                  ? "La operación terminó correctamente. Consulta a continuación los datos de tu factura."
                  : "La operación terminó con una incidencia. Consulta a continuación las indicaciones de atención."}
              </div>
            ) : (
              <div className="portal-guidance-box">
                Revisa y ajusta los campos editables con base en tu constancia de situación fiscal
                recientemente actualizada antes de continuar con el proceso de facturación.
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="portal-result-summary">
              <div className="portal-result-summary__head">
                <span className="portal-eyebrow">Consulta en proceso</span>
                <strong>Preparando la pantalla de modificación fiscal</strong>
              </div>
            </div>
          ) : null}

          {errorMessage ? <div className="portal-error-box">{errorMessage}</div> : null}
          {invoiceResult ? (
            <div className={`portal-invoice-result ${isInvoiceSuccess ? "is-success" : "is-error"}`}>
              <span className="portal-eyebrow">Resultado de facturación</span>
              <h2>{isInvoiceSuccess ? "Factura creada con éxito" : "No fue posible completar la facturación"}</h2>
              {isInvoiceSuccess ? (
                <>
                  <p>Tu factura fue creada y timbrada correctamente.</p>
                  <div className="portal-result-summary__grid">
                    {invoiceResult.data?.facturaTranId ? (
                      <div className="portal-result-meta">
                        <span className="portal-result-meta__label">Factura</span>
                        <strong className="portal-result-meta__value">{invoiceResult.data.facturaTranId}</strong>
                      </div>
                    ) : null}
                    {invoiceResult.data?.uuid ? (
                      <div className="portal-result-meta portal-result-meta--wide">
                        <span className="portal-result-meta__label">UUID</span>
                        <strong className="portal-result-meta__value">{invoiceResult.data.uuid}</strong>
                      </div>
                    ) : null}
                    {invoiceResult.data?.fechaTimbrado ? (
                      <div className="portal-result-meta">
                        <span className="portal-result-meta__label">Fecha de timbrado</span>
                        <strong className="portal-result-meta__value">{invoiceResult.data.fechaTimbrado}</strong>
                      </div>
                    ) : null}
                  </div>
                </>
              ) : (
                <>
                  <p>{INVOICE_ERROR_MESSAGE}</p>
                  <div className="portal-support-links">
                    <a href="mailto:atencion.clientes@grupocoresa.com">atencion.clientes@grupocoresa.com</a>
                    <a href="https://www.grupocoresa.com/" target="_blank" rel="noreferrer">www.grupocoresa.com</a>
                  </div>
                  {isAmbiguousResult ? (
                    <strong className="portal-transaction-warning">
                      No intentes generar la factura nuevamente. Primero solicita que se verifique el resultado en NetSuite.
                    </strong>
                  ) : null}
                </>
              )}
            </div>
          ) : result?.data && result.success ? (
            <div className="portal-result-grid">
              {ticket || salesOrderTranId || totalDisplay ? (
                <div className="portal-result-summary">
                  <div className="portal-result-summary__head">
                    <span className="portal-eyebrow">Datos de la compra</span>
                    <strong>Resumen del ticket validado</strong>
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

                    {totalDisplay ? (
                      <div className="portal-result-meta">
                        <span className="portal-result-meta__label">Total</span>
                        <strong className="portal-result-meta__value">{totalDisplay}</strong>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <form className="portal-result-summary portal-fiscal-editor" onSubmit={handleReview}>
                  <div className="portal-fiscal-editor__head">
                    <div>
                      <span className="portal-eyebrow">Información fiscal localizada</span>
                      <strong>Actualiza los datos de esta factura</strong>
                    </div>
                    <span className="portal-fiscal-editor__badge">Campos obligatorios</span>
                  </div>

                  <p className="portal-fiscal-editor__guidance">
                    Revisa cada campo y modifica únicamente la información que necesites corregir.
                    Al continuar podrás confirmar todos los datos antes de generar la factura.
                  </p>

                  <div className="portal-fiscal-form-grid">
                    <label className="portal-fiscal-field portal-fiscal-field--wide">
                      <span>Razón social / Nombre</span>
                      <input className="portal-input" value={razonSocial} onChange={(event) => setRazonSocial(event.target.value)} maxLength={150} required />
                    </label>
                    <label className="portal-fiscal-field">
                      <span>RFC</span>
                      <input className="portal-input" value={rfc} onChange={(event) => setRfc(event.target.value.toUpperCase())} maxLength={13} autoCapitalize="characters" required />
                    </label>
                    <label className="portal-fiscal-field">
                      <span>Correo</span>
                      <input className="portal-input" type="email" value={correo} onChange={(event) => setCorreo(event.target.value)} maxLength={254} required />
                    </label>
                    <label className="portal-fiscal-field portal-fiscal-field--wide">
                      <span>Calle</span>
                      <input className="portal-input" value={calle} onChange={(event) => setCalle(event.target.value)} maxLength={150} required />
                    </label>
                    <label className="portal-fiscal-field">
                      <span>Colonia</span>
                      <input className="portal-input" value={colonia} onChange={(event) => setColonia(event.target.value)} maxLength={100} required />
                    </label>
                    <label className="portal-fiscal-field">
                      <span>Estado</span>
                      <select className="portal-input" value={estadoId} onChange={(event) => setEstadoId(event.target.value)} required>
                        <option value="">Selecciona un estado</option>
                        {stateOptions.map((option) => <option key={option.id} value={option.id}>{option.text}</option>)}
                      </select>
                    </label>
                    <label className="portal-fiscal-field">
                      <span>País</span>
                      <input className="portal-input" value={MEXICO_COUNTRY_NAME} disabled />
                      <small>Dato fijo para esta facturación</small>
                    </label>
                    <label className="portal-fiscal-field">
                      <span>Código postal</span>
                      <input className="portal-input" value={codigoPostal} onChange={(event) => setCodigoPostal(event.target.value.replace(/\D/g, "").slice(0, 5))} inputMode="numeric" pattern="\d{5}" maxLength={5} required />
                    </label>
                    <label className="portal-fiscal-field portal-fiscal-field--wide">
                      <span>Delegación / Municipio</span>
                      <input className="portal-input" value={delegacion} onChange={(event) => setDelegacion(event.target.value)} maxLength={100} required />
                    </label>
                    <label className="portal-fiscal-field portal-fiscal-field--wide">
                      <span>Uso de CFDI</span>
                      <select className="portal-input" value={usoCfdiId} onChange={(event) => setUsoCfdiId(event.target.value)} required>
                        <option value="">Selecciona una opción</option>
                        {usoCfdiOptions.map((option) => <option key={option.id} value={option.id}>{option.text}</option>)}
                      </select>
                    </label>
                    <label className="portal-fiscal-field portal-fiscal-field--wide">
                      <span>Régimen fiscal</span>
                      <select className="portal-input" value={regimenFiscalId} onChange={(event) => setRegimenFiscalId(event.target.value)} required>
                        <option value="">Selecciona una opción</option>
                        {fiscalRegimeOptions.map((option) => <option key={option.id} value={option.id}>{option.text}</option>)}
                      </select>
                    </label>
                  </div>

                  <div className="portal-cta-row">
                    <button type="submit" className="portal-button portal-button--success" disabled={isGeneratingInvoice}>
                      Revisar datos y continuar
                    </button>
                    <span className="portal-fiscal-editor__next-step">No se generará la factura hasta que confirmes el resumen.</span>
                  </div>
              </form>
            </div>
          ) : null}

          <div className="portal-cta-row">
            <Link href="/iniciar-facturacion" className="portal-button">
              Validar otro ticket
            </Link>
            <Link href={`/datos-fiscales?${new URLSearchParams({
              customerId: customerId,
              ticket: ticket,
              salesOrderTranId: salesOrderTranId,
              total: total,
              currency: currency
            }).toString()}`} className="portal-link-button">
              Regresar a datos fiscales
            </Link>
          </div>
        </div>
      </section>

      {isConfirmationOpen ? (
        <div className="portal-modal-backdrop">
          <section className={`portal-confirmation-modal ${isGeneratingInvoice ? "is-processing" : ""}`} role="dialog" aria-modal="true" aria-labelledby="invoice-confirmation-title" aria-describedby="invoice-confirmation-description">
            <div className="portal-confirmation-modal__head">
              <span className="portal-eyebrow">{isGeneratingInvoice ? "Facturación en proceso" : "Confirmación final"}</span>
              <h2 id="invoice-confirmation-title">
                {isGeneratingInvoice ? "Estamos generando tu factura" : "¿Los datos para tu factura son correctos?"}
              </h2>
              <p id="invoice-confirmation-description">
                {isGeneratingInvoice
                  ? "Espera mientras se crea y timbra la factura. No cierres ni actualices esta ventana."
                  : "Revisa la información. Después de confirmar comenzará la creación y el timbrado de la factura."}
              </p>
            </div>

            {isGeneratingInvoice ? (
              <div className="portal-invoice-processing" role="status" aria-live="polite">
                <span className="portal-spinner" aria-hidden="true" />
                <div>
                  <strong>Procesando tu solicitud</strong>
                  <span>Este proceso puede tardar unos momentos.</span>
                </div>
              </div>
            ) : null}

            <div className="portal-confirmation-summary">
              <div><span>Orden de venta</span><strong>{salesOrderTranId}</strong></div>
              <div><span>Ticket</span><strong>{ticket}</strong></div>
              <div><span>Razón social</span><strong>{razonSocial}</strong></div>
              <div><span>RFC</span><strong>{rfc}</strong></div>
              <div><span>Correo</span><strong>{correo}</strong></div>
              <div><span>Dirección</span><strong>{calle}, {colonia}, {delegacion}, {selectedState}, {codigoPostal}, {MEXICO_COUNTRY_NAME}</strong></div>
              <div><span>Uso de CFDI</span><strong>{selectedUsoCfdi}</strong></div>
              <div><span>Régimen fiscal</span><strong>{selectedRegime}</strong></div>
            </div>

            <div className="portal-cta-row portal-confirmation-modal__actions">
              <button type="button" className="portal-link-button" onClick={() => setIsConfirmationOpen(false)} disabled={isGeneratingInvoice} autoFocus>
                Regresar y corregir
              </button>
              <button type="button" className="portal-button portal-button--success" onClick={handleGenerateInvoice} disabled={isGeneratingInvoice}>
                {isGeneratingInvoice ? (
                  <>
                    <span className="portal-spinner portal-spinner--button" aria-hidden="true" />
                    Generando factura
                  </>
                ) : "Confirmar y generar factura"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

export default function FiscalDataModificationPage() {
  return (
    <Suspense fallback={null}>
      <FiscalDataModificationPageContent />
    </Suspense>
  );
}