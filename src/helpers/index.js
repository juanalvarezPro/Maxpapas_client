export const formatearDinero = (cantidad) => {
  if (cantidad == 0 || cantidad== NaN) {
    return "$ 0.000";
  }
  const cantidadAbsolute = Math.abs(cantidad);
  return cantidadAbsolute.toLocaleString("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
};

export const formatter = new Intl.ListFormat("es", {
  style: "long",
  type: "conjunction",
});


export const ReduceCantidad = (producto) => {
  return producto.reduce(
    (total, producto) => total + producto.cantidad,
    0
  );
};

export const ReduceTotal = (producto) => {
  return producto.reduce(
    (total, producto) =>
      total + producto.cantidad * producto.precio,
    0
  );
};
export const filterCategory = (id, productos) => {

  if(id!== 9){
    return productos.filter((producto) => producto.categoria_id === id);
  }

  return productos.filter((producto) =>producto.categoria_id === id && !producto.comboPrincipal);
  
};

// ---- Turnero (sin base de datos: se guarda en memoria del navegador) ----
const TURNOS_KEY = "MAXPAPAS_TURNOS";
const leerTurnos = () => {
  try {
    return JSON.parse(localStorage.getItem(TURNOS_KEY)) || {};
  } catch {
    return {};
  }
};
export const getTurno = (pedidoId) => leerTurnos()[pedidoId] ?? "";
export const setTurno = (pedidoId, turno) => {
  const turnos = leerTurnos();
  if (turno === "" || turno == null) delete turnos[pedidoId];
  else turnos[pedidoId] = turno;
  localStorage.setItem(TURNOS_KEY, JSON.stringify(turnos));
};

// ---- Tiempo estimado de preparación ----
export const MINUTOS_POR_PEDIDO = 4;
// El turnero es de 2 dígitos: va de 00 a 99 y vuelve a 00.
export const TURNOS_EN_TURNERO = 100;
// Cuántos turnos faltan desde el actual hasta el del cliente, dando la vuelta en 99 → 00.
// Ej: actual 95, cliente 12 → 17 turnos.
export const turnosFaltantes = (actual, cliente) =>
  (((cliente - actual) % TURNOS_EN_TURNERO) + TURNOS_EN_TURNERO) % TURNOS_EN_TURNERO;
export const formatearMinutos = (minutos) => {
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
};
