import { MongoClient } from 'mongodb';
import type { Collection, Db } from 'mongodb';
import {
  INITIAL_MESSAGES,
  INITIAL_PRODUCTS,
  INITIAL_RFQS,
  INITIAL_SHIPMENTS,
} from '../src/data/mockCommerce.ts';
import type {
  PortalMessage,
  Product,
  RfqRecord,
  ShipmentRecord,
  TradeOrder,
  UserAccountRecord,
} from '../src/types/commerce.ts';

interface StoredMeta {
  createdSeq: number;
  updatedAt: string;
}

type StoredProduct = Product & StoredMeta;
type StoredShipment = ShipmentRecord & StoredMeta;
type StoredRfq = RfqRecord & StoredMeta;
type StoredMessage = PortalMessage & StoredMeta;
type StoredOrder = TradeOrder & StoredMeta;
type StoredUser = UserAccountRecord & StoredMeta;

export interface CommerceSnapshot {
  products: Product[];
  shipments: ShipmentRecord[];
  rfqs: RfqRecord[];
}

const VALID_MONGO_URI_RE = /^mongodb(\+srv)?:\/\/.+/;

let client: MongoClient | null = null;
let db: Db | null = null;
let connectPromise: Promise<boolean> | null = null;
let mongoAvailable = false;
let lastFailureAt = 0;
let loggedConfigHint = false;
const RETRY_COOLDOWN_MS = 60_000;
let seqCounter = Date.now() * 100;

function nextSeq(): number {
  seqCounter += 1;
  return seqCounter;
}

// Structured in-memory fallback store used only when MONGODB_URI is not yet configured.
const memoryStore: {
  products: StoredProduct[];
  shipments: StoredShipment[];
  rfqs: StoredRfq[];
  messages: StoredMessage[];
  orders: StoredOrder[];
  users: StoredUser[];
} = {
  products: INITIAL_PRODUCTS.map((item, idx) => ({
    ...item,
    createdSeq: INITIAL_PRODUCTS.length - idx,
    updatedAt: new Date().toISOString(),
  })),
  shipments: INITIAL_SHIPMENTS.map((item, idx) => ({
    ...item,
    createdSeq: INITIAL_SHIPMENTS.length - idx,
    updatedAt: new Date().toISOString(),
  })),
  rfqs: INITIAL_RFQS.map((item, idx) => ({
    ...item,
    createdSeq: INITIAL_RFQS.length - idx,
    updatedAt: new Date().toISOString(),
  })),
  messages: INITIAL_MESSAGES.map((item, idx) => ({
    ...item,
    createdSeq: INITIAL_MESSAGES.length - idx,
    updatedAt: new Date().toISOString(),
  })),
  orders: [],
  users: [],
};

function stripMeta<T extends StoredMeta>(doc: T): Omit<T, keyof StoredMeta | '_id'> {
  const clone = { ...doc } as Record<string, unknown>;
  delete clone._id;
  delete clone.createdSeq;
  delete clone.updatedAt;
  return clone as Omit<T, keyof StoredMeta | '_id'>;
}

function scrubConnectionError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.replace(/\/\/[^@\s]+@/g, '//***:***@');
}

async function seedCollectionIfEmpty<T extends { id?: string }>(
  collection: Collection<T & StoredMeta>,
  defaults: T[]
): Promise<void> {
  const count = await collection.countDocuments();
  if (count > 0 || defaults.length === 0) return;
  const nowIso = new Date().toISOString();
  const base = Date.now();
  const docs = defaults.map((item, idx) => ({
    ...item,
    createdSeq: base + (defaults.length - idx),
    updatedAt: nowIso,
  }));
  await collection.insertMany(docs as never[]);
}

