import React from "react";
import { IoIosPrint } from "react-icons/io";
import { FaCircleCheck } from "react-icons/fa6";


const ButtonPrinter = ({ onClick, impreso }) => {
  return (
    <span className="relative shrink-0">
    <IoIosPrint
      title={impreso ? "Ya se imprimió. Volver a imprimir" : "Imprimir ticket"}
      className="cursor-pointer h-10 w-10 p-2 rounded-xl bg-white text-ink ring-1 ring-line shadow-sm transition hover:bg-ink hover:text-white active:scale-95"
      onClick={onClick}
    />
    {impreso && (
      <FaCircleCheck
        aria-hidden="true"
        size={18}
        className="pointer-events-none absolute -right-1.5 -top-1.5 rounded-full bg-white text-success"
      />
    )}
    </span>
  );
};

export default ButtonPrinter;
