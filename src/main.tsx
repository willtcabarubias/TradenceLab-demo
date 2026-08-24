import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import "./index.css";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./shared/components/ui/toast";
import { ErrorProvider } from "./context/ErrorContext";
import { GlobalErrorBoundary } from "./components/GlobalErrorBoundary";
import { GlobalErrorModal } from "./shared/components/ui/error-modal";

function AppWithError() {
  return (
    <ErrorProvider>
      <GlobalErrorBoundary>
        <ToastProvider>
          <App />
        </ToastProvider>
      </GlobalErrorBoundary>
      <GlobalErrorModal />
    </ErrorProvider>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <AuthProvider>
          <AppWithError />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
);
