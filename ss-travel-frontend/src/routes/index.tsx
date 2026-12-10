import { Navigate, Route, Routes } from 'react-router-dom';
import SignInPage from '@/pages/auth/signin';
import DashboardPage from '@/pages/dashboard';
import UsersPage from '@/pages/users';
import RolesPage from '@/pages/roles';
import MenusPage from '@/pages/menus';
import VehiclesPage from '@/pages/vehicles';
import CustomersPage from '@/pages/customers';
import OrganizationPage from '@/pages/organization';
import AccountsPage from '@/pages/accounts';
import CashBankPage from '@/pages/cash-bank';
import FiscalPeriodsPage from '@/pages/fiscal-periods';
import FaresPage from '@/pages/fares';
import AgentsPage from '@/pages/agents';
import CrewRatesPage from '@/pages/crew-rates';
import PartnersPage from '@/pages/partners';
import RoutesPage from '@/pages/routes';
import JournalsPage from '@/pages/journals';
import SchedulesPage from '@/pages/schedules';
import SpjsPage from '@/pages/spjs';
import SpjFinancePage from '@/pages/spjs/finance';
import CashierPage from '@/pages/cashier';
import PettyCashPage from '@/pages/petty-cash';
import TreasuryPage from '@/pages/treasury';
import TreasuryAccountDetailPage from '@/pages/treasury/account-detail';
import ApInvoicesPage from '@/pages/ap-invoices';
import ArInvoicesPage from '@/pages/ar-invoices';
import TripProfitabilityPage from '@/pages/reports/trip-profitability';
import GeneralLedgerPage from '@/pages/reports/general-ledger';
import PeriodClosingPage from '@/pages/period-closing';
import CoordinationFeesPage from '@/pages/finance/coordination-fees';
import RestaurantSettlementsPage from '@/pages/finance/restaurant-settlements';
import CrewSettlementsPage from '@/pages/finance/crew-settlements';
import TransactionTemplatesPage from '@/pages/finance/transaction-templates';
import DashboardLayout from '@/layouts/dashboard-layout';
import { ProtectedRoute } from './protected-route';
import { GuestRoute } from './guest-route';

export default function AppRouter() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestRoute>
            <SignInPage />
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
        {/* Add more protected routes here */}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
