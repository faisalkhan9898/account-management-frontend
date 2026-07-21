import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Routes, Route, Navigate } from 'react-router-dom';
import { getMyBusinesses } from './api/business';
import { setActiveBusiness, setLoading, setError, clearBusiness } from './store/slices/businessSlice';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BusinessSetup from './pages/BusinessSetup';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import CustomerProfile from './pages/CustomerProfile';
import Invoices from './pages/Invoices';
import CreateInvoice from './pages/CreateInvoice';
import InvoiceDetail from './pages/InvoiceDetail';
import ItemMaster from './pages/ItemMaster';
import TaxMaster from './pages/TaxMaster';
import InvoiceReport from './pages/InvoiceReport';
import InvoicePayments from './pages/InvoicePayments';
import ItemwiseReport from './pages/ItemwiseReport';
import PaymentwiseReport from './pages/PaymentwiseReport';
import Settings from './pages/Settings';
import MainLayout from './layouts/MainLayout';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useSelector((state) => state.auth);
  const { activeBusiness, loading } = useSelector((state) => state.business);

  if (!isAuthenticated) return <Navigate to="/login" />;
  
  if (loading) return (
    <div className="flex items-center justify-center h-screen bg-slate-950">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
    </div>
  );

  if (!activeBusiness && window.location.pathname !== '/setup-business') {
    return <Navigate to="/setup-business" />;
  }

  return children;
};

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { activeBusiness } = useSelector((state) => state.business);
  const lastUserIdRef = useRef(null);

  // When user changes (login/logout), clear stale business and re-fetch
  useEffect(() => {
    const currentUserId = user?._id || null;

    if (!isAuthenticated) {
      // User logged out — reset everything
      lastUserIdRef.current = null;
      return;
    }

    // If the user changed (different user logged in), clear old business data
    if (lastUserIdRef.current && lastUserIdRef.current !== currentUserId) {
      dispatch(clearBusiness());
    }

    lastUserIdRef.current = currentUserId;
  }, [isAuthenticated, user, dispatch]);

  // Fetch business for the current user when needed
  useEffect(() => {
    const fetchBusiness = async () => {
      // If we have an active business but its owner doesn't match the current user, clear it first
      if (isAuthenticated && activeBusiness && user && activeBusiness.owner !== user._id) {
        dispatch(clearBusiness());
        return;
      }

      if (isAuthenticated && !activeBusiness) {
        dispatch(setLoading());
        try {
          const { data } = await getMyBusinesses();
          if (data && data.length > 0) {
            dispatch(setActiveBusiness(data[0]));
          } else {
            // No businesses found — stop loading so redirect to setup can happen
            dispatch(setError(null));
          }
        } catch (err) {
          console.error('Failed to auto-fetch business');
          dispatch(setError('Failed to fetch business'));
        }
      }
    };
    fetchBusiness();
  }, [isAuthenticated, activeBusiness, user, dispatch]);

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans">
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/setup-business" element={<BusinessSetup />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Dashboard />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/customers"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Customers />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/customer/:id"
          element={
            <ProtectedRoute>
              <MainLayout>
                <CustomerProfile />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/items"
          element={
            <ProtectedRoute>
              <MainLayout>
                <ItemMaster />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/taxes"
          element={
            <ProtectedRoute>
              <MainLayout>
                <TaxMaster />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/invoices"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Invoices />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/invoice-report"
          element={
            <ProtectedRoute>
              <MainLayout>
                <InvoiceReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/itemwise-report"
          element={
            <ProtectedRoute>
              <MainLayout>
                <ItemwiseReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/paymentwise-report"
          element={
            <ProtectedRoute>
              <MainLayout>
                <PaymentwiseReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/invoice-payments"
          element={
            <ProtectedRoute>
              <MainLayout>
                <InvoicePayments />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Settings />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/create-invoice"
          element={
            <ProtectedRoute>
              <MainLayout>
                <CreateInvoice />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/invoice/:id"
          element={
            <ProtectedRoute>
              <MainLayout>
                <InvoiceDetail />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>

    </div>
  );
}

export default App;
