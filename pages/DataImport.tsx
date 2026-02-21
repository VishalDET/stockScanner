import React, { useState } from 'react';
import { db } from '../firebaseConfig';
import { collection, writeBatch, doc } from 'firebase/firestore';
import { Product } from '../types';
import { getAllLogicCodes } from '../services/inventoryService';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle, Eye, Play } from 'lucide-react';
import * as XLSX from 'xlsx';

export const DataImporter: React.FC = () => {
    const [file, setFile] = useState<File | null>(null);
    const [importing, setImporting] = useState(false);
    const [progress, setProgress] = useState(0);
    const [status, setStatus] = useState('');
    const [logs, setLogs] = useState<string[]>([]);
    const [totalProcessed, setTotalProcessed] = useState(0);
    const [previewData, setPreviewData] = useState<Product[]>([]);
    const [showPreview, setShowPreview] = useState(false);

    const addLog = (message: string) => {
        setLogs(prev => [message, ...prev].slice(0, 100));
        setStatus(message);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setStatus('File selected. Click "Preview" to check data or "Start Import".');
            setPreviewData([]);
            setLogs([]);
            setShowPreview(false);
        }
    };

    const parseExcelRow = (row: any): Product => {
        return {
            id: '',
            barcode: String(row['ADDL ITEM CODE'] || row['barcode'] || ''),
            logicItemCode: String(row['LOGIC ITEM CODE'] || ''),
            brand: String(row['COMPANY NAME'] || row['BRAND+PRODUCT.'] || ''),
            name: String(row['ITEM NAME'] || ''),
            shade: String(row['SHADE NAME'] || ''),
            description: String(row['ITEM DESCRIPTION-3'] || ''),
            category: String(row['BRAND+CATEGORY'] || ''),
            season: String(row['SEASONS'] || ''),
            fit: String(row['FIT'] || ''),
            hsn: String(row['HSN.'] || ''),
            size: String(row['PACK NAME'] || ''),
            basicRate: Number(row['BASIC RATE']) || 0,
            price: Number(row['MRP']) || 0,
            finishProduct: String(row['FINISH PRODUCT.'] || ''),
            brandProduct: String(row['BRAND+PRODUCT.'] || ''),
            packing: String(row['PACKING'] || ''),
            hsCode: String(row['HS CODE'] || ''),
            itemNameWithoutShade: String(row['ITEM NAME W/O SHADE'] || ''),
            color: String(row['SHADE NAME'] || ''), // Use shade as color
            quantity: 0,
            lastUpdated: Date.now()
        };
    };

    const readFileData = (file: File): Promise<any[]> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = e.target?.result;
                    const workbook = XLSX.read(data, { type: 'binary' });
                    const sheetName = workbook.SheetNames[0];
                    const sheet = workbook.Sheets[sheetName];
                    const jsonData = XLSX.utils.sheet_to_json(sheet);
                    resolve(jsonData);
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = (error) => reject(error);
            reader.readAsBinaryString(file);
        });
    };

    const previewFile = async () => {
        if (!file) return;
        setLogs([]);

        try {
            const jsonData = await readFileData(file);

            if (jsonData.length === 0) {
                addLog('Warning: No data found in file.');
                return;
            }

            const previews = jsonData.slice(0, 5).map(parseExcelRow);
            setPreviewData(previews);
            setShowPreview(true);
            addLog(`Preview ready. Found ${jsonData.length} rows.`);

        } catch (error) {
            addLog(`Preview Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    };

    const processFile = async () => {
        if (!file) return;

        if (!window.confirm(`This will import data from "${file.name}". Existing products with the same Logic Item Code will be ignored. Continue?`)) {
            return;
        }

        setImporting(true);
        setProgress(0);
        setLogs([]);
        setTotalProcessed(0);

        let batch = writeBatch(db);
        let batchCount = 0;
        let processedCount = 0;
        let skippedCount = 0;

        try {
            addLog('Fetching existing products to check for duplicates...');
            const existingCodes = await getAllLogicCodes();
            addLog(`Found ${existingCodes.size} existing products.`);

            addLog('Reading Excel file...');
            const jsonData = await readFileData(file);
            addLog(`Read ${jsonData.length} rows. Starting upload...`);

            const totalRows = jsonData.length;

            for (let i = 0; i < totalRows; i++) {
                const row = jsonData[i];
                const product = parseExcelRow(row);

                // Skip if no name (minimal check)
                if (!product.name) continue;

                // Check for duplicates
                if (product.logicItemCode && existingCodes.has(product.logicItemCode)) {
                    skippedCount++;
                    if (skippedCount <= 5) addLog(`Skipping duplicate: ${product.logicItemCode} - ${product.name}`);
                    continue;
                }

                const productRef = doc(collection(db, 'products'));
                product.id = productRef.id;
                batch.set(productRef, product);
                batchCount++;
                processedCount++;

                // Add to set to prevent duplicates within the file itself
                if (product.logicItemCode) existingCodes.add(product.logicItemCode);

                if (batchCount >= 400) {
                    await batch.commit();
                    batch = writeBatch(db);
                    batchCount = 0;
                    await new Promise(r => setTimeout(r, 0));
                }

                if (i % 100 === 0) {
                    setProgress(Math.min(100, (i / totalRows) * 100));
                }
            }

            if (batchCount > 0) {
                await batch.commit();
            }

            addLog(`Success! Imported ${processedCount} new products. Skipped ${skippedCount} duplicates.`);
            setTotalProcessed(processedCount);

            // Clear file input and reset state after successful import
            setTimeout(() => {
                setFile(null);
                setShowPreview(false);
                setPreviewData([]);
                setProgress(0);
                const fileInput = document.getElementById('excel-upload') as HTMLInputElement;
                if (fileInput) fileInput.value = '';
            }, 3000); // Wait 3 seconds so user can see success message

        } catch (error) {
            console.error("Import error:", error);
            addLog(`CRITICAL ERROR: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setImporting(false);
            setProgress(100);
        }
    };

    return (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Import Stock Data (Excel)
            </h2>

            <div className="space-y-4">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:bg-gray-50 transition-colors">
                    <input
                        type="file"
                        accept=".xlsx, .xls"
                        onChange={handleFileChange}
                        className="hidden"
                        id="excel-upload"
                        disabled={importing}
                    />
                    <label
                        htmlFor="excel-upload"
                        className={`cursor-pointer flex flex-col items-center gap-2 ${importing ? 'opacity-50' : ''}`}
                    >
                        <FileSpreadsheet className="w-12 h-12 text-green-600" />
                        <span className="font-medium text-lg text-gray-700">
                            {file ? file.name : 'Click to Select Stock Excel File'}
                        </span>
                        <span className="text-sm text-gray-500">
                            Supports .xlsx, .xls
                        </span>
                    </label>
                </div>

                {file && !importing && (
                    <div className="flex gap-3">
                        <button
                            onClick={previewFile}
                            className="flex-1 flex items-center justify-center gap-2 bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors"
                        >
                            <Eye className="w-4 h-4" />
                            Preview Data
                        </button>
                        <button
                            onClick={processFile}
                            className="flex-[2] flex items-center justify-center gap-2 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm"
                        >
                            <Play className="w-4 h-4" />
                            Start Full Import
                        </button>
                    </div>
                )}

                {/* Preview Section */}
                {showPreview && previewData.length > 0 && (
                    <div className="mt-4 border rounded-lg overflow-hidden">
                        <div className="bg-gray-50 px-4 py-2 border-b text-xs font-semibold text-gray-500 uppercase">
                            Data Preview (First 5 Rows)
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-white text-gray-500 border-b">
                                    <tr>
                                        <th className="px-3 py-2">Logic Code</th>
                                        <th className="px-3 py-2">Brand</th>
                                        <th className="px-3 py-2">Name</th>
                                        <th className="px-3 py-2">Price</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {previewData.map((p, i) => (
                                        <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
                                            <td className="px-3 py-2 font-mono text-xs">{p.logicItemCode}</td>
                                            <td className="px-3 py-2">{p.brand}</td>
                                            <td className="px-3 py-2">{p.name}</td>
                                            <td className="px-3 py-2">₹{p.price}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {importing && (
                    <div className="space-y-2 animate-pulse">
                        <div className="flex justify-between text-sm font-medium text-gray-700">
                            <span>Importing... Do not close this tab.</span>
                            <span>{Math.round(progress)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                            <div
                                className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </div>
                )}

                <div className={`p-4 rounded-lg max-h-60 overflow-y-auto text-sm font-mono border ${status.includes('ERROR') ? 'bg-red-50 border-red-200 text-red-800' : 'bg-gray-900 border-gray-800 text-green-400'
                    }`}>
                    {logs.length === 0 ? (
                        <div className="opacity-50 italic">System logs will appear here...</div>
                    ) : (
                        logs.map((log, i) => (
                            <div key={i} className="mb-1 last:mb-0 border-b border-gray-700/50 last:border-0 pb-1 last:pb-0">
                                <span className="opacity-50 mr-2">[{new Date().toLocaleTimeString()}]</span>
                                {log}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};
