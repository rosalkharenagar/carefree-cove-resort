import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import AdminLayout from './layouts/AdminLayout';
import SecretaryLayout from './layouts/SecretaryLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

// Public & Customer Pages
import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import AccommodationsPage from './pages/public/AccommodationsPage';
import AccommodationDetailsPage from './pages/public/AccommodationDetailsPage';
import ReservationPage from './pages/public/ReservationPage';
import ContactPage from './pages/public/ContactPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import CustomerDashboardPage from './pages/customer/CustomerDashboardPage';

// Secretary Dashboard Pages (Strictly isolated to secretary role)
import SecretaryOverviewPage from './pages/secretary/SecretaryOverviewPage';
import SecretaryAccommodationsViewPage from './pages/secretary/SecretaryAccommodationsViewPage';
import SecretaryInquiriesPage from './pages/secretary/SecretaryInquiriesPage';

// Admin Dashboard Pages (Strictly isolated to admin role — controls everything)
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminReservationsPage from './pages/admin/AdminReservationsPage';
import AdminAccommodationsPage from './pages/admin/AdminAccommodationsPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Website & Customer Dashboard */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/accommodations" element={<AccommodationsPage />} />
            <Route path="/accommodations/:idOrSlug" element={<AccommodationDetailsPage />} />
            <Route path="/reserve" element={<ReservationPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute roles={['customer']}>
                  <CustomerDashboardPage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Secretary Portal (Customers and Admin have their own portals; Secretary cannot access /admin) */}
          <Route
            path="/secretary"
            element={
              <ProtectedRoute roles={['secretary']}>
                <SecretaryLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<SecretaryOverviewPage />} />
            <Route path="reservations" element={<AdminReservationsPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="accommodations" element={<SecretaryAccommodationsViewPage />} />
            <Route path="inquiries" element={<SecretaryInquiriesPage />} />
          </Route>

          {/* Administrator Portal (Admin controls everything) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminOverviewPage />} />
            <Route path="reservations" element={<AdminReservationsPage />} />
            <Route path="accommodations" element={<AdminAccommodationsPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
