import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./theme.css";
import "./index.css";
// v0.177 giao dien = DUNG CSS demo duoc duyet (tu sinh) + bo sung rieng cua app
import "./gd/demo.css";
import "./gd/bo-sung.css";
import App from "./App";
import { napCache, batLuuCache } from "./lib/cacheTrinhDuyet";
import { CuaSoThongTin } from "./components/CuaSoThongTin";
import { laMau } from "./gd/mau/mau";

// gcTime 24h: du lieu nap tu cache trinh duyet khong bi don ngay khi chua co man nao dung
const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 15000, gcTime: 24 * 3600_000 } } });

// v0.097: nap cache trinh duyet (lan mo truoc) roi moi ve -> man hien ngay, tai moi o nen
// che do du lieu mau: khong nap / luu cache trinh duyet (tranh lan du lieu that <-> du lieu mau)
(laMau() ? Promise.resolve() : napCache(qc)).finally(() => {
  if (!laMau()) batLuuCache(qc);
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <QueryClientProvider client={qc}>
        <BrowserRouter>
          <App />
          {!laMau() && <CuaSoThongTin />}
        </BrowserRouter>
      </QueryClientProvider>
    </React.StrictMode>,
  );
});
