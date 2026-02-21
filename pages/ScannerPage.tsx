import React, { useState, useEffect, useRef } from 'react';
import { Camera, CheckCircle, AlertCircle, X } from 'lucide-react';
import { scanBarcode } from '../services/inventoryService';
import { Product } from '../types';

export const Scanner: React.FC = () => {
  const [scanResult, setScanResult] = useState<{ status: 'success' | 'error' | 'idle', message: string, product?: Product }>({ status: 'idle', message: '' });
  const [manualCode, setManualCode] = useState('');
  const [updating, setUpdating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus on mount and whenever updating becomes false
  useEffect(() => {
    if (!updating) {
      // Small timeout to ensure DOM update is complete and input is enabled
      const timeoutId = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timeoutId);
    }
  }, [updating]);

  const handleBarcodeFound = async (code: string) => {
    try {
      setUpdating(true);
      // Clear previous result immediately to show responsiveness
      setScanResult({ status: 'idle', message: '' });

      const result = await scanBarcode(code);

      if (result.success) {
        setScanResult({
          status: 'success',
          message: result.message,
          product: result.product
        });
        // Auto-clear success after 1 second (reduced from 3s)
        setTimeout(() => setScanResult(prev => prev.status === 'success' ? { status: 'idle', message: '' } : prev), 1000);
      } else {
        setScanResult({
          status: 'error',
          message: result.message
        });
      }
    } catch (error) {
      setScanResult({
        status: 'error',
        message: 'Error scanning barcode'
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleBarcodeFound(manualCode);
    setManualCode('');
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 mt-8">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center">
        <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <Camera className="w-8 h-8 text-blue-600" />
        </div>

        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Scan Barcode
        </h2>
        <p className="text-gray-500 mb-8">
          Use a handheld scanner or enter the barcode manually to update stock.
        </p>

        {/* Manual Input Form */}
        <form onSubmit={handleManualSubmit} className="max-w-sm mx-auto">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Click here and scan barcode..."
              className="flex-1 border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-lg"
              autoFocus
              disabled={updating}
            />
            <button
              type="submit"
              disabled={updating || !manualCode.trim()}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {updating ? '...' : 'Enter'}
            </button>
          </div>
        </form>

        {/* Status Messages */}
        {scanResult.status !== 'idle' && (
          <div className={`mt-8 p-4 rounded-xl flex items-start gap-3 animate-fade-in text-left ${scanResult.status === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
            }`}>
            {scanResult.status === 'success' ? <CheckCircle className="shrink-0 mt-0.5" /> : <AlertCircle className="shrink-0 mt-0.5" />}
            <div className="flex-1">
              <p className="font-medium">{scanResult.message}</p>
              {scanResult.product && (
                <div className="mt-2 text-sm bg-white/60 p-3 rounded-lg border border-green-100">
                  <p className="font-bold text-gray-900">{scanResult.product.name}</p>
                  <div className="flex justify-between mt-1 text-gray-600">
                    <span>Size: {scanResult.product.size}</span>
                    <span>New Qty: {scanResult.product.quantity}</span>
                  </div>
                </div>
              )}
            </div>
            <button
              onClick={() => setScanResult({ status: 'idle', message: '' })}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};