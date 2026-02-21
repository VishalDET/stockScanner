import React, { useState, useEffect } from 'react';
import { Product } from '../types';
import { getInventoryFromApi, updateStockQuantity, deleteProduct, bulkDeleteProducts, getBrandCategories } from '../services/inventoryService';
import { Search, Plus, Trash2, Edit, ChevronLeft, ChevronRight, Eye, AlertTriangle } from 'lucide-react';
import { ProductForm } from './ProductForm';
import { ProductDetailsModal } from './ProductDetailsModal';

export const InventoryList: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{ show: boolean; id: string | null; isBulk: boolean }>({ show: false, id: null, isBulk: false });
  const [filterCategory, setFilterCategory] = useState('');
  const [showNoBarcodeOnly, setShowNoBarcodeOnly] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(50);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const loadProducts = async () => {
    setIsLoading(true);
    try {
      console.log(`Fetching Page: ${currentPage}, PageSize: ${itemsPerPage}, Filter: ${showNoBarcodeOnly ? 'without' : 'none'}, Category: ${filterCategory || 'none'}`);
      const data = await getInventoryFromApi(
        currentPage,
        itemsPerPage,
        showNoBarcodeOnly ? 'without' : undefined,
        filterCategory || undefined
      );
      console.log(`Received ${data.length} products`);
      setProducts(data);
      setHasMore(data.length === itemsPerPage);
    } catch (error) {
      console.error("Failed to load products:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [currentPage, itemsPerPage, showNoBarcodeOnly, filterCategory]);

  useEffect(() => {
    const fetchCategories = async () => {
      const data = await getBrandCategories();
      setCategories(data);
    };
    fetchCategories();
  }, []);

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setCurrentPage(1);
  };

  const filteredProducts = products.filter(product => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = (
      product.name.toLowerCase().includes(term) ||
      product.barcode.toLowerCase().includes(term) ||
      product.brand?.toLowerCase().includes(term) ||
      product.category?.toLowerCase().includes(term) ||
      product.logicItemCode?.toLowerCase().includes(term)
    );
    const matchesCategory = filterCategory ? product.category === filterCategory : true;

    return matchesSearch && matchesCategory;
  });

  // Calculate Pagination - Since we are now doing server-side pagination, 
  // we don't slice filteredProducts anymore. filteredProducts already contains
  // the current page data (filtered client-side if a search is active).
  // Note: Searching only works on the current page for now.
  const currentItems = filteredProducts;

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDelete = (id: string) => {
    setDeleteConfirmModal({ show: true, id, isBulk: false });
  };

  const confirmDelete = async () => {
    if (deleteConfirmModal.isBulk) {
      await bulkDeleteProducts(Array.from(selectedIds));
      setSelectedIds(new Set());
    } else if (deleteConfirmModal.id) {
      await deleteProduct(deleteConfirmModal.id);
    }
    setDeleteConfirmModal({ show: false, id: null, isBulk: false });
    loadProducts();
  };

  const handleUpdateQuantity = async (product: Product, change: number) => {
    await updateStockQuantity(product, change);
    loadProducts();
  };

  // Bulk Selection Logic
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const allIds = new Set(currentItems.map(p => p.id));
      setSelectedIds(allIds);
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectProduct = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setDeleteConfirmModal({ show: true, id: null, isBulk: true });
  };

  if (editingProduct) {
    return (
      <ProductForm
        initialData={editingProduct}
        onSuccess={() => { setEditingProduct(null); loadProducts(); }}
        onCancel={() => setEditingProduct(null)}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Search and Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="relative flex-1 w-full flex flex-wrap gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by name, barcode, brand, or code..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>

          <select
            className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-700"
            onChange={(e) => {
              setFilterCategory(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-700"
            value={itemsPerPage}
            onChange={(e) => {
              setItemsPerPage(Number(e.target.value));
              setCurrentPage(1);
            }}
          >
            <option value={20}>20 per page</option>
            <option value={50}>50 per page</option>
            <option value={100}>100 per page</option>
            <option value={200}>200 per page</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer bg-gray-100 p-2 px-3 rounded-lg border border-gray-300">
            <input
              type="checkbox"
              checked={showNoBarcodeOnly}
              onChange={(e) => {
                setShowNoBarcodeOnly(e.target.checked);
                setCurrentPage(1);
              }}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span>No Barcode Only</span>
          </label>
          {selectedIds.size > 0 && (
            <button
              onClick={handleBulkDelete}
              className="flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-lg hover:bg-red-100 transition-colors font-medium text-sm"
            >
              <Trash2 className="w-4 h-4" />
              Delete ({selectedIds.size})
            </button>
          )}
          <div className="text-sm text-gray-500 font-medium">
            Page {currentPage} {hasMore ? '(More items available)' : '(End of list)'}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 w-4">
                  <input
                    type="checkbox"
                    checked={currentItems.length > 0 && selectedIds.size === currentItems.length}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Product</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Codes</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Details</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Price</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Stock</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {currentItems.map((product) => (
                <tr key={product.id} className={`hover:bg-gray-50 ${selectedIds.has(product.id) ? 'bg-blue-50/30' : ''}`}>
                  <td className="px-6 py-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(product.id)}
                      onChange={() => handleSelectProduct(product.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {/* {product.imageUrl ? (
                        <img src={product.imageUrl} alt={product.name} className="w-10 h-10 rounded-lg object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                          <span className="text-xs text-gray-500">No Img</span>
                        </div>
                      )} */}
                      <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                        <span className="text-xs text-gray-500">{product.id}</span>
                      </div>
                      <div>
                        <div className="font-medium text-gray-900 line-clamp-1 max-w-[200px]" title={product.name}>{product.name}</div>
                        <div className="text-sm text-gray-500">{product.brand}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 font-mono">{product.barcode}</div>
                    <div className="text-xs text-gray-500 font-mono">{product.logicItemCode}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900">{product.category}</div>
                    <div className="text-xs text-gray-500">{product.size} • {product.color}</div>
                    <div className="text-xs text-gray-400 mt-1 line-clamp-1" title={`${product.packing} • ${product.finishProduct}`}>
                      {product.packing} {product.finishProduct ? `• ${product.finishProduct}` : ''}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    ₹{product.price.toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleUpdateQuantity(product, -1)}
                        className="w-6 h-6 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600"
                      >-</button>
                      <span className={`font-medium ${product.quantity < 5 ? 'text-red-600' : 'text-gray-900'}`}>
                        {product.quantity}
                      </span>
                      <button
                        onClick={() => handleUpdateQuantity(product, 1)}
                        className="w-6 h-6 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600"
                      >+</button>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setViewingProduct(product)}
                        className="p-1 hover:bg-gray-100 text-gray-600 rounded"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingProduct(product)}
                        className="p-1 hover:bg-blue-50 text-blue-600 rounded"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(product.id)}
                        className="p-1 hover:bg-red-50 text-red-600 rounded"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {currentItems.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-gray-500">
                    No products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {isLoading && (
            <div className="flex justify-center items-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          )}
        </div>

        {/* Pagination Controls */}
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1 || isLoading}
            className={`flex items-center gap-1 px-3 py-1 rounded-md text-sm font-medium ${currentPage === 1 || isLoading ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700 hover:bg-white hover:shadow-sm'}`}
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          <div className="flex items-center gap-2 font-medium text-gray-700">
            Page {currentPage}
          </div>

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={!hasMore || isLoading}
            className={`flex items-center gap-1 px-3 py-1 rounded-md text-sm font-medium ${!hasMore || isLoading ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700 hover:bg-white hover:shadow-sm'}`}
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Product View Modal */}
      {viewingProduct && (
        <ProductDetailsModal
          product={viewingProduct}
          onClose={() => setViewingProduct(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmModal.show && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setDeleteConfirmModal({ show: false, id: null, isBulk: false })}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4 overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
                Confirm Deletion
              </h3>
              <p className="text-gray-600 text-center mb-6">
                {deleteConfirmModal.isBulk
                  ? `Are you sure you want to delete ${selectedIds.size} selected product${selectedIds.size > 1 ? 's' : ''}? This action cannot be undone.`
                  : 'Are you sure you want to delete this product? This action cannot be undone.'}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirmModal({ show: false, id: null, isBulk: false })}
                  className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};