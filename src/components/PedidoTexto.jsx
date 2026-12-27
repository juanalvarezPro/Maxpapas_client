import React, { useEffect, useMemo, useRef, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { toast } from "react-toastify";
import useQuisco from "../hooks/useQuiosco";
import { formatearDinero, formatter } from "../helpers";
import {
  agregarALinea,
  armarItem,
  escribirItem,
  leerOpciones,
  leerProducto,
  separarCombos,
  unaIgual,
} from "../helpers/pedidoTexto";

// Las opciones se vuelven a pedir seguido porque los productos se pueden agotar
const VIGENCIA_DETALLE = 30000;

const nombres = (items) =>
  formatter.format(items.map((p) => (p.cantidad > 1 ? `${p.cantidad} ${p.nombre}` : p.nombre)));

const Opciones = ({ titulo, opciones, onElegir }) => (
  <div className="mt-2">
    <p className="text-xs font-bold text-danger">{titulo}</p>
    <div className="mt-1 flex flex-wrap gap-1.5">
      {opciones.map((opcion) => (
        <button
          key={opcion.id}
          type="button"
          onClick={() => onElegir(opcion)}
          className="rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-ink active:scale-95"
        >
          {opcion.nombre}
        </button>
      ))}
    </div>
  </div>
);

// Escribe "carne, rojo y piña" y se arma el combo, sin pasar por los botones
const PedidoTexto = () => {
  const {
    listProductos,
    obtenerProductoDetalle,
    agregarAlPedido,
    itemEnTexto,
    setItemEnTexto,
    reemplazarEnPedido,
    pedido,
  } = useQuisco();
  const campo = useRef(null);
  const [texto, setTexto] = useState("");
  const [elegidos, setElegidos] = useState({});
  const [detalles, setDetalles] = useState({});

  const lineas = useMemo(() => separarCombos(texto), [texto]);
  const lecturas = useMemo(
    () => lineas.map((linea) => leerProducto(linea, listProductos, elegidos)),
    [lineas, listProductos, elegidos]
  );

  const idsCombos = [
    ...new Set(
      lecturas.filter((l) => l.producto && !l.producto.modal_rapido).map((l) => l.producto.id)
    ),
  ].join(",");

  const cargarDetalle = async (id) => {
    setDetalles((prev) => ({ ...prev, [id]: { ...prev[id], error: false, pedido: Date.now() } }));
    try {
      const data = await obtenerProductoDetalle(id);
      setDetalles((prev) => ({ ...prev, [id]: { ...prev[id], data } }));
    } catch {
      setDetalles((prev) => ({ ...prev, [id]: { error: true, pedido: 0 } }));
    }
  };

  useEffect(() => {
    if (!idsCombos) return;
    // Espera a que deje de escribir para no pedir combos intermedios
    const espera = setTimeout(() => {
      idsCombos.split(",").forEach((id) => {
        if (Date.now() - (detalles[id]?.pedido ?? 0) > VIGENCIA_DETALLE) cargarDetalle(id);
      });
    }, 200);
    return () => clearTimeout(espera);
  }, [idsCombos, texto]);

  const combos = lecturas.map((lectura) => {
    if (!lectura.producto) return { ...lectura, estado: "desconocido" };
    if (lectura.producto.modal_rapido) {
      return { ...leerOpciones(lectura, null, elegidos), estado: "leido" };
    }
    const detalle = detalles[lectura.producto.id];
    if (detalle?.data) return { ...leerOpciones(lectura, detalle.data, elegidos), estado: "leido" };
    return { ...lectura, estado: detalle?.error ? "error" : "cargando" };
  });

  const items = combos.map((c) => (c.estado === "leido" ? armarItem(c, "") : null));
  const listo = combos.length > 0 && combos.every((c) => c.listo);
  const total = items.reduce((suma, item) => suma + (item?.total ?? 0), 0);

  // Si lo borran del pedido mientras se edita, vuelve a ser un combo nuevo
  const editando = pedido.some((item) => item.uuid === itemEnTexto?.uuid);

  useEffect(() => {
    if (!itemEnTexto) return;
    const { texto: renglon, preferidos } = escribirItem(itemEnTexto);
    setTexto(renglon);
    setElegidos({ preferidos });
    campo.current?.focus();
    campo.current?.scrollIntoView({ block: "center" });
  }, [itemEnTexto]);

  useEffect(() => () => setItemEnTexto(null), []);

  const limpiar = () => {
    setTexto("");
    setElegidos({});
    setItemEnTexto(null);
  };

  const agregar = () => {
    if (!listo) return;
    const nuevos = items.map((item) => ({ ...item, uuid: uuidv4() }));
    if (editando) {
      reemplazarEnPedido(itemEnTexto.uuid, nuevos);
      toast.success("Cambios guardados");
    } else {
      agregarAlPedido(nuevos);
      toast.success(items.length === 1 ? "Combo agregado" : `${items.length} combos agregados`);
    }
    limpiar();
  };

  const elegir = (clave, opcion) => setElegidos((prev) => ({ ...prev, [clave]: opcion.id }));
  const elegirPapa = (indice, papa) =>
    setTexto(
      lineas
        .map((l, i) =>
          i === indice
            ? agregarALinea(l, /papa/i.test(papa.nombre) ? papa.nombre : `papa ${papa.nombre}`)
            : l
        )
        .join("\n")
    );
  // Queda escrita en su propia línea, para poder cambiarle algo
  const agregarOtraIgual = (indice) =>
    setTexto(lineas.flatMap((l, i) => (i === indice ? [l, unaIgual(l)] : [l])).join("\n"));

  return (
    <form
      className="card p-3 space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        agregar();
      }}
    >
      <label htmlFor="pedidoTexto" className="sr-only">Pedido por texto</label>
      {editando && (
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="font-bold text-info">Editando un producto del pedido</p>
          <button type="button" onClick={limpiar} className="font-semibold text-ink-soft underline">
            Cancelar
          </button>
        </div>
      )}
      <textarea
        ref={campo}
        id="pedidoTexto"
        value={texto}
        rows={Math.min(5, Math.max(1, texto.split("\n").length))}
        placeholder="Escribe el pedido: carne, rojo y piña"
        autoComplete="off"
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            agregar();
          }
        }}
        className="input resize-none text-base"
      />

      {combos.length > 0 && (
        <>
          <ul className="space-y-2 max-h-[40vh] overflow-y-auto scrollbar" aria-live="polite">
            {combos.map((c, i) => (
              <li key={i} className={`rounded-xl p-3 text-sm ring-1 ${c.listo ? "bg-primary-50 ring-primary" : "bg-cream ring-line"}`}>
                {c.estado === "desconocido" && (
                  <p className="font-semibold text-danger">No encuentro el producto en “{c.linea}”</p>
                )}
                {c.producto && (
                  <div className="flex justify-between gap-3 font-bold text-ink">
                    <p>{c.cantidad > 1 && `${c.cantidad} × `}{c.producto.nombre}</p>
                    {items[i] && <p className="shrink-0">{formatearDinero(items[i].total)}</p>}
                  </div>
                )}
                {c.estado === "cargando" && <p className="text-ink-muted">Cargando opciones…</p>}
                {c.estado === "error" && (
                  <button type="button" className="font-semibold text-danger underline" onClick={() => cargarDetalle(c.producto.id)}>
                    No se pudieron cargar las opciones. Reintentar
                  </button>
                )}
                {c.estado === "leido" && (
                  <>
                    {[
                      ["Papas", c.detalles.papas],
                      ["Salsas", c.detalles.salsas],
                      ["Alas", c.detalles.salsasAlas],
                      ["Adiciones", c.detalles.adiciones],
                      ["Bebida", c.detalles.bebidas],
                    ].map(([titulo, lista]) =>
                      lista.length > 0 && (
                        <p key={titulo} className="text-ink-soft">
                          <span className="font-bold text-ink">{titulo}:</span> {nombres(lista)}
                        </p>
                      )
                    )}
                    {c.comentario && <p className="text-ink-soft"><span className="font-bold text-ink">Comentario:</span> {c.comentario}</p>}
                    {c.llevar && <span className="tag-llevar mt-1">Para llevar</span>}
                    {c.avisos.map((aviso) => <p key={aviso} className="text-xs text-ink-muted">{aviso}</p>)}
                    {c.errores.map((error) => <p key={error} className="font-semibold text-danger">{error}</p>)}
                    {c.dudas.map((duda) => (
                      <Opciones key={duda.clave} titulo={`¿Cuál “${duda.frase}”?`} opciones={duda.opciones} onElegir={(o) => elegir(duda.clave, o)} />
                    ))}
                    {c.faltanPapas && c.papasDisponibles.length > 0 && (
                      <Opciones titulo="¿Qué papas?" opciones={c.papasDisponibles} onElegir={(p) => elegirPapa(i, p)} />
                    )}
                    {c.listo && (
                      <button
                        type="button"
                        onClick={() => agregarOtraIgual(i)}
                        className="mt-2 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink ring-1 ring-line hover:ring-primary active:scale-95"
                      >
                        + Otra igual
                      </button>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
          <button type="submit" disabled={!listo} className={`${listo ? "btn-dark" : "btn-muted"} w-full justify-between`}>
            <span>{editando ? "Guardar cambios" : "Agregar al pedido"}</span>
            <span className="font-display">{formatearDinero(total)}</span>
          </button>
        </>
      )}
    </form>
  );
};

export default PedidoTexto;
