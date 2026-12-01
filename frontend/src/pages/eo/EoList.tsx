import { useLocation } from "react-router-dom";
import DsPo from "./DsPo";

/** v0.179: man Don PO (/eo?chip=...) = danh sach PO kieu demo (pages/eo/DsPo.tsx). Doi ?chip / ?moc / ?q -> dung lai man voi bo loc moi. */
export default function EoList() {
  const { search } = useLocation();
  return <DsPo key={search} />;
}
