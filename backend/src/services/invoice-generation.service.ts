import { config } from "../config/env";
import { AppError } from "../errors/app-error";
import { postInvoiceToNetSuite } from "../integrations/netsuite/netsuite-restlet-client";
import type {
  NetSuiteInvoiceFiscalData,
  NetSuiteInvoiceRequest,
  NetSuiteInvoiceResponse
} from "../types/netsuite";

type InvoiceGenerationRequest = {
  salesorder?: unknown;
  ticket?: unknown;
  datosFacturacion?: unknown;
};

function normalizeRequiredValue(value: unknown, fieldName: string): string {
  if (typeof value !== "string") {
    throw new AppError(`El campo ${fieldName} no es válido`);
  }

  const normalizedValue = value.trim();

  if (!normalizedValue) {
    throw new AppError(`El campo ${fieldName} no es válido`);
  }

  return normalizedValue;
}

function normalizeFiscalText(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(`El campo datosFacturacion.${fieldName} no es válido`);
  }

  return value;
}

function normalizeCatalogId(value: unknown, fieldName: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    throw new AppError(`El campo datosFacturacion.${fieldName} no es válido`);
  }

  return value;
}

function normalizeFiscalData(value: unknown): NetSuiteInvoiceFiscalData {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new AppError("El campo datosFacturacion no es válido");
  }

  const fiscalData = value as Record<string, unknown>;
  const rfc = normalizeFiscalText(fiscalData.rfc, "rfc");
  const correo = normalizeFiscalText(fiscalData.correo, "correo");
  const cp = normalizeFiscalText(fiscalData.cp, "cp");
  const pais = normalizeCatalogId(fiscalData.pais, "pais");

  if (!/^([A-ZÑ&]{3}\d{6}[A-Z0-9]{3}|[A-ZÑ&]{4}\d{6}[A-Z0-9]{3})$/i.test(rfc.trim())) {
    throw new AppError("El campo datosFacturacion.rfc no es válido");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
    throw new AppError("El campo datosFacturacion.correo no es válido");
  }

  if (!/^\d{5}$/.test(cp.trim())) {
    throw new AppError("El campo datosFacturacion.cp no es válido");
  }

  if (pais !== 157) {
    throw new AppError("El campo datosFacturacion.pais debe corresponder a México");
  }

  return {
    nombre: normalizeFiscalText(fiscalData.nombre, "nombre"),
    rfc: rfc,
    correo: correo,
    calle: normalizeFiscalText(fiscalData.calle, "calle"),
    colonia: normalizeFiscalText(fiscalData.colonia, "colonia"),
    estado: normalizeCatalogId(fiscalData.estado, "estado"),
    pais: 157,
    cp: cp,
    usoCfdi: normalizeCatalogId(fiscalData.usoCfdi, "usoCfdi"),
    regimen: normalizeCatalogId(fiscalData.regimen, "regimen"),
    delegacion: normalizeFiscalText(fiscalData.delegacion, "delegacion")
  };
}

export async function generateInvoice(
  request: InvoiceGenerationRequest
): Promise<NetSuiteInvoiceResponse> {
  const salesorder = normalizeRequiredValue(request.salesorder, "salesorder");
  const ticket = normalizeRequiredValue(request.ticket, "ticket");

  if (ticket.length < config.ticketMinLength) {
    throw new AppError(
      `El número de ticket debe tener al menos ${config.ticketMinLength} caracteres`
    );
  }

  const payload: NetSuiteInvoiceRequest = {
    salesorder: salesorder,
    ticket: ticket
  };

  if (request.datosFacturacion !== undefined) {
    payload.datosFacturacion = normalizeFiscalData(request.datosFacturacion);
  }

  return postInvoiceToNetSuite(payload);
}