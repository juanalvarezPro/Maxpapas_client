import React, { useState } from "react";
import { toast } from "react-toastify";
import api from "../../service/apiService";
import { Efectivo, Transferencia } from "../../utils/global";

const useOrdenes = () => {
  const [orden, setOrden] = useState({});
  const [pay, setPay] = useState(0)

  const handleSetOrden = (pedido) => {
    setOrden(pedido);
  };

  const handleSetPay = (pay)=>{
    setPay(pay)
  }
 

  const handleChangePay = async (id, metodo_pago) => {
    try {
      const data = await api.put(`pedidos/update-pay/${id}`, {
        metodo_pago
      });
      toast.success(data.message);
      // Aquí puedes realizar cualquier acción adicional después de completar con éxito la solicitud
    } catch (error) {
      console.log(error);
      // Aquí puedes manejar cualquier error que ocurra durante la solicitud PUT
    }
  };
  
  // Cobra cada orden del grupo con el mismo método de pago
  const payGrupo = async (ids, metodo_pago) => {
    const fallidas = [];
    for (const id of ids) {
      try {
        await api.put(`pedidos/update-pay/${id}`, { metodo_pago });
      } catch (error) {
        console.log(error);
        fallidas.push(id);
      }
    }
    if (fallidas.length === 0) {
      toast.success(`${ids.length} órdenes pagadas`);
    } else {
      toast.error(
        `Quedaron sin pagar: ${fallidas.map((id) => `#${id}`).join(", ")}. Cóbralas de nuevo.`,
        { autoClose: false }
      );
    }
  };

  const payOrder = () => {
    const { id, ids } = orden;
    const metodo = pay == Transferencia ? Transferencia : Efectivo;
    if (ids?.length > 1) payGrupo(ids, metodo);
    else handleChangePay(id, metodo);
  };
  

  return {
    orden,
    handleSetOrden,
    handleSetPay,
    handleChangePay,
    setPay,
    pay,
    payOrder
  };
};

export default useOrdenes;
