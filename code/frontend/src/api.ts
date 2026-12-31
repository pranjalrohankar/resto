const API_BASE = String(import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const apiUrl = (path: string) => `${API_BASE}${path}`;

export type ScanResult = {
  found: boolean;
  tableNo: number;
  branch: string;
  source: string;
  message?: string;
  table?: {
    id: number;
    seats: number;
    status: string;
    waiter: string;
    floor: string;
  };
  activeOrders?: number;
  guestPath?: string;
};

export type AddTablePayload = {
  tableNo: number;
  seats: number;
  floor: string;
  waiter: string;
  branch: string;
};

export type NetworkInfo = {
  localUrl: string;
  lanUrl: string;
  addresses: Array<{ interface: string; ip: string; url: string }>;
};

export async function fetchNetworkInfo(): Promise<NetworkInfo | null> {
  try {
    const res = await fetch(apiUrl('/api/network-info'));
    if (!res.ok) return null;
    return (await res.json()) as NetworkInfo;
  } catch {
    return null;
  }
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch(apiUrl('/api/health'));
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchBackendState<T>(): Promise<T | null> {
  try {
    const res = await fetch(apiUrl('/api/state'));
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function saveBackendState<T>(state: T): Promise<boolean> {
  try {
    const res = await fetch(apiUrl('/api/state'), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function scanTableCode(
  code: string,
  source: 'camera' | 'manual' | 'upload',
  branch: string
): Promise<ScanResult> {
  const res = await fetch(apiUrl('/api/scan'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, source, branch }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Could not scan table code');
  }
  return data as ScanResult;
}

export async function createTableInBackend(payload: AddTablePayload) {
  const res = await fetch(apiUrl('/api/tables'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Could not add table');
  }
  return data as {
    ok: true;
    table: { id: number; seats: number; status: string; waiter: string; floor: string };
    branch: string;
    guestPath: string;
  };
}

// ========================
// Kitchen Panel API
// ========================
export type KitchenTicketItem = {
  index: number;
  qty: number;
  note: string;
  prep: string;
  food: { id: number; name: string; price: number; category: string; station: string; veg?: boolean };
};

export type KitchenTicket = {
  id: number;
  table: number;
  status: string;
  paid: number;
  time: string;
  items: KitchenTicketItem[];
};

export type KitchenResponse = {
  branch: string;
  stationCounts: Record<string, number>;
  counts: { total: number; new: number; preparing: number; ready: number; served: number };
  tickets: KitchenTicket[];
};

export async function fetchKitchenTickets(branch: string, station = 'All'): Promise<KitchenResponse> {
  const params = new URLSearchParams({ branch, station });
  const res = await fetch(apiUrl(`/api/kitchen/tickets?${params.toString()}`));
  if (!res.ok) throw new Error('Failed to load kitchen tickets');
  return (await res.json()) as KitchenResponse;
}

export async function updateKitchenOrderStatus(id: number, status: string, branch: string, actor?: string) {
  const res = await fetch(apiUrl(`/api/kitchen/orders/${id}/status`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, branch, actor }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update order status');
  return data;
}

export async function updateKitchenItemPrep(
  orderId: number,
  itemIndex: number,
  prep: string,
  branch: string,
  actor?: string
) {
  const res = await fetch(apiUrl(`/api/kitchen/orders/${orderId}/items/${itemIndex}`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prep, branch, actor }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update item status');
  return data;
}

// ========================
// Admin Panel API
// ========================
export type AdminOverview = {
  branch: string;
  brand: string;
  kpis: {
    totalRevenue: number;
    collected: number;
    outstanding: number;
    totalOrders: number;
    activeOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalTables: number;
    occupiedTables: number;
    menuItems: number;
    availableItems: number;
    staffCount: number;
    openRequests: number;
    avgRating: number;
    reviewCount: number;
  };
  orders: Array<{
    id: number;
    table: number;
    status: string;
    paid: number;
    time: string;
    discount?: number;
    paymentMethod?: string;
    items: Array<{ food: { id: number; name: string; price: number; station: string }; qty: number; note: string }>;
  }>;
  foods: Array<{
    id: number;
    name: string;
    price: number;
    halfPrice?: number;
    fullPrice?: number;
    category: string;
    station: string;
    available: boolean;
    veg?: boolean;
    image: string;
    description?: string;
  }>;
  tables: Array<{ id: number; seats: number; status: string; waiter: string; floor: string }>;
  staff: Array<{ id: number; name: string; email: string; role: string; status: string }>;
  requests: Array<{ id: number; table: number; type: string; status: string; waiter: string }>;
  settings: Record<string, string>;
  audit: Array<{ id: string; at: string; actor: string; action: string; target: string }>;
};

export async function fetchAdminOverview(branch: string): Promise<AdminOverview> {
  const res = await fetch(apiUrl(`/api/admin/overview?branch=${encodeURIComponent(branch)}`));
  if (!res.ok) throw new Error('Failed to load admin overview');
  return (await res.json()) as AdminOverview;
}

export async function toggleMenuItemAvailability(id: number, available: boolean, branch: string) {
  const res = await fetch(apiUrl(`/api/menu/${id}`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ available, branch }),
  });
  if (!res.ok) throw new Error('Failed to update menu item');
  return res.json();
}

export async function addMenuItemApi(payload: {
  name: string;
  price: number;
  category: string;
  station: string;
  branch: string;
  veg?: boolean;
  description?: string;
}) {
  const res = await fetch(apiUrl('/api/menu'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to add menu item');
  return data;
}

export async function deleteMenuItemApi(id: number, branch: string) {
  const res = await fetch(apiUrl(`/api/menu/${id}?branch=${encodeURIComponent(branch)}`), { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete menu item');
  return res.json();
}

export async function recordOrderPaymentApi(id: number, branch: string, method: string, amount?: number) {
  const res = await fetch(apiUrl(`/api/orders/${id}/payment`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ branch, method, ...(amount !== undefined ? { amount } : {}) }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to record payment');
  return data;
}

export async function updateServiceRequestApi(id: number, status: string, branch: string) {
  const res = await fetch(apiUrl(`/api/admin/requests/${id}`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, branch }),
  });
  if (!res.ok) throw new Error('Failed to update request');
  return res.json();
}

export async function addStaffApi(payload: { name: string; email: string; role: string; branch: string }) {
  const res = await fetch(apiUrl('/api/admin/staff'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to add staff');
  return data;
}

export async function deleteStaffApi(id: number, branch: string) {
  const res = await fetch(apiUrl(`/api/admin/staff/${id}?branch=${encodeURIComponent(branch)}`), { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to remove staff');
  return res.json();
}

export async function saveSettingsApi(settings: Record<string, string>, branch: string) {
  const res = await fetch(apiUrl('/api/admin/settings'), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ settings, branch }),
  });
  if (!res.ok) throw new Error('Failed to save settings');
  return res.json();
}

export async function placeOrderApi(payload: {
  table: number;
  items: Array<{ food: unknown; qty: number; note: string }>;
  branch: string;
  visit?: string;
}) {
  const res = await fetch(apiUrl('/api/orders'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not place order');
  return data as {
    id: number;
    table: number;
    status: string;
    paid: number;
    time: string;
    visit?: string;
    items: Array<{ food: { id: number; name: string; price: number; category: string; station: string }; qty: number; note: string }>;
  };
}
