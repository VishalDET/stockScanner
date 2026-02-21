/// <reference types="vite/client" />
import { db } from '../firebaseConfig';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, where, getDoc, writeBatch } from 'firebase/firestore';
import { Product, ApiProduct, ApiResponse } from '../types';

const API_BASE_URL = 'https://punyaethnic.com/api/api/StockInward';
const isDev = import.meta.env.DEV;
const BASE = isDev ? '/api' : API_BASE_URL;

const COLLECTION_NAME = 'products';

// Helper to convert Firestore doc to Product
const docToProduct = (doc: any): Product => {
  const data = doc.data();
  return {
    id: doc.id,
    ...data
  } as Product;
};

const mapApiProductToProduct = (apiProd: ApiProduct): Product => {
  return {
    id: apiProd.SNO,
    barcode: apiProd.AddlItemCode,
    logicItemCode: String(apiProd.LogicItemCode),
    brand: apiProd.CompanyName,
    name: apiProd.ItemName,
    shade: apiProd.ShadeName,
    description: apiProd.ItemDescription3,
    category: apiProd.BrandCategory,
    season: apiProd.Seasons,
    fit: apiProd.Fit,
    size: apiProd.PackName,
    color: apiProd.ShadeName, // Using ShadeName as color
    price: parseFloat(apiProd.Mrp) || 0,
    basicRate: parseFloat(apiProd.BasicRate) || 0,
    hsn: apiProd.Hsn,
    finishProduct: apiProd.FinishProduct,
    brandProduct: apiProd.BrandProduct,
    packing: apiProd.Packing,
    hsCode: apiProd.HsCode,
    itemNameWithoutShade: apiProd.ItemNameWoShade,
    quantity: apiProd.CurrentQuantity ?? 0,
    imageUrl: apiProd.ImageUrl,
    lastUpdated: Date.now()
  };
};

export const getAllLogicCodes = async (): Promise<Set<string>> => {
  try {
    const querySnapshot = await getDocs(collection(db, COLLECTION_NAME));
    const codes = new Set<string>();
    querySnapshot.docs.forEach(doc => {
      const data = doc.data();
      if (data.logicItemCode) {
        codes.add(String(data.logicItemCode));
      }
    });
    return codes;
  } catch (error) {
    console.error("Error fetching logic codes:", error);
    return new Set();
  }
};

export const getInventory = async (): Promise<Product[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, COLLECTION_NAME));
    return querySnapshot.docs.map(docToProduct);
  } catch (error) {
    console.error("Error fetching inventory:", error);
    return [];
  }
};

export const getInventoryFromApi = async (
  pageNumber: number,
  pageSize: number,
  barcodeFilter?: string,
  categoryFilter?: string
): Promise<Product[]> => {
  try {
    let url = `${BASE}/GetStockAll?pageNumber=${pageNumber}&pageSize=${pageSize}`;

    if (barcodeFilter === 'without') {
      url = `${BASE}/SearchStock?barcodeFilter=without&pageNumber=${pageNumber}&pageSize=${pageSize}`;
    } else if (categoryFilter) {
      url = `${BASE}/SearchStock?brandCategory=${encodeURIComponent(categoryFilter)}&pageNumber=${pageNumber}&pageSize=${pageSize}`;
    }

    console.log("API URL:", url);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    const result: ApiResponse<ApiProduct[]> = await response.json();
    if (result.status_code === 100 && Array.isArray(result.data)) {
      return result.data.map(mapApiProductToProduct);
    }
    return [];
  } catch (error) {
    console.error("Error fetching inventory from API:", error);
    return [];
  }
};

export const getBrandCategories = async (): Promise<string[]> => {
  try {
    const url = `${BASE}/GetBrandCategories`;
    console.log("API URL (Categories):", url);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    const result: ApiResponse<string[]> = await response.json();
    if (result.status_code === 100 && Array.isArray(result.data)) {
      return result.data;
    }
    return [];
  } catch (error) {
    console.error("Error fetching categories from API:", error);
    return [];
  }
};

export const getProductByIdFromApi = async (sno: string): Promise<Product | null> => {
  try {
    const url = `${BASE}/GetStockById?sno=${sno}`;
    console.log("API URL (ById):", url);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    const result: ApiResponse<ApiProduct[]> = await response.json();
    if (result.status_code === 100 && Array.isArray(result.data) && result.data.length > 0) {
      return mapApiProductToProduct(result.data[0]);
    }
    return null;
  } catch (error) {
    console.error("Error fetching product by ID from API:", error);
    return null;
  }
};
export const saveProduct = async (product: Omit<Product, 'id'> | Product): Promise<void> => {
  try {
    if ('id' in product && product.id) {
      // Update existing
      const productRef = doc(db, COLLECTION_NAME, product.id);
      const { id, ...updateData } = product; // Remove id from data to be saved
      await updateDoc(productRef, { ...updateData, lastUpdated: Date.now() });
    } else {
      // Create new
      await addDoc(collection(db, COLLECTION_NAME), {
        ...product,
        lastUpdated: Date.now()
      });
    }
  } catch (error) {
    console.error("Error saving product:", error);
    throw error;
  }
};

