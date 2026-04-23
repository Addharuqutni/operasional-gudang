import { BrowserRouter } from "react-router-dom";
import { ToastViewport } from "../components/ui";
import { AppRoutes } from "./app-routes";
import { ErrorBoundary } from "../components/shared/error-boundary";

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppRoutes />
        <ToastViewport />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
