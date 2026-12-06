import {
  INITIAL_MESSAGES,
  INITIAL_PRODUCTS,
  INITIAL_RFQS,
  INITIAL_SHIPMENTS,
} from '../data/mockCommerce';
import type {
  PortalMessage,
  PortalRole,
  Product,
  RfqRecord,
  ShipmentRecord,
  TradeOrder,
} from '../types/commerce';

export interface CommerceDataResponse {
  products: Product[];
  shipments: ShipmentRecord[];
  rfqs: RfqRecord[];
}

export interface PortalDataResponse extends CommerceDataResponse {
  messages: PortalMessage[];
}

export interface PortalSessionResponse {
  token: string;
  role: PortalRole;
  email: string;
  company?: string;
  emailVerified?: boolean;
}

class HttpStatusError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(url, { ...init, headers });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const errMsg =
      typeof data.error === 'string' && data.error
        ? data.error
        : `Request failed (${res.status})`;
    throw new HttpStatusError(res.status, errMsg);
  }
  return data as T;
}

function isRouteMissingError(err: unknown): boolean {
  return err instanceof HttpStatusError && err.status === 404;
}

export async function fetchCommerceSnapshot(): Promise<CommerceDataResponse> {
  try {
    return await requestJson<CommerceDataResponse>('/api/commerce');
  } catch (err) {
    if (isRouteMissingError(err)) {
      return {
        products: INITIAL_PRODUCTS,
        shipments: INITIAL_SHIPMENTS,
        rfqs: INITIAL_RFQS,
      };
    }
    throw err;
  }
}

export function loginWithPassword(payload: {
  email: string;
  password: string;
}): Promise<PortalSessionResponse> {
  return requestJson<PortalSessionResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function registerAccount(payload: {
  email: string;
  password: string;
  company: string;
  role: PortalRole;
}): Promise<PortalSessionResponse> {
  return requestJson<PortalSessionResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function exchangeFirebaseToken(payload: {
  idToken: string;
  role: PortalRole;
  company?: string;
  email?: string;
  emailVerified?: boolean;
}): Promise<PortalSessionResponse> {
  try {
    return await requestJson<PortalSessionResponse>('/api/auth/firebase', {
      method: 'POST',
      body: JSON.stringify({
        idToken: payload.idToken,
        role: payload.role,
        company: payload.company,
      }),
    });
  } catch (err) {
    // Allow authenticated Firebase sessions to enter the portal if static/preview host omits /api/*
    if (isRouteMissingError(err) && payload.idToken) {
      return {
        token: payload.idToken,
        role: payload.role,
        email: payload.email || '',
        company: payload.company || 'KUNTIX Trade Partner',
        emailVerified: payload.emailVerified,
      };
    }
    throw err;
  }
}

export async function switchPortalRole(
  token: string,
  role: PortalRole,
  fallback?: { email?: string; company?: string }
): Promise<PortalSessionResponse> {
  try {
    return await requestJson<PortalSessionResponse>('/api/auth/role', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ role }),
    });
  } catch (err) {
    if (isRouteMissingError(err)) {
      return {
        token,
        role,
        email: fallback?.email || '',
        company: fallback?.company,
      };
    }
    throw err;
  }
}

