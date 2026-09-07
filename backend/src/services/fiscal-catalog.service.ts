type FiscalCatalogOption = {
  id: string;
  text: string;
};

type FiscalCatalogApiResponse = {
  success: true;
  status: "encontrado";
  message: string;
  data: {
    options: FiscalCatalogOption[];
  };
};

const fiscalRegimeOptions: FiscalCatalogOption[] = [
  { id: "1", text: "601-General de Ley Personas Morales" },
  { id: "2", text: "603-Personas Morales con Fines no Lucrativos" },
  { id: "3", text: "605-Sueldos y Salarios e Ingresos Asimilados a Salarios" },
  { id: "4", text: "606-Arrendamiento" },
  { id: "5", text: "608-Demás ingresos" },
  { id: "6", text: "609-Consolidación" },
  { id: "7", text: "610-Residentes en el Extranjero sin Establecimiento Permanente en México" },
  { id: "8", text: "611-Ingresos por Dividendos (socios y accionistas)" },
  { id: "9", text: "612-Personas Físicas con Actividades Empresariales y Profesionales" },
  { id: "10", text: "614-Ingresos por intereses" },
  { id: "11", text: "616-Sin obligaciones fiscales" },
  { id: "12", text: "620-Sociedades Cooperativas de Producción que optan por diferir sus ingresos" },
  { id: "13", text: "621-Incorporación Fiscal" },
  { id: "14", text: "622-Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras" },
  { id: "15", text: "623-Opcional para Grupos de Sociedades" },
  { id: "16", text: "624-Coordinados" },
  { id: "17", text: "628-Hidrocarburos" },
  { id: "18", text: "607-Régimen de Enajenación o Adquisición de Bienes" },
  { id: "19", text: "629-De los Regímenes Fiscales Preferentes y de las Empresas Multinacionales" },
  { id: "20", text: "630-Enajenación de acciones en bolsa de valores" },
  { id: "21", text: "615-Régimen de los ingresos por obtención de premios" },
  { id: "22", text: "626-Régimen Simplificado de Confianza" },
  { id: "23", text: "625-Régimen de las Actividades Empresariales con ingresos a través de plataformas Tecnológicas" },
  { id: "24", text: "626-Régimen Simplificado de Confianza" }
];

const mexicanStateOptions: FiscalCatalogOption[] = [
  { id: "500", text: "Aguascalientes" },
  { id: "502", text: "Baja California Sur" },
  { id: "503", text: "Campeche" },
  { id: "504", text: "Chiapas" },
  { id: "505", text: "Chihuahua" },
  { id: "506", text: "Coahuila" },
  { id: "507", text: "Colima" },
  { id: "509", text: "Durango" },
  { id: "510", text: "Guanajuato" },
  { id: "511", text: "Guerrero" },
  { id: "512", text: "Hidalgo" },
  { id: "513", text: "Jalisco" },
  { id: "514", text: "Estado de México" },
  { id: "515", text: "Michoacán" },
  { id: "516", text: "Morelos" },
  { id: "517", text: "Nayarit" },
  { id: "518", text: "Nuevo León" },
  { id: "519", text: "Oaxaca" },
  { id: "520", text: "Puebla" },
  { id: "521", text: "Querétaro" },
  { id: "522", text: "Quintana Roo" },
  { id: "523", text: "San Luis Potosí" },
  { id: "524", text: "Sinaloa" },
  { id: "525", text: "Sonora" },
  { id: "526", text: "Tabasco" },
  { id: "527", text: "Tamaulipas" },
  { id: "528", text: "Tlaxcala" },
  { id: "529", text: "Veracruz" },
  { id: "530", text: "Yucatán" },
  { id: "531", text: "Zacatecas" },
  { id: "532", text: "Baja California" },
  { id: "533", text: "Ciudad de México" },
  { id: "30000", text: "Coahuila de Zaragoza" }
];

function buildCatalogResponse(
  message: string,
  options: FiscalCatalogOption[]
): FiscalCatalogApiResponse {
  return {
    success: true,
    status: "encontrado",
    message: message,
    data: {
      options: options
    }
  };
}

export function getFiscalRegimeCatalog(): FiscalCatalogApiResponse {
  return buildCatalogResponse(
    "Catálogo de Régimen fiscal localizado correctamente.",
    fiscalRegimeOptions
  );
}

export function getMexicanStateCatalog(): FiscalCatalogApiResponse {
  return buildCatalogResponse(
    "Catálogo de estados de México localizado correctamente.",
    mexicanStateOptions
  );
}