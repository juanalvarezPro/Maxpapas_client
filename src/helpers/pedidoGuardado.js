import { v4 as uuidv4 } from "uuid";
import { armarItem } from "./pedidoTexto";

const SIN_DETALLES = { salsas: [], salsasAlas: [], papas: [], adiciones: [], bebidas: [] };

/** Convierte los productos de una orden guardada en ítems del carrito, para poder editarla. */
export const itemsDePedido = (pedido) =>
  pedido.productos.map(({ pivot, ...producto }) => {
    const guardado = typeof pivot.detalle === "string" ? JSON.parse(pivot.detalle) : pivot.detalle;
    const detalles = { ...SIN_DETALLES, ...guardado };
    const cantidad = Number(pivot.cantidad);
    const total = Number(pivot.totalCombo);
    const llevar = Boolean(Number(pivot.envio));
    const comentario = pivot.comentario ?? "";
    const base = { producto, detalles, llevar, comentario, empaque: 0 };
    // El valor del empaque no se guarda aparte: es lo que falta para llegar al total cobrado
    const sinEmpaque = armarItem({ ...base, cantidad: 1 }, "").total;
    const empaque = llevar ? Math.max(0, total / cantidad - sinEmpaque) : 0;
    return { ...armarItem({ ...base, cantidad, empaque }, uuidv4()), total };
  });
