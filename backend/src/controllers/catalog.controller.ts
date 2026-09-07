import type { NextFunction, Request, Response } from "express";

import {
  getFiscalRegimeCatalog,
  getMexicanStateCatalog
} from "../services/fiscal-catalog.service";
import { getUsoCfdiCatalog } from "../services/uso-cfdi-catalog.service";

export function getFiscalRegimeCatalogController(
  _request: Request,
  response: Response
) {
  return response.status(200).json(getFiscalRegimeCatalog());
}

export function getMexicanStateCatalogController(
  _request: Request,
  response: Response
) {
  return response.status(200).json(getMexicanStateCatalog());
}

export async function getUsoCfdiCatalogController(
  _request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    const result = await getUsoCfdiCatalog();

    return response.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}