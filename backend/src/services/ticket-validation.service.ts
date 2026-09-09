import { config } from "../config/env";
import { AppError } from "../errors/app-error";
import { validateTicketAgainstNetSuite } from "./netsuite-ticket.service";
import type {
  NetSuiteTicketValidationResponse,
  TicketValidationApiResponse,
  TicketValidationStatus
} from "../types/netsuite";

type TicketValidationRequest = {
  ticket?: unknown;
  numeroTicket?: unknown;
};

const MAX_TICKET_LENGTH = 64;
const TICKET_PATTERN = /^[A-Za-z0-9_-]+$/;

function normalizeTicketValue(ticketValue: unknown): string {
  if (typeof ticketValue !== "string") {
    throw new AppError("El número de ticket no es válido");
  }

  const normalizedTicket = ticketValue.trim();

  if (!normalizedTicket) {
    throw new AppError("El número de ticket no es válido");
  }

  if (normalizedTicket.length < config.ticketMinLength) {
    throw new AppError(
      `El número de ticket debe tener al menos ${config.ticketMinLength} caracteres`
    );
  }

  if (
    normalizedTicket.length > MAX_TICKET_LENGTH ||
    !TICKET_PATTERN.test(normalizedTicket)
  ) {
    throw new AppError("El número de ticket contiene caracteres no permitidos");
  }

  return normalizedTicket;
}

function isSuccessfulStatus(status: TicketValidationStatus): boolean {
  return status === "encontrado";
}

function normalizeTicketValidationResponse(
  result: NetSuiteTicketValidationResponse,
  requestedTicket: string
): TicketValidationApiResponse {
  const status =
    result.status === "encontrado" && result.orderStatus !== "F"
      ? "no_elegible"
      : result.status;
  const message =
    status === "no_elegible" && result.status === "encontrado"
      ? "La Orden de Venta no tiene un estado elegible para facturación."
      : result.message;

  return {
    success: isSuccessfulStatus(status),
    status,
    message,
    data: {
      ticket: result.ticket ?? requestedTicket,
      salesOrderId: result.salesOrderId,
      salesOrderTranId: result.salesOrderTranId,
      customerId: result.customerId,
      total: result.total,
      currency: result.currency,
      dateCreated: result.dateCreated,
      ovFacturableEnPortal: result.ovFacturableEnPortal,
      ticketFacturado: result.ticketFacturado,
      orderStatus: result.orderStatus,
      matches: result.matches,
      ticketField: result.ticketField
    }
  };
}

export async function validateTicket(
  request: TicketValidationRequest
): Promise<TicketValidationApiResponse> {
  const normalizedTicket = normalizeTicketValue(request.ticket ?? request.numeroTicket);
  const result = await validateTicketAgainstNetSuite({ ticket: normalizedTicket });

  return normalizeTicketValidationResponse(result, normalizedTicket);
}