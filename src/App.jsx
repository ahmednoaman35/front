import { useState, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Cursor from './components/Cursor';
import Navbar from './components/Navbar';
import BagDrawer from './components/BagDrawer';
import HomePage from './pages/HomePage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import AccountPage from './pages/AccountPage';
import AdminDashboard from './pages/AdminDashboard';
import { loadBagForCurrentScope, saveBagForCurrentScope } from './api/bagStorage';

export default function App() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  const [bagItems, setBagItems] = useState(() => loadBagForCurrentScope());
  const [bagOpen, setBagOpen] = useState(false);

  useEffect(() => {
    const onAuthChange = () => {
      setBagItems(loadBagForCurrentScope());
    };
    window.addEventListener('blvck-auth-change', onAuthChange);
    return () => window.removeEventListener('blvck-auth-change', onAuthChange);
  }, []);

  useEffect(() => {
    saveBagForCurrentScope(bagItems);
  }, [bagItems]);

  const handleAddToBag = (product) => {
    setBagItems((prev) => [...prev, product]);
    setBagOpen(true);
  };

  const handleRemove = (index) => {
    setBagItems((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <>
      <Cursor />

      {!isAdmin && (
        <Navbar
          bagCount={bagItems.length}
          onOpenBag={() => setBagOpen(true)}
        />
      )}

      {!isAdmin && <div style={{ height: 60 }} />}

      <Routes>
        <Route path="/" element={<HomePage onAddToBag={handleAddToBag} />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>

      {!isAdmin && bagOpen && (
        <BagDrawer
          items={bagItems}
          onClose={() => setBagOpen(false)}
          onRemove={handleRemove}
          onOrderPlaced={() => setBagItems([])}
        />
      )}
    </>
  );
}
