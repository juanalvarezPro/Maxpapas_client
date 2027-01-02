import { categoriaAdiciones, categoriaBebidas } from "../utils/global.js";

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
export const TURNOS_KEY = "MAXPAPAS_TURNOS";
export const getTurnos = () => {
  try {
    return JSON.parse(localStorage.getItem(TURNOS_KEY)) || {};
  } catch {
    return {};
  }
};
export const getTurno = (pedidoId) => getTurnos()[pedidoId] ?? "";
export const setTurno = (pedidoId, turno) => {
  const turnos = getTurnos();
  if (turno === "" || turno == null) delete turnos[pedidoId];
  else turnos[pedidoId] = turno;
  localStorage.setItem(TURNOS_KEY, JSON.stringify(turnos));
};

// Busca por turno ("5" encuentra "05" y "04-05-06") o, si se escriben letras, por nombre del cliente.
export const coincideBusqueda = (pedido, busqueda) => {
  const texto = busqueda.trim().toLowerCase();
  if (!texto) return true;
  if (/^[\d\s,-]+$/.test(texto)) {
    const turnos = parsearTurnos(getTurno(pedido.id));
    return parsearTurnos(texto).every((t) => turnos.includes(t));
  }
  return String(pedido.cliente ?? "").toLowerCase().includes(texto);
};

// ---- Hora en que se hizo el pedido ----
export const getFechaPedido = (pedido) => {
  const fecha = new Date(pedido.created_at ?? pedido.updated_at ?? NaN);
  return isNaN(fecha) ? null : fecha;
};
// Hoy: "7:45 p. m.". Otro día: "30 dic, 7:45 p. m."
export const formatearHoraPedido = (pedido) => {
  return formatearHora(getFechaPedido(pedido));
};
export const formatearHora = (fecha) => {
  if (!fecha) return "";
  const hora = fecha.toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", hour12: true });
  if (fecha.toDateString() === new Date().toDateString()) return hora;
  return `${fecha.toLocaleDateString("es-CO", { day: "numeric", month: "short" })}, ${hora}`;
};

