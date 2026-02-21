import React, { useState, useEffect } from 'react';
import { Product } from '../types';
import { X, Loader2 } from 'lucide-react';
import { getProductByIdFromApi } from '../services/inventoryService';

interface ProductDetailsModalProps {
    product: Product;
    onClose: () => void;
}

export const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({ product: initialProduct, onClose }) => {
    const [product, setProduct] = useState<Product>(initialProduct);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchDetails = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const detailedProduct = await getProductByIdFromApi(initialProduct.id);
                if (detailedProduct) {
                    setProduct(detailedProduct);
                } else {
                    // If API fails or returns no data, keep using initial data but maybe show a subtle warning
                    console.warn("Could not fetch latest details, showing cached data");
                }
            } catch (err) {
                console.error("Error in ProductDetailsModal fetch:", err);
                // Don't block UI if fetch fails, just use initial data
            } finally {
                setIsLoading(false);
            }
        };

        fetchDetails();
    }, [initialProduct.id]);

    const DetailRow = ({ label, value }: { label: string; value: string | number | undefined }) => (
        <div className="grid grid-cols-3 gap-4 py-2 border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
            <div className="text-sm font-medium text-gray-500">{label}</div>
            <div className="col-span-2 text-sm text-gray-900 font-medium break-words">{value || '-'}</div>
        </div>
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">

                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50/50">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                            {product.name}
                            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-blue-500" />}
                        </h2>
                        <p className="text-sm text-gray-500 mt-1">{product.brand}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto">
                    {product.imageUrl && (
                        <div className="mb-6 flex justify-center">
                            <img
                                src={product.imageUrl}
                                alt={product.name}
                                className="h-48 w-full object-contain rounded-lg bg-gray-50 border border-gray-100"
                            />
                        </div>
                    )}

                    <div className="space-y-6">
                        <section>
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Identification</h3>
                            <div className="bg-gray-50/50 rounded-lg px-4 border border-gray-100">
                                <DetailRow label="SR No" value={product.id} />
                                <DetailRow label="Barcode (Addl Code)" value={product.barcode} />
                                <DetailRow label="Logic Item Code" value={product.logicItemCode} />
                                <DetailRow label="HSN Code" value={product.hsn} />
                                <DetailRow label="HS Code" value={product.hsCode} />
                            </div>
                        </section>

                        <section>
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Product Specs</h3>
                            <div className="bg-gray-50/50 rounded-lg px-4 border border-gray-100">
                                <DetailRow label="Brand / Company" value={product.brand} />
                                <DetailRow label="Brand + Product" value={product.brandProduct} />
                                <DetailRow label="Category" value={product.category} />
                                <DetailRow label="Details" value={product.description} />
                                <DetailRow label="Item Name w/o Shade" value={product.itemNameWithoutShade} />
                            </div>
                        </section>

                        <section>
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Attributes</h3>
                            <div className="bg-gray-50/50 rounded-lg px-4 border border-gray-100">
                                <DetailRow label="Shade" value={product.shade} />
                                <DetailRow label="Color" value={product.color} />
                                <DetailRow label="Size (Pack Name)" value={product.size} />
                                <DetailRow label="Packing" value={product.packing} />
                                <DetailRow label="Finish Product" value={product.finishProduct} />
                                <DetailRow label="Fit" value={product.fit} />
                                <DetailRow label="Season" value={product.season} />
                            </div>
                        </section>

                        <section>
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Pricing & Stock</h3>
                            <div className="bg-gray-50/50 rounded-lg px-4 border border-gray-100">
                                <DetailRow label="MRP" value={`₹${product.price.toLocaleString()}`} />
                                <DetailRow label="Basic Rate" value={product.basicRate ? `₹${product.basicRate.toLocaleString()}` : '-'} />
                                <DetailRow label="Current Quantity" value={product.quantity} />
                                <DetailRow label="Last Updated" value={new Date(product.lastUpdated).toLocaleString()} />
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </div>
    );
};