export const updateStockQuantity = async (product: Product, change: number): Promise<Product | null> => {
  try {
    const newQuantity = Math.max(0, product.quantity + change);

    const payload = {
      sno: product.id,
      logicItemCode: parseInt(product.logicItemCode) || 0,
      addlItemCode: product.barcode,
      companyName: product.brand,
      itemName: product.name,
      shadeName: product.shade,
      itemDescription3: product.description,
      finishProduct: product.finishProduct,
      brandProduct: product.brandProduct,
      brandCategory: product.category,
      seasons: product.season,
      fit: product.fit,
      hsn: product.hsn,
      packName: product.size,
      basicRate: product.basicRate.toString(),
      mrp: product.price.toString(),
      packing: product.packing,
      hsCode: product.hsCode,
      itemNameWoShade: product.itemNameWithoutShade,
      initialQuantity: product.quantity, // Keep original as initial
      currentQuantity: newQuantity,
      imageUrl: product.imageUrl || "",
      color: product.color
    };

    const url = `${BASE}/UpdateStock`;
    console.log("API URL (UpdateStock):", url);
    console.log("UpdateStock Payload:", JSON.stringify(payload, null, 2));
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const result = await response.json();
    console.log("UpdateStock response:", result);

    return { ...product, quantity: newQuantity, lastUpdated: Date.now() };
  } catch (error) {
    console.error("Error updating stock quantity:", error);
    return null;
  }
};

export const updateQuantity = async (barcode: string, change: number): Promise<Product | null> => {
  try {
    const q = query(collection(db, COLLECTION_NAME), where("barcode", "==", barcode));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return null;
    }

    const docSnapshot = querySnapshot.docs[0];
    const product = docToProduct(docSnapshot);
    const newQuantity = Math.max(0, product.quantity + change);

    await updateDoc(doc(db, COLLECTION_NAME, docSnapshot.id), {
      quantity: newQuantity,
      lastUpdated: Date.now()
    });

    return { ...product, quantity: newQuantity, lastUpdated: Date.now() };

  } catch (error) {
    console.error("Error updating quantity:", error);
    return null;
  }
};

export const scanBarcode = async (barcode: string): Promise<{ success: boolean; product?: Product; message: string }> => {
  try {
    const url = `${BASE}/ScanBarcode?barcode=${encodeURIComponent(barcode)}`;
    console.log("API URL (ScanBarcode):", url);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const result: ApiResponse<ApiProduct> = await response.json();
    console.log("ScanBarcode response:", result);

    if (result.status_code === 100) {
      // Stock Updated Successfully
      return {
        success: true,
        product: mapApiProductToProduct(result.data),
        message: 'Stock added successfully'
      };
    } else if (result.status_code === 200) {
      // No product found
      return {
        success: false,
        message: 'No product found'
      };
    } else {
      return {
        success: false,
        message: result.message || 'Unknown error occurred'
      };
    }
  } catch (error) {
    console.error("NO PRODUCT FOUND:", error);
    return {
      success: false,
      message: 'No product found'
    };
  }
};

export const findProductByBarcode = async (barcode: string): Promise<Product | undefined> => {
  try {
    const q = query(collection(db, COLLECTION_NAME), where("barcode", "==", barcode));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return undefined;
    }

    return docToProduct(querySnapshot.docs[0]);
  } catch (error) {
    console.error("Error finding product:", error);
    return undefined;
  }
};

export const deleteProduct = async (id: string): Promise<void> => {
  try {
    const url = `${BASE}/DeleteStock?sno=${id}`;
    console.log("API URL (DeleteStock):", url);
    const response = await fetch(url, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const result = await response.json();
    console.log("DeleteStock response:", result);

    if (result.status_code !== 100) {
      throw new Error(result.message || 'Failed to delete product');
    }
  } catch (error) {
    console.error("Error deleting product:", error);
    throw error;
  }
};

export const bulkDeleteProducts = async (ids: string[]): Promise<void> => {
  try {
    const batch = writeBatch(db);
    ids.forEach(id => {
      const docRef = doc(db, COLLECTION_NAME, id);
      batch.delete(docRef);
    });
    await batch.commit();
  } catch (error) {
    console.error("Error bulk deleting products:", error);
    throw error;
  }
};