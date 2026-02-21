import React from 'react';
import { LayoutDashboard, ScanLine, Shirt, Menu, Plus, Upload } from 'lucide-react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

const NavItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  to: string;
  onClick?: () => void;
}> = ({ icon, label, to, onClick }) => (
  <NavLink
    to={to}
    onClick={onClick}
    className={({ isActive }) => `w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
      ? 'bg-black text-white shadow-lg shadow-gray-200'
      : 'text-gray-500 hover:bg-gray-100'
      }`}
  >
    {icon}
    <span className="font-medium">{label}</span>
  </NavLink>
);

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex w-64 flex-col bg-white border-r border-gray-200 p-6 fixed h-full z-10">
        <div className="flex items-center space-x-2 mb-10 px-2">
          <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
            <ScanLine className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-gray-900">Inventory</span>
        </div>

        <nav className="space-y-2 flex-1">
          <NavItem
            icon={<LayoutDashboard size={20} />}
            label="Dashboard"
            to="/"
          />
          <NavItem
            icon={<ScanLine size={20} />}
            label="Scanner"
            to="/scanner"
          />
          <NavItem
            icon={<Shirt size={20} />}
            label="Inventory"
            to="/inventory"
          />
          <NavItem
            icon={<Upload size={20} />}
            label="Import Data"
            to="/import"
          />
        </nav>

        <div className="pt-6 border-t border-gray-100">
          <button
            onClick={() => navigate('/add-product')}
            className={`w-full flex items-center justify-center space-x-2 px-4 py-3 rounded-xl transition-colors ${location.pathname === '/add-product'
              ? 'bg-gray-800 text-white'
              : 'bg-black text-white hover:bg-gray-800'
              }`}
          >
            <Plus size={18} />
            <span className="font-medium">Add Product</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 w-full bg-white z-20 border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
            <ScanLine className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold text-gray-900">LuxeInventory</span>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          <Menu className="text-gray-600" />
        </button>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 bg-white z-30 pt-20 px-6 space-y-4">
          <NavItem
            icon={<LayoutDashboard size={20} />}
            label="Dashboard"
            to="/"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <NavItem
            icon={<ScanLine size={20} />}
            label="Scanner"
            to="/scanner"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <NavItem
            icon={<Shirt size={20} />}
            label="Inventory"
            to="/inventory"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <NavItem
            icon={<Upload size={20} />}
            label="Import Data"
            to="/import"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <button
            onClick={() => { navigate('/add-product'); setIsMobileMenuOpen(false); }}
            className="w-full flex items-center justify-center space-x-2 bg-black text-white px-4 py-3 rounded-xl mt-4"
          >
            <Plus size={18} />
            <span className="font-medium">Add Product</span>
          </button>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="absolute top-4 right-4 text-gray-500"
          >
            Close
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-6 mt-14 md:mt-0 overflow-y-auto h-screen">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};
