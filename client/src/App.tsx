import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import AppShell from "./components/dashboard/AppShell";
import AdminTableEnhancer from "./components/dashboard/AdminTableEnhancer";
import { ThemeProvider } from "./contexts/ThemeContext";
import CouponsPage from "./pages/CouponsPage";
import EventsPage from "./pages/EventsPage";
import IntegrationsPage from "./pages/IntegrationsPage";
import ReadOnlyIntegrationsPage from "./pages/ReadOnlyIntegrationsPage";
import NotificationsPage from "./pages/NotificationsPage";
import SupportPage from "./pages/SupportPage";
import OverviewPage from "@/pages/OverviewPage";
import PartnersPage from "@/pages/PartnersPage";
import ConsumerOperationsPage from "./pages/ConsumerOperationsPage";
import CommunityOperationsPage from "./pages/CommunityOperationsPage";
import BusinessOperationsPage from "./pages/BusinessOperationsPage";
import PreviewWorkspacePage from "@/pages/PreviewWorkspacePage";
import TodayActionsWorkbench from "./components/dashboard/TodayActionsWorkbench";
import ChargesPage from "./pages/ChargesPage";
import RefundsPage from "./pages/RefundsPage";
import BenefitsPage from "./pages/BenefitsPage";
import ReservationsPage from "./pages/ReservationsPage";
import StoresPage from "./pages/StoresPage";
import UsersPage from "./pages/UsersPage";
import ProductionAdminOverviewPage from "./pages/ProductionAdminOverviewPage";
import ProductionBusinessOperationsPage from "./pages/ProductionBusinessOperationsPage";
import ProductionBusinessStoresPage from "./pages/ProductionBusinessStoresPage";
import ProductionReservationsPage from "./pages/ProductionReservationsPage";
import ProductionBusinessSupportPage from "./pages/ProductionBusinessSupportPage";
import ProductionModuleUnavailablePage from "./pages/ProductionModuleUnavailablePage";
import DeploymentModeUnavailablePage from "@/pages/DeploymentModeUnavailablePage";
import { resolveAdminDataMode } from "@/lib/deployment-mode";
import { isStagingHostForAudience } from "../../shared/staging-host-policy";

const dataMode = resolveAdminDataMode(import.meta.env.DEV, __TINKERBELL_PRODUCTION_API_ENABLED__);
const production = dataMode === "production";

function Router() {
  if (dataMode === "unavailable") return <DeploymentModeUnavailablePage />;
  const publicStagingAdmin = import.meta.env.PROD && typeof window !== "undefined"
    && isStagingHostForAudience(window.location.host, "admin");
  if (publicStagingAdmin) return <AppShell><AdminTableEnhancer /><ProductionAdminOverviewPage /></AppShell>;
  return <AppShell><AdminTableEnhancer /><Switch>
    <Route path="/" component={production ? ProductionAdminOverviewPage : PreviewWorkspacePage} />
    <Route path="/overview" component={production ? ProductionAdminOverviewPage : OverviewPage} />
    <Route path="/ops-overview" component={production ? ProductionAdminOverviewPage : TodayActionsWorkbench} />
    <Route path="/charges" component={production ? ProductionModuleUnavailablePage : ChargesPage} />
    <Route path="/refunds" component={production ? ProductionModuleUnavailablePage : RefundsPage} />
    <Route path="/admin" component={production ? ProductionAdminOverviewPage : OverviewPage} />
    <Route path="/integrations" component={production ? ReadOnlyIntegrationsPage : IntegrationsPage} />
    <Route path="/app-previews" component={production ? ProductionModuleUnavailablePage : PreviewWorkspacePage} />
    <Route path="/events" component={production ? ProductionModuleUnavailablePage : EventsPage} />
    <Route path="/stores" component={production ? ProductionBusinessStoresPage : StoresPage} />
    <Route path="/users" component={production ? ProductionModuleUnavailablePage : UsersPage} />
    {!production && <Route path="/coupons" component={CouponsPage} />}
    <Route path="/reservations" component={production ? ProductionReservationsPage : ReservationsPage} />
    <Route path="/partners" component={production ? ProductionModuleUnavailablePage : PartnersPage} />
    <Route path="/consumer-activity" component={production ? ProductionModuleUnavailablePage : ConsumerOperationsPage} />
    <Route path="/community-ops" component={production ? ProductionModuleUnavailablePage : CommunityOperationsPage} />
    <Route path="/business-operations" component={production ? ProductionBusinessOperationsPage : BusinessOperationsPage} />
    <Route path="/notifications" component={production ? ProductionModuleUnavailablePage : NotificationsPage} />
    <Route path="/popup-ads" component={production ? ProductionModuleUnavailablePage : PopupAdsPage} />
    <Route path="/support" component={production ? ProductionBusinessSupportPage : SupportPage} />
    <Route path="/benefits" component={production ? ProductionModuleUnavailablePage : BenefitsPage} />
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch></AppShell>;
}

export default function App() {
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><TooltipProvider><Toaster /><Router /></TooltipProvider></ThemeProvider></ErrorBoundary>;
}
import PopupAdsPage from "./pages/PopupAdsPage";
