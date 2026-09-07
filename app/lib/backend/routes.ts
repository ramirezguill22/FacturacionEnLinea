export const backendRoutes = {
  catalogos: {
    usosCfdi: "/api/catalogos/usos-cfdi",
    regimenesFiscales: "/api/catalogos/regimenes-fiscales",
    estados: "/api/catalogos/estados"
  },
  clientes: {
    datosFiscales: "/api/clientes/datos-fiscales"
  },
  facturas: {
    generar: "/api/facturas/generar"
  },
  tickets: {
    validar: "/api/tickets/validar"
  }
} as const;