async function ensureIndexesAndSeed(database: Db): Promise<void> {
  const productsCol = database.collection<StoredProduct>('products');
  const shipmentsCol = database.collection<StoredShipment>('shipments');
  const rfqsCol = database.collection<StoredRfq>('rfqs');
  const messagesCol = database.collection<StoredMessage>('messages');
  const ordersCol = database.collection<StoredOrder>('orders');
  const usersCol = database.collection<StoredUser>('users');

  await Promise.all([
    productsCol.createIndex({ id: 1 }, { unique: true }),
    productsCol.createIndex({ createdSeq: -1 }),
    shipmentsCol.createIndex({ id: 1 }, { unique: true }),
    shipmentsCol.createIndex({ createdSeq: -1 }),
    rfqsCol.createIndex({ id: 1 }, { unique: true }),
    rfqsCol.createIndex({ createdSeq: -1 }),
    messagesCol.createIndex({ id: 1 }, { unique: true }),
    messagesCol.createIndex({ createdSeq: -1 }),
    ordersCol.createIndex({ orderNumber: 1 }, { unique: true }),
    ordersCol.createIndex({ createdSeq: -1 }),
    usersCol.createIndex({ email: 1 }, { unique: true }),
    usersCol.createIndex({ id: 1 }, { unique: true }),
  ]);

  await Promise.all([
    seedCollectionIfEmpty(productsCol, INITIAL_PRODUCTS),
    seedCollectionIfEmpty(shipmentsCol, INITIAL_SHIPMENTS),
    seedCollectionIfEmpty(rfqsCol, INITIAL_RFQS),
    seedCollectionIfEmpty(messagesCol, INITIAL_MESSAGES),
  ]);
}

