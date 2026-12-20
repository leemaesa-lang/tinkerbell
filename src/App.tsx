import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import AppShell from "./components/dashboard/AppShell";
import { ThemeProvider } from "./contexts/ThemeContext";
import CouponsPage from "./pages/CouponsPage";
import EventsPage from "./pages/EventsPage";
import IntegrationsPage from "./pages/IntegrationsPage";
import OverviewPage from "./pages/OverviewPage";
import PreviewWorkspacePage from "./pages/PreviewWorkspacePage";
import ReservationsPage from "./pages/ReservationsPage";
import StoresPage from "./pages/StoresPage";

function Router() {
  return <AppShell><Switch>
    <Route path="/" component={PreviewWorkspacePage} />
    <Route path="/overview" component={OverviewPage} />
    <Route path="/integrations" component={IntegrationsPage} />
    <Route path="/app-previews" component={PreviewWorkspacePage} />
    <Route path="/events" component={EventsPage} />
    <Route path="/stores" component={StoresPage} />
    <Route path="/coupons" component={CouponsPage} />
    <Route path="/reservations" component={ReservationsPage} />
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch></AppShell>;
}

export default function App() {
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><TooltipProvider><Toaster /><Router /></TooltipProvider></ThemeProvider></ErrorBoundary>;
}
