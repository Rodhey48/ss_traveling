import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from '@/layouts/dashboard-layout';
import { ProtectedRoute } from './protected-route';
import { GuestRoute } from './guest-route';
import { BrandLoader } from '@/components/shared/brand-loader';

// Dynamic code-split lazy imports for all application pages
const SignInPage = lazy(() => import('@/pages/auth/signin'));
const DashboardPage = lazy(() => import('@/pages/dashboard'));
const UsersPage = lazy(() => import('@/pages/users'));
const RolesPage = lazy(() => import('@/pages/roles'));
const MenusPage = lazy(() => import('@/pages/menus'));
const VehiclesPage = lazy(() => import('@/pages/vehicles'));
const CustomersPage = lazy(() => import('@/pages/customers'));
const OrganizationPage = lazy(() => import('@/pages/organization'));
const AccountsPage = lazy(() => import('@/pages/accounts'));
const CashBankPage = lazy(() => import('@/pages/cash-bank'));
const FiscalPeriodsPage = lazy(() => import('@/pages/fiscal-periods'));
const FaresPage = lazy(() => import('@/pages/fares'));
const AgentsPage = lazy(() => import('@/pages/agents'));
const CrewRatesPage = lazy(() => import('@/pages/crew-rates'));
const PartnersPage = lazy(() => import('@/pages/partners'));
const RoutesPage = lazy(() => import('@/pages/routes'));
const JournalsPage = lazy(() => import('@/pages/journals'));
const SchedulesPage = lazy(() => import('@/pages/schedules'));
const SpjsPage = lazy(() => import('@/pages/spjs'));
const SpjFinancePage = lazy(() => import('@/pages/spjs/finance'));
const CashierPage = lazy(() => import('@/pages/cashier'));
const PettyCashPage = lazy(() => import('@/pages/petty-cash'));
const TreasuryPage = lazy(() => import('@/pages/treasury'));
const TreasuryAccountDetailPage = lazy(() => import('@/pages/treasury/account-detail'));
const ApInvoicesPage = lazy(() => import('@/pages/ap-invoices'));
const ArInvoicesPage = lazy(() => import('@/pages/ar-invoices'));
const TripProfitabilityPage = lazy(() => import('@/pages/reports/trip-profitability'));
const GeneralLedgerPage = lazy(() => import('@/pages/reports/general-ledger'));
const PeriodClosingPage = lazy(() => import('@/pages/period-closing'));
const CoordinationFeesPage = lazy(() => import('@/pages/finance/coordination-fees'));
const RestaurantSettlementsPage = lazy(() => import('@/pages/finance/restaurant-settlements'));
const CrewSettlementsPage = lazy(() => import('@/pages/finance/crew-settlements'));
const TransactionTemplatesPage = lazy(() => import('@/pages/finance/transaction-templates'));

export default function AppRouter() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestRoute>
            <Suspense fallback={<BrandLoader fullScreen minDuration={0} message="Menyiapkan Sesi..." />}>
              <SignInPage />
            </Suspense>
          </GuestRoute>
        }
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="vehicles" element={<VehiclesPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="organization" element={<OrganizationPage />} />
        <Route path="accounts" element={<AccountsPage />} />
        <Route path="cash-bank" element={<CashBankPage />} />
        <Route path="fiscal-periods" element={<FiscalPeriodsPage />} />
        <Route path="fares" element={<FaresPage />} />
        <Route path="agents" element={<AgentsPage />} />
        <Route path="crew-rates" element={<CrewRatesPage />} />
        <Route path="partners" element={<PartnersPage />} />
        <Route path="routes" element={<RoutesPage />} />
        <Route path="journals" element={<JournalsPage />} />
        <Route path="schedules" element={<SchedulesPage />} />
        <Route path="spjs" element={<SpjsPage />} />
        <Route path="spjs/:id/finance" element={<SpjFinancePage />} />
        <Route path="cashier" element={<CashierPage />} />
        <Route path="petty-cash" element={<PettyCashPage />} />
        <Route path="treasury" element={<TreasuryPage />} />
        <Route path="treasury/accounts/:accountType/:accountId" element={<TreasuryAccountDetailPage />} />
        <Route path="coordination-fees" element={<CoordinationFeesPage />} />
        <Route path="finance/coordination-fees" element={<CoordinationFeesPage />} />
        <Route path="restaurant-settlements" element={<RestaurantSettlementsPage />} />
        <Route path="finance/restaurant-settlements" element={<RestaurantSettlementsPage />} />
        <Route path="crew-settlements" element={<CrewSettlementsPage />} />
        <Route path="finance/crew-settlements" element={<CrewSettlementsPage />} />
        <Route path="finance/transaction-templates" element={<TransactionTemplatesPage />} />
        <Route path="transaction-templates" element={<TransactionTemplatesPage />} />
        <Route path="ap-invoices" element={<ApInvoicesPage />} />
        <Route path="ar-invoices" element={<ArInvoicesPage />} />
        <Route path="reports/trip-profitability" element={<TripProfitabilityPage />} />
        <Route path="reports/general-ledger" element={<GeneralLedgerPage />} />
        <Route path="period-closing" element={<PeriodClosingPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="roles" element={<RolesPage />} />
        <Route path="menu-management" element={<MenusPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
