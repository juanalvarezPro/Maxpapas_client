import { useEffect, useState } from "react";
import api from "../service/apiService";

const useProduct = () => {
  const [producto, setProducto] = useState({});
  const [listProductos, setListProductos] = useState([]);
  const obtenerProductos = async () => {
    try {
      const data = await api.fetch("productos");
      // console.log(data.data)
      // Si nada cambió se conserva la lista, para no redibujar
      setListProductos((actual) =>
        JSON.stringify(actual) === JSON.stringify(data.data) ? actual : data.data
      );
    } catch (error) {
      console.error(error);
    }
  };

  const obtenerProductoId = async (id)=>{
    try{
      const data = await api.fetch(`productos/${id}`);
      // console.log(data)
      return data
      
    } catch (error){
      //  console.log(error)
    }
  }

  // Opciones para armar un combo: { producto, Empaque, options }
  const obtenerProductoDetalle = (id) => api.fetch(`detalle/${id}`);

  const handleSetProducto = (producto) => {
    setProducto(producto);
  };
  useEffect(() => {
    obtenerProductos();
    // Lo que se desactive deja de salir en las demás cajas sin recargar la página
    const intervalo = setInterval(() => {
      if (!document.hidden) obtenerProductos();
    }, 30000);
    return () => clearInterval(intervalo);
  }, []);

  return {producto, listProductos, setProducto, obtenerProductos, handleSetProducto, obtenerProductoId, obtenerProductoDetalle};
};

export default useProduct;


