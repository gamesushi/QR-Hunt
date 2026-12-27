import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ToastProvider } from "~/components/Toast";
import VisitPage from "~/routes/visit";
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <ToastProvider>
      <VisitPage />
    </ToastProvider>
  </BrowserRouter>
);