export async function initMongo(): Promise<boolean> {
  if (mongoAvailable && db) return true;
  if (connectPromise) return connectPromise;
  if (lastFailureAt > 0 && Date.now() - lastFailureAt < RETRY_COOLDOWN_MS) {
    return false;
  }

  const uri = process.env.MONGODB_URI?.trim() || '';
  if (!uri) {
    if (!loggedConfigHint) {
      loggedConfigHint = true;
      console.warn('[mongo] MONGODB_URI is not set; using volatile server fallback until configured.');
    }
    lastFailureAt = Date.now();
    return false;
  }

  if (!VALID_MONGO_URI_RE.test(uri)) {
    if (!loggedConfigHint) {
      loggedConfigHint = true;
      console.warn('[mongo] MONGODB_URI must start with mongodb:// or mongodb+srv://; using fallback.');
    }
    lastFailureAt = Date.now();
    return false;
  }

  const dbName = (process.env.MONGODB_DB_NAME || 'kuntix').trim() || 'kuntix';

  connectPromise = (async () => {
    let nextClient: MongoClient | null = null;
    try {
      nextClient = new MongoClient(uri, {
        serverSelectionTimeoutMS: 3500,
        connectTimeoutMS: 3500,
        maxPoolSize: 10,
        autoSelectFamily: false,
      });
      await nextClient.connect();
      const database = nextClient.db(dbName);
      await database.command({ ping: 1 });
      await ensureIndexesAndSeed(database);
      client = nextClient;
      db = database;
      mongoAvailable = true;
      lastFailureAt = 0;
      loggedConfigHint = false;
      console.log(`[mongo] Connected to MongoDB database "${dbName}"`);
      return true;
    } catch (err) {
      if (nextClient) {
        await nextClient.close().catch(() => {});
      }
      lastFailureAt = Date.now();
      mongoAvailable = false;
      db = null;

      if (!loggedConfigHint) {
        loggedConfigHint = true;
        const cleanMsg = scrubConnectionError(err);
        if (cleanMsg.includes('alert internal error') || cleanMsg.includes('SSL alert number 80')) {
          console.warn(
            '[mongo] Atlas TLS handshake rejected (SSL alert 80). Confirm 0.0.0.0/0 is allowlisted in MongoDB Atlas Network Access; using fallback meanwhile.'
          );
        } else {
          console.warn(`[mongo] Connection deferred (${cleanMsg}). Using fallback.`);
        }
      }
      return false;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}

export async function closeMongo(): Promise<void> {
  if (client) {
    await client.close().catch(() => {});
    client = null;
    db = null;
    mongoAvailable = false;
  }
}

export function isMongoReady(): boolean {
  return mongoAvailable && db !== null;
}

async function getDb(): Promise<Db | null> {
  if (mongoAvailable && db) return db;
  if (lastFailureAt > 0 && Date.now() - lastFailureAt < RETRY_COOLDOWN_MS) {
    return null;
  }
  await initMongo();
  return db;
}

export async function listCommerceSnapshot(): Promise<CommerceSnapshot> {
  const database = await getDb();
  if (!database) {
    return {
      products: memoryStore.products.map(stripMeta) as Product[],
      shipments: memoryStore.shipments.map(stripMeta) as ShipmentRecord[],
      rfqs: memoryStore.rfqs.map(stripMeta) as RfqRecord[],
    };
  }

  const [products, shipments, rfqs] = await Promise.all([
    database
      .collection<StoredProduct>('products')
      .find({}, { projection: { _id: 0, createdSeq: 0, updatedAt: 0 } })
      .sort({ createdSeq: -1 })
      .limit(200)
      .toArray(),
    database
      .collection<StoredShipment>('shipments')
      .find({}, { projection: { _id: 0, createdSeq: 0, updatedAt: 0 } })
      .sort({ createdSeq: -1 })
      .limit(200)
      .toArray(),
    database
      .collection<StoredRfq>('rfqs')
      .find({}, { projection: { _id: 0, createdSeq: 0, updatedAt: 0 } })
      .sort({ createdSeq: -1 })
      .limit(200)
      .toArray(),
  ]);

  return { products, shipments, rfqs };
}

export async function listPortalMessages(): Promise<PortalMessage[]> {
  const database = await getDb();
  if (!database) {
    return memoryStore.messages.map(stripMeta) as PortalMessage[];
  }

  return database
    .collection<StoredMessage>('messages')
    .find({}, { projection: { _id: 0, createdSeq: 0, updatedAt: 0 } })
    .sort({ createdSeq: -1 })
    .limit(200)
    .toArray();
}

export async function findProductsByIds(ids: string[]): Promise<Map<string, Product>> {
  const uniqueIds = [...new Set(ids)];
  const map = new Map<string, Product>();
  if (uniqueIds.length === 0) return map;

  const database = await getDb();
  if (!database) {
    for (const p of memoryStore.products) {
      if (uniqueIds.includes(p.id)) {
        map.set(p.id, stripMeta(p) as Product);
      }
    }
    return map;
  }

  const docs = await database
    .collection<StoredProduct>('products')
    .find(
      { id: { $in: uniqueIds } },
      { projection: { _id: 0, createdSeq: 0, updatedAt: 0 } }
    )
    .toArray();

  for (const doc of docs) {
    map.set(doc.id, doc);
  }
  return map;
}

export async function insertProduct(product: Product): Promise<Product> {
  const doc: StoredProduct = {
    ...product,
    createdSeq: nextSeq(),
    updatedAt: new Date().toISOString(),
  };

  const database = await getDb();
  if (!database) {
    memoryStore.products.unshift(doc);
    return product;
  }

  await database.collection<StoredProduct>('products').insertOne(doc);
  return product;
}

export async function insertShipment(shipment: ShipmentRecord): Promise<ShipmentRecord> {
  const doc: StoredShipment = {
    ...shipment,
    createdSeq: nextSeq(),
    updatedAt: new Date().toISOString(),
  };

  const database = await getDb();
  if (!database) {
    memoryStore.shipments.unshift(doc);
    return shipment;
  }

  await database.collection<StoredShipment>('shipments').insertOne(doc);
  return shipment;
}

export async function insertRfq(rfq: RfqRecord): Promise<RfqRecord> {
  const doc: StoredRfq = {
    ...rfq,
    createdSeq: nextSeq(),
    updatedAt: new Date().toISOString(),
  };

  const database = await getDb();
  if (!database) {
    memoryStore.rfqs.unshift(doc);
    return rfq;
  }

  await database.collection<StoredRfq>('rfqs').insertOne(doc);
  return rfq;
}

export async function insertMessage(message: PortalMessage): Promise<PortalMessage> {
  const doc: StoredMessage = {
    ...message,
    createdSeq: nextSeq(),
    updatedAt: new Date().toISOString(),
  };

  const database = await getDb();
  if (!database) {
    memoryStore.messages.unshift(doc);
    return message;
  }

  await database.collection<StoredMessage>('messages').insertOne(doc);
  return message;
}

export async function insertOrderWithShipment(
  order: TradeOrder,
  shipment: ShipmentRecord
): Promise<{ order: TradeOrder; shipment: ShipmentRecord }> {
  const nowIso = new Date().toISOString();
  const orderDoc: StoredOrder = {
    ...order,
    createdSeq: nextSeq(),
    updatedAt: nowIso,
  };
  const shipmentDoc: StoredShipment = {
    ...shipment,
    createdSeq: nextSeq(),
    updatedAt: nowIso,
  };

  const database = await getDb();
  if (!database) {
    memoryStore.orders.unshift(orderDoc);
    memoryStore.shipments.unshift(shipmentDoc);
    return { order, shipment };
  }

  await Promise.all([
    database.collection<StoredOrder>('orders').insertOne(orderDoc),
    database.collection<StoredShipment>('shipments').insertOne(shipmentDoc),
  ]);
  return { order, shipment };
}

export async function findUserByEmail(email: string): Promise<UserAccountRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;

  const database = await getDb();
  if (!database) {
    const found = memoryStore.users.find((u) => u.email === normalized);
    return found ? (stripMeta(found) as UserAccountRecord) : null;
  }

  const doc = await database
    .collection<StoredUser>('users')
    .findOne(
      { email: { $eq: normalized } },
      { projection: { _id: 0, createdSeq: 0, updatedAt: 0 } }
    );
  return doc || null;
}

export async function createUserAccount(
  user: UserAccountRecord
): Promise<UserAccountRecord | null> {
  const normalized = user.email.trim().toLowerCase();
  const record: UserAccountRecord = {
    ...user,
    email: normalized,
  };
  const doc: StoredUser = {
    ...record,
    createdSeq: nextSeq(),
    updatedAt: new Date().toISOString(),
  };

  const database = await getDb();
  if (!database) {
    if (memoryStore.users.some((u) => u.email === normalized)) {
      return null;
    }
    memoryStore.users.unshift(doc);
    return record;
  }

  const existing = await database
    .collection<StoredUser>('users')
    .findOne({ email: { $eq: normalized } }, { projection: { _id: 1 } });
  if (existing) {
    return null;
  }

  try {
    await database.collection<StoredUser>('users').insertOne(doc);
    return record;
  } catch (err) {
    if (
      err &&
      typeof err === 'object' &&
      'code' in err &&
      (err as { code?: number }).code === 11000
    ) {
      return null;
    }
    throw err;
  }
}

export async function upsertFirebaseUserRole(params: {
  email: string;
  role: UserAccountRecord['role'];
  company?: string;
}): Promise<UserAccountRecord> {
  const normalized = params.email.trim().toLowerCase();
  const cleanCompany = params.company?.trim();
  const database = await getDb();

  if (!database) {
    const existing = memoryStore.users.find((u) => u.email === normalized);
    if (existing) {
      existing.role = params.role;
      if (cleanCompany) {
        existing.company = cleanCompany;
      }
      existing.updatedAt = new Date().toISOString();
      return stripMeta(existing) as UserAccountRecord;
    }
    const created: UserAccountRecord = {
      id: `fb-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
      email: normalized,
      company: cleanCompany || 'KUNTIX Trade Partner',
      role: params.role,
      passwordHash: 'firebase-auth',
      createdAt: new Date().toISOString(),
    };
    memoryStore.users.unshift({
      ...created,
      createdSeq: nextSeq(),
      updatedAt: new Date().toISOString(),
    });
    return created;
  }

  const usersCol = database.collection<StoredUser>('users');
  const existing = await usersCol.findOne(
    { email: { $eq: normalized } },
    { projection: { _id: 0, createdSeq: 0, updatedAt: 0 } }
  );

  if (existing) {
    const nextCompany = cleanCompany || existing.company;
    await usersCol.updateOne(
      { email: { $eq: normalized } },
      {
        $set: {
          role: params.role,
          company: nextCompany,
          updatedAt: new Date().toISOString(),
        },
      }
    );
    return {
      ...existing,
      role: params.role,
      company: nextCompany,
    };
  }

  const created: UserAccountRecord = {
    id: `fb-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    email: normalized,
    company: cleanCompany || 'KUNTIX Trade Partner',
    role: params.role,
    passwordHash: 'firebase-auth',
    createdAt: new Date().toISOString(),
  };

  await usersCol.insertOne({
    ...created,
    createdSeq: nextSeq(),
    updatedAt: new Date().toISOString(),
  });
  return created;
}