// ---- Órdenes archivadas (sin base de datos: se guarda en memoria del navegador) ----
// Solo se guardan los ids. En el servidor la orden sigue pendiente.
const ARCHIVADOS_KEY = "MAXPAPAS_ARCHIVADOS";
export const getArchivados = () => {
  try {
    const ids = JSON.parse(localStorage.getItem(ARCHIVADOS_KEY));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};
export const setArchivado = (pedidoId, archivado) => {
  const ids = getArchivados().filter((id) => id !== pedidoId);
  if (archivado) ids.push(pedidoId);
  localStorage.setItem(ARCHIVADOS_KEY, JSON.stringify(ids));
  return ids;
};

// ---- Órdenes impresas (sin base de datos: se guarda en memoria del navegador) ----
// Guarda la hora de la última impresión de cada orden: { [id]: fecha ISO }.
export const IMPRESOS_KEY = "MAXPAPAS_IMPRESOS";
export const getImpresos = () => {
  try {
    return JSON.parse(localStorage.getItem(IMPRESOS_KEY)) || {};
  } catch {
    return {};
  }
};
export const marcarImpresos = (ids, fecha) => {
  const impresos = getImpresos();
  ids.forEach((id) => { impresos[id] = fecha.toISOString(); });
  localStorage.setItem(IMPRESOS_KEY, JSON.stringify(impresos));
  return impresos;
};

// ---- Órdenes ocultas ----
// Órdenes con errores (26553: quedó con precio 0) que no se muestran en Recibidos ni en Archivados.
const ORDENES_OCULTAS = [26553];
export const estaOculta = (pedidoId) => ORDENES_OCULTAS.includes(Number(pedidoId));

// ---- Agrupar órdenes en una sola factura ----
// Las órdenes no se modifican: solo se suman para cobrarlas e imprimirlas juntas.
export const agruparPedidos = (pedidos) => {
  const unir = (valores, separador) => [...new Set(valores.filter(Boolean))].join(separador);
  return {
    ...pedidos[0],
    ids: pedidos.map((p) => p.id),
    cliente: unir(pedidos.map((p) => p.cliente), ", "),
    turno: unir(pedidos.map((p) => getTurno(p.id)), "-"),
    productos: pedidos.flatMap((p) => p.productos),
    total: pedidos.reduce((suma, p) => suma + Number(p.total), 0),
  };
};

// ---- Tiempo estimado de preparación ----
export const MINUTOS_POR_PEDIDO = 4;
// El turnero es de 2 dígitos: va de 00 a 99 y vuelve a 00.
export const TURNOS_EN_TURNERO = 100;
// Cuántos turnos faltan desde el actual hasta el del cliente, dando la vuelta en 99 → 00.
// Ej: actual 95, cliente 12 → 17 turnos.
export const turnosFaltantes = (actual, cliente) =>
  (((cliente - actual) % TURNOS_EN_TURNERO) + TURNOS_EN_TURNERO) % TURNOS_EN_TURNERO;

// Un pedido grande puede tener varios fichos separados con guion: "99-00-01".
// Devuelve los números de turno (0–99) o [] si no hay ninguno válido.
export const parsearTurnos = (texto) =>
  String(texto ?? "")
    .split(/[-–—\s,]+/)
    .map((t) => parseInt(t, 10))
    .filter((n) => !isNaN(n))
    .map((n) => ((n % TURNOS_EN_TURNERO) + TURNOS_EN_TURNERO) % TURNOS_EN_TURNERO);

// Turnos que faltan hasta que salga el último ficho del pedido.
export const turnosFaltantesPedido = (actual, textoTurnos) => {
  const turnos = parsearTurnos(textoTurnos);
  if (isNaN(actual) || turnos.length === 0) return null;
  const faltantes = turnos.map((t) => turnosFaltantes(actual, t));
  // En "99-00-01" con el actual en 00, el 99 ya salió: solo cuentan los que faltan.
  const porSalir = faltantes.filter((f) => !yaPaso(f));
  return Math.max(...(porSalir.length ? porSalir : faltantes));
};

// El turnero da la vuelta, así que un turno a más de media vuelta se toma como ya llamado.
export const yaPaso = (faltan) => faltan > TURNOS_EN_TURNERO / 2;

// Turnos en espera, del más próximo al último. Deja fuera los que ya pasaron y las
// órdenes de hace más de 12 horas (p. ej. archivadas de otro día), cuyo turno ya no vale.
const HORAS_TURNO_VIGENTE = 12;
export const colaDeTurnos = (pedidos, turnos, turnoActual) => {
  const desde = Date.now() - HORAS_TURNO_VIGENTE * 60 * 60 * 1000;
  return pedidos
    .filter((pedido) => (getFechaPedido(pedido)?.getTime() ?? Date.now()) >= desde)
    .map(({ id }) => ({
      id,
      turno: parsearTurnos(turnos[id]).map((t) => String(t).padStart(2, "0")).join("-"),
      faltan: turnosFaltantesPedido(parseInt(turnoActual, 10), turnos[id]),
    }))
    .filter(({ faltan }) => faltan != null && !yaPaso(faltan))
    .sort((a, b) => a.faltan - b.faltan);
};

export const siguienteTurno = (actual) => {
  const n = parseInt(actual, 10);
  const siguiente = isNaN(n) ? 0 : (n + 1) % TURNOS_EN_TURNERO;
  return String(siguiente).padStart(2, "0");
};

// ---- Ticket siguiente: el número que asoma en el dispensador ----
export const TICKET_KEY = "MAXPAPAS_TICKET_SIGUIENTE";
export const getTicket = () => localStorage.getItem(TICKET_KEY) ?? "";
export const setTicket = (ticket) => {
  localStorage.setItem(TICKET_KEY, ticket);
  return ticket;
};
// Al darle turno a una orden ese ticket ya se entregó: el siguiente es uno más.
// Nunca retrocede, así que corregir el turno de una orden vieja no lo cambia.
export const ticketTrasEntregar = (ticket, textoTurnos) => {
  const entregado = parsearTurnos(textoTurnos).at(-1);
  if (entregado == null) return ticket;
  const actual = parseInt(ticket, 10);
  if (!isNaN(actual) && yaPaso(turnosFaltantes(actual, entregado))) return ticket;
  return siguienteTurno(entregado);
};

// ---- Turnos automáticos ----
// Un turno por cada 2 combos, mínimo uno: 1–3 combos → 1, 4–5 → 2, 6–7 → 3.
// Las bebidas y adiciones sueltas no cuentan como combo.
export const COMBOS_POR_TURNO = 2;
export const turnosDelPedido = (pedido) => {
  const combos = pedido.productos
    .filter(({ categoria_id }) => categoria_id !== categoriaBebidas && categoria_id !== categoriaAdiciones)
    .reduce((suma, { pivot }) => suma + Number(pivot?.cantidad ?? 1), 0);
  return Math.max(1, Math.floor(combos / COMBOS_POR_TURNO));
};

// Se activa con un botón del turnero y se recuerda en este navegador. Empieza apagado.
export const AUTOMATICO_KEY = "MAXPAPAS_TURNERO_AUTOMATICO";
export const getAutomatico = () => localStorage.getItem(AUTOMATICO_KEY) === "1";
export const setAutomatico = (activo) => {
  localStorage.setItem(AUTOMATICO_KEY, activo ? "1" : "0");
  return activo;
};

// Asigna los tickets siguientes a las órdenes nuevas, en orden de llegada.
// Recuerda la última orden revisada: si alguien borra un turno a mano, no se lo vuelve a poner,
// y las que entraron con el automático apagado quedan como estaban. Devuelve si asignó alguno.
const ULTIMA_REVISADA_KEY = "MAXPAPAS_ULTIMA_ORDEN_CON_TURNO";
export const asignarTurnos = (pedidos) => {
  const guardada = localStorage.getItem(ULTIMA_REVISADA_KEY);
  const ultima = Number(guardada ?? 0);
  const mayor = Math.max(ultima, ...pedidos.map(({ id }) => id));
  if (guardada !== null && mayor === ultima) return false;
  localStorage.setItem(ULTIMA_REVISADA_KEY, mayor);
  if (guardada === null || !getAutomatico()) return false;

  const nuevas = pedidos.filter(({ id }) => id > ultima && !getTurno(id)).sort((a, b) => a.id - b.id);
  let ticket = parseInt(getTicket(), 10);
  if (isNaN(ticket) || nuevas.length === 0) return false;
  nuevas.forEach((pedido) => {
    const turnos = Array.from({ length: turnosDelPedido(pedido) }, (_, i) =>
      String((ticket + i) % TURNOS_EN_TURNERO).padStart(2, "0")
    );
    setTurno(pedido.id, turnos.join("-"));
    ticket = (ticket + turnos.length) % TURNOS_EN_TURNERO;
  });
  setTicket(String(ticket).padStart(2, "0"));
  return true;
};

export const formatearMinutos = (minutos) => {
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
};
