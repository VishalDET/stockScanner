export interface Product {
  id: string;
  barcode: string; // ADDL ITEM CODE
  logicItemCode: string; // LOGIC ITEM CODE
  brand: string; // COMPANY NAME / BRAND+PRODUCT
  name: string; // ITEM NAME
  shade: string; // SHADE NAME
  description: string; // ITEM DESCRIPTION-3
  category: string; // BRAND+CATEGORY
  season: string; // SEASONS
  fit: string; // FIT
  size: string; // PACK NAME
  color: string; // Derived from SHADE NAME or description if needed, or kept as is
  price: number; // MRP
  basicRate: number; // BASIC RATE
  hsn: string; // HSN.
  finishProduct: string; // FINISH PRODUCT.
  brandProduct: string; // BRAND+PRODUCT.
  packing: string; // PACKING
  hsCode: string; // HS CODE
  itemNameWithoutShade: string; // ITEM NAME W/O SHADE
  quantity: number;
  imageUrl?: string;
  lastUpdated: number;
}

export interface ApiProduct {
  SNO: string;
  LogicItemCode: number;
  AddlItemCode: string;
  CompanyName: string;
  ItemName: string;
  ShadeName: string;
  ItemDescription3: string;
  FinishProduct: string;
  BrandProduct: string;
  BrandCategory: string;
  Seasons: string;
  Fit: string;
  Hsn: string;
  PackName: string;
  BasicRate: string;
  Mrp: string;
  Packing: string;
  HsCode: string;
  ItemNameWoShade: string;
  CurrentQuantity?: number;
  InitialQuantity?: number;
  ImageUrl?: string;
  Color?: string;
}

export interface ApiResponse<T> {
  status_code: number;
  message: string;
  data: T;
}

export interface ScanResult {
  found: boolean;
  product?: Product;
  barcode?: string;
  confidence?: number;
}

export type ViewState = 'dashboard' | 'inventory' | 'scanner' | 'add-product';