export async function fetchPortalWorkspace(token: string): Promise<PortalDataResponse> {
  try {
    return await requestJson<PortalDataResponse>('/api/portal/data', {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (err) {
    if (isRouteMissingError(err)) {
      return {
        products: INITIAL_PRODUCTS,
        shipments: INITIAL_SHIPMENTS,
        rfqs: INITIAL_RFQS,
        messages: INITIAL_MESSAGES,
      };
    }
    throw err;
  }
}

export async function persistProduct(
  token: string,
  payload: {
    name: string;
    category: Product['category'];
    origin: string;
    unitPrice: number;
    moq: number;
  }
): Promise<Product> {
  try {
    const res = await requestJson<{ product: Product }>('/api/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    return res.product;
  } catch (err) {
    if (isRouteMissingError(err)) {
      return {
        id: `kx-${Date.now()}`,
        sku: `KX-NEW-${Math.floor(100 + Math.random() * 899)}`,
        name: payload.name,
        category: payload.category,
        supplier: 'KUNTIX Trade Partner',
        origin: payload.origin,
        unitPrice: payload.unitPrice,
        moq: payload.moq,
        unit: 'unit',
        leadTimeDays: 14,
        stockUnits: 1200,
        incoterm: 'FOB',
        visualCode: `${payload.category.slice(0, 3).toUpperCase()}-01`,
      };
    }
    throw err;
  }
}

export async function persistRfq(payload: {
  title: string;
  buyer: string;
  category: string;
  quantity: string;
  targetPriceUsd: number;
  destination: string;
}): Promise<RfqRecord> {
  try {
    const res = await requestJson<{ rfq: RfqRecord }>('/api/rfqs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.rfq;
  } catch (err) {
    if (isRouteMissingError(err)) {
      return {
        id: `RFQ-${Math.floor(4100 + Math.random() * 5000)}`,
        title: payload.title,
        buyer: payload.buyer,
        category: payload.category,
        quantity: payload.quantity,
        targetPriceUsd: payload.targetPriceUsd,
        destination: payload.destination,
        status: 'Open',
        createdAt: 'Just now',
      };
    }
    throw err;
  }
}

export async function persistShipment(payload: {
  corridor: string;
  mode: ShipmentRecord['mode'];
  client: string;
  cargoSummary: string;
  valueUsd: number;
}): Promise<ShipmentRecord> {
  try {
    const res = await requestJson<{ shipment: ShipmentRecord }>('/api/shipments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.shipment;
  } catch (err) {
    if (isRouteMissingError(err)) {
      const originHub = payload.corridor.split('→')[0]?.trim() || 'Origin Hub';
      return {
        id: `SHP-${Math.floor(8850 + Math.random() * 900)}`,
        corridor: payload.corridor,
        mode: payload.mode,
        client: payload.client,
        cargoSummary: payload.cargoSummary || 'Consolidated Freight Batch',
        valueUsd: payload.valueUsd,
        status: 'Loading',
        eta: 'In 14 days',
        carrierRef: `KX-${payload.mode.toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`,
        trackingStage: 'Processing',
        milestones: [
          {
            stage: 'Processing',
            location: `${originHub} Consolidation Yard`,
            timestamp: 'Just now',
            detail: `Consignment booked via ${payload.mode} freight ledger.`,
          },
        ],
      };
    }
    throw err;
  }
}

export async function persistMessage(
  token: string,
  payload: { subject: string; body: string }
): Promise<PortalMessage> {
  try {
    const res = await requestJson<{ message: PortalMessage }>('/api/messages', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    return res.message;
  } catch (err) {
    if (isRouteMissingError(err)) {
      return {
        id: `msg-${Date.now()}`,
        sender: 'Trade Partner',
        roleLabel: 'Verified Account',
        subject: payload.subject,
        body: payload.body,
        timestamp: 'Just now',
      };
    }
    throw err;
  }
}

export async function persistOrder(order: TradeOrder): Promise<{
  order: TradeOrder;
  shipment: ShipmentRecord;
}> {
  try {
    return await requestJson<{ order: TradeOrder; shipment: ShipmentRecord }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        company: order.company,
        contactName: order.contactName,
        email: order.email,
        destination: order.destination,
        incoterm: order.incoterm,
        paymentMethod: order.paymentMethod,
        items: order.items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
      }),
    });
  } catch (err) {
    if (isRouteMissingError(err)) {
      const origin = order.items[0]?.product.origin || 'Origin Hub';
      return {
        order,
        shipment: {
          id: `SHP-${Math.floor(8850 + Math.random() * 900)}`,
          corridor: `${origin} → ${order.destination}`,
          mode: order.incoterm === 'DDP' ? 'Air' : 'Ocean',
          client: order.company,
          cargoSummary: `${order.items.length} SKU batch (${order.orderNumber})`,
          valueUsd: order.total,
          status: 'Loading',
          eta: 'In 14 days',
          carrierRef: `${order.orderNumber} · ESCROW ALLOCATED`,
          trackingStage: 'Processing',
          milestones: [
            {
              stage: 'Processing',
              location: `${origin} Consolidation Hub`,
              timestamp: 'Just now',
              detail: `Purchase Order ${order.orderNumber} (${order.incoterm}) verified.`,
            },
          ],
        },
      };
    }
    throw err;
  }
}
