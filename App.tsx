import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Scanner } from './pages/ScannerPage';
import { Inventory } from './pages/Inventory';
import { ProductForm } from './components/ProductForm';
import { DataImporter } from './pages/DataImport';

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={
            <>
              <DataImporter />
              <Dashboard />
            </>
          } />
          <Route path="/scanner" element={<Scanner />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/import" element={<DataImporter />} />
          <Route path="/add-product" element={
            <div className="max-w-2xl mx-auto">
              <h1 className="text-2xl font-bold text-gray-900 mb-6">Add New Product</h1>
              <ProductForm
                onSuccess={() => window.location.href = '/inventory'}
                onCancel={() => window.history.back()}
              />
            </div>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
