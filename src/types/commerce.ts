export type PortalRole = 'customer' | 'wholesaler' | 'supplier';

export type ProductCategory = 'All' | 'Industrial' | 'Energy' | 'Electronics' | 'Logistics';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: Exclude<ProductCategory, 'All'>;
  supplier: string;
  origin: string;
  unitPrice: number;
  moq: number;
  unit: string;
  leadTimeDays: number;
  stockUnits: number;
  incoterm: 'FOB' | 'CIF' | 'DDP' | 'EXW';
  visualCode: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type TrackingStage =
  | 'Processing'
  | 'In Transit'
  | 'Customs Clearance'
  | 'Delivered';

export interface TrackingMilestone {
  stage: TrackingStage;
  location: string;
  timestamp: string;
  detail: string;
}

export interface ShipmentRecord {
  id: string;
  corridor: string;
  mode: 'Ocean' | 'Air' | 'Land' | 'Port';
  client: string;
  cargoSummary: string;
  valueUsd: number;
  status: 'In Transit' | 'Customs Cleared' | 'Loading' | 'Delivered';
  eta: string;
  carrierRef?: string;
  trackingStage?: TrackingStage;
  milestones?: TrackingMilestone[];
}

export interface RfqRecord {
  id: string;
  title: string;
  buyer: string;
  category: string;
  quantity: string;
  targetPriceUsd: number;
  destination: string;
  status: 'Open' | 'Quoted' | 'Approved';
  createdAt: string;
}

export interface PortalMessage {
  id: string;
  sender: string;
  roleLabel: string;
  subject: string;
  body: string;
  timestamp: string;
}

export interface TradeOrder {
  orderNumber: string;
  createdAt: string;
  company: string;
  contactName: string;
  email: string;
  destination: string;
  incoterm: string;
  paymentMethod: string;
  items: CartItem[];
  subtotal: number;
  freightFee: number;
  total: number;
}

export interface UserAccountRecord {
  id: string;
  email: string;
  company: string;
  role: PortalRole;
  passwordHash: string;
  createdAt: string;
}
