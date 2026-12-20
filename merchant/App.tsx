import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { RegionProvider } from "./contexts/RegionContext";
import Home from "./pages/Home";
import CouponManagement from "./pages/CouponManagement";
import AdminDashboard from "./pages/AdminDashboard";

export default function App() {
  const isMerchantPreview = typeof window !== "undefined" && window.location.pathname === "/merchant";
  const isAdminPreview = typeof window !== "undefined" && window.location.pathname === "/admin";
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <RegionProvider>
          <TooltipProvider>
            <Toaster />
            {isAdminPreview ? <AdminDashboard /> : isMerchantPreview ? <CouponManagement /> : <Home />}
          </TooltipProvider>
        </RegionProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
