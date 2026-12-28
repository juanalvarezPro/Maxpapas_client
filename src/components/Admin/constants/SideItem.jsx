import { IoFileTrayFull } from "react-icons/io5";
import { IoFastFoodSharp } from "react-icons/io5";
import { FaDumpsterFire } from "react-icons/fa";
import { FaBoxArchive } from "react-icons/fa6";
import { MdStickyNote2 } from "react-icons/md";
import { AiFillDashboard } from "react-icons/ai";

const SideItem = [
  {
    icon: <IoFileTrayFull size={22} />,
    text: "Recibidos",
    enlace: "/admin",
  },
  {
    icon: <FaBoxArchive size={20} />,
    text: "Archivados",
    enlace: "/admin/archivados",
  },
  {
    icon: <MdStickyNote2 size={22} />,
    text: "Pedidos",
    enlace: "/admin/pedidos",
  },
  {
    icon: <IoFastFoodSharp size={22} />,
    text: "Productos",
    enlace: "/admin/productos",
  },
  {
    icon: <AiFillDashboard size={22} />,
    text: "Dashboard",
    enlace: "/admin/dashboard",
  },
];

export default SideItem