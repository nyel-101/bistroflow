import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { api, USE_MOCK_API } from './services/api';
import Login from './components/Login';
import CategoriesPage from './components/CategoriesPage';
import MenuItemsPage from './components/MenuItemsPage';
import OrdersPage from './components/OrdersPage';
import SuppliersPage from './components/SuppliersPage';

function DashboardOverview() {
  const [stats, setStats] = useState({ categories: 0, menuItems: 0, orders: 0, revenue: 0 });
  useEffect(() => {
    Promise.all([api.categories.getAll(), api.menuItems.getAll(), api.orders.getAll()]).then(
      ([cats, items, orders]) => {
        const revenue = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
        setStats({ categories: cats.length, menuItems: items.length, orders: orders.length, revenue });
      }
    );
  }, []);

  return (
    <div className="page">
      <h2>Operations Overview</h2>
      <div className="kpi-grid">
        <div className="card kpi"><span>Menu Categories</span><strong>{stats.categories}</strong></div>
        <div className="card kpi"><span>Active F&amp;B Items</span><strong>{stats.menuItems}</strong></div>
        <div className="card kpi"><span>Total Orders</span><strong>{stats.orders}</strong></div>
        <div className="card kpi"><span>Gross Sales</span><strong>&#8369;{stats.revenue.toFixed(2)}</strong></div>
      </div>
      <div className="card">
        <h3>API Integration Status</h3>
        <p>Current Mode: <strong>{USE_MOCK_API ? 'Built-in Mock API (localStorage)' : 'Live NestJS Backend'}</strong></p>
        <p className="subtitle">Base URI: <code>http://localhost:3000/api/v1</code></p>
      </div>
    </div>
  );
}

function MainShell() {
  const { user, isAuthenticated, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  if (!isAuthenticated) return <Login />;

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <h2>BistroFlow</h2>
          <span className="pill">{USE_MOCK_API ? 'Mock API' : 'Live API'}</span>
        </div>
        <nav className="nav">
          {[
            ['dashboard', 'Dashboard'],
            ['orders', 'Orders & POS'],
            ['menu', 'Menu Items'],
            ['categories', 'Categories'],
            ['suppliers', 'Suppliers'],
          ].map(([key, label]) => (
            <button
              key={key}
              className={`nav-btn ${activeTab === key ? 'active' : ''}`}
              onClick={() => setActiveTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="user-box">
          <div>
            <strong>{user.fullName}</strong>
            <div className="subtitle">{user.role}</div>
          </div>
          <button className="btn small danger" onClick={logout}>Logout</button>
        </div>
      </aside>
      <main className="content">
        {activeTab === 'dashboard' && <DashboardOverview />}
        {activeTab === 'orders' && <OrdersPage />}
        {activeTab === 'menu' && <MenuItemsPage />}
        {activeTab === 'categories' && <CategoriesPage />}
        {activeTab === 'suppliers' && <SuppliersPage />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainShell />
    </AuthProvider>
  );
}
