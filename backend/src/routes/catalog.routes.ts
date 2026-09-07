import { Router } from "express";

import {
	getFiscalRegimeCatalogController,
	getMexicanStateCatalogController,
	getUsoCfdiCatalogController
} from "../controllers/catalog.controller";

const catalogRouter = Router();

catalogRouter.get("/usos-cfdi", getUsoCfdiCatalogController);
catalogRouter.get("/regimenes-fiscales", getFiscalRegimeCatalogController);
catalogRouter.get("/estados", getMexicanStateCatalogController);

export { catalogRouter };