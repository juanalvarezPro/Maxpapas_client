import { useEffect, useState } from "react";
import api from "../service/apiService";
import { toast } from "react-toastify";
import { getTurno, marcarReemplazado, setTurno } from "../helpers";
import { itemsDePedido } from "../helpers/pedidoGuardado";

const obtenerPendientes = async () => (await api.fetch("pedidos/estado/1")).data;

const usePedido = () => {
  const [pedido, setPedido] = useState([]);
  const [pedidoFinal, setPedidoFinal] = useState([]);
  const [pedidoEdit, setPedidoEdit] = useState({});
  const [total, setTotal] = useState(0);
  const [nameCliente, setNameCliente] = useState("Cliente");

  const handleSetProductoEdit = (producto) => {
    setPedidoEdit(producto);
  };
  const ClearProductoEdit = () => {
    setPedidoEdit({});
  };

  // Orden ya creada que se está corrigiendo
  const [ordenEditada, setOrdenEditada] = useState(null);

  const editarOrden = (orden) => {
    setPedido(itemsDePedido(orden));
    setNameCliente(orden.cliente || "Cliente");
    setOrdenEditada(orden);
  };
  const cancelarEdicion = () => {
    setPedido([]);
    setNameCliente("Cliente");
    setOrdenEditada(null);
  };

  // El servidor no modifica órdenes: se crea la corregida y la anterior queda archivada
  const reemplazarOrden = async (body) => {
    const antes = await obtenerPendientes();
    if (!antes.some((p) => p.id === ordenEditada.id)) {
      toast.error(`La orden #${ordenEditada.id} ya no está pendiente: no se guardaron los cambios`);
      return false;
    }
    await api.post("pedidos", body);
    marcarReemplazado(ordenEditada.id);

    const turno = getTurno(ordenEditada.id);
    // El servidor no dice qué número le dio a la nueva: se busca entre las recién llegadas
    const ids = antes.map((p) => p.id);
    const nuevas = (await obtenerPendientes().catch(() => [])).filter(
      (p) => !ids.includes(p.id) && p.cliente === body.cliente && Number(p.total) === body.total
    );
    if (nuevas.length === 1) {
      if (turno) setTurno(nuevas[0].id, turno);
      toast.success(`Orden #${ordenEditada.id} corregida: ahora es la #${nuevas[0].id}`);
    } else {
      toast.success(`Orden #${ordenEditada.id} corregida`);
      if (turno) toast.warning(`Escribe de nuevo el turno ${turno} en la orden corregida`, { autoClose: false });
    }
    return true;
  };

  // Devuelve si la orden quedó guardada
  const handleSubmitNuevaOrden = async () => {
    const body = {
      total,
      cliente: nameCliente,
      productos: pedidoFinal.map((producto) => {
        return {
          idCombo: producto.combo[0].id,
          totalCombo: producto.total,
          cantidad: producto.combo[0].cantidad,
          envio: producto.stateEnvio,
          comentario: producto.comentario,
          detalle: producto.detalles,
        };
      }),
    };
    try {
      if (ordenEditada) {
        if (!(await reemplazarOrden(body))) return false;
      } else {
        const data = await api.post("pedidos", body);
        toast.success(data.message);
      }
      setTimeout(() => {
        setPedido([]);
        setNameCliente("Cliente");
        setOrdenEditada(null);
      }, 300);
      return true;
    } catch (error) {
      console.log(error);
      toast.error("No se pudo confirmar el pedido. Mira si llegó a Recibidos antes de intentar de nuevo.");
      return false;
    }
  };


  const handleEliminarProductoPedido = (id) => {
    const pedidoActualizado = pedido.filter((producto) => producto.id !== id);
    setPedido(pedidoActualizado);
    toast.success("Eliminado del Pedido");
  };

  useEffect(() => {
    // Filtrar el pedido y actualizar el estado pedidoFinal
    const filteredPedido = pedido.reduce((acc, producto) => {
      const existingProduct = acc.find((p) => p.uuid === producto.uuid);
      if (!existingProduct) {
        return [...acc, producto];
      } else {
        return acc.map((p) => (p.uuid === producto.uuid ? producto : p));
      }
    }, []);
    
    setPedidoFinal(filteredPedido);
  }, [pedido]);

  useEffect(() => {
    // Calcular el nuevo total basado en pedidoFinal
    const nuevoTotal = pedidoFinal.reduce(
      (total, producto) => producto.total + total,
      0
    );
    setTotal(nuevoTotal);
  }, [pedidoFinal]);

  return {
    pedidoFinal,
    pedido,
    setPedido,
    handleSubmitNuevaOrden,
    ordenEditada,
    editarOrden,
    cancelarEdicion,
    total,
    handleEliminarProductoPedido,
    setNameCliente,
    pedidoEdit,
    handleSetProductoEdit,
    ClearProductoEdit,
    nameCliente,
  };
};

export default usePedido;
