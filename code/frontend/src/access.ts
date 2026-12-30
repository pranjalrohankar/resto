export const roles = ['Guest', 'Waiter', 'Kitchen Staff', 'Cashier', 'Manager', 'Branch Admin', 'Owner'] as const;
export type Role = typeof roles[number];
export const roleName = (role:Role) => role==='Owner'?'Super Admin':role;
export const baseBranch = 'Indiranagar';
export const demoBranches = [baseBranch,'Koramangala','Whitefield'];
export const permissions = {
  guest: 'Guest dining session',
  floor: 'View floor and assigned tables',
  orders: 'View orders',
  service: 'Handle service requests',
  serve: 'Mark ready orders served',
  kitchen: 'Prepare routed kitchen items',
  billing: 'Record payments and issue receipts',
  adjustment: 'Apply bill discounts',
  dashboard: 'View branch overview',
  operations: 'View shift order totals and progress',
  reports: 'View and export reports',
  menu: 'Manage menu and stations',
  tables: 'Configure tables and assignments',
  manageOrders: 'Manage orders',
  feedback: 'View guest feedback',
  staff: 'Manage branch staff records',
  settings: 'Manage branch settings and shifts',
  tenant: 'Manage branches and demo plan',
  access: 'Manage access and view audit trail',
} as const;
export type Permission = keyof typeof permissions;
export type Grants = Partial<Record<Role, Permission[]>>;
export type Assignment = { roles: Role[]; stations: string[] };
export type Audit = { id: string; at: string; actor: string; roles: Role[]; action: string; target: string };

const manager: Permission[] = ['operations','floor','orders','service','serve','tables','manageOrders'];
const branchAdmin: Permission[] = [...manager,'kitchen','billing','adjustment','dashboard','reports','menu','feedback','staff','settings'];
export const limits: Record<Role, Permission[]> = {
  Guest: ['guest'],
  Waiter: ['floor', 'orders', 'service', 'serve'],
  'Kitchen Staff': ['kitchen'],
  Cashier: ['billing', 'adjustment'],
  Manager: manager,
  'Branch Admin': branchAdmin,
  Owner: [...branchAdmin, 'tenant', 'access'],
};
export const homeRoutes: [Permission, string, string][] = [
  ['dashboard','/dashboard','Overview'], ['dashboard','/admin','Admin panel'], ['operations','/operations','Shift operations'],
  ['orders','/orders','Orders'], ['floor','/floor-management','Floor'], ['service','/service-requests','Service requests'],
  ['kitchen','/kitchen','Kitchen panel'], ['billing','/billing','Billing & payments'],
  ['menu','/menu','Menu'], ['tables','/tables','Tables'], ['floor','/scanner','Table scanner'], ['menu','/kitchen-stations','Stations'],
  ['reports','/reports','Reports'], ['feedback','/customers','Feedback'],
  ['staff','/staff','Staff'], ['settings','/settings','Settings'],
  ['tenant','/branches','Branches'], ['access','/roles','Roles & permissions'],
];
const aliases: Record<string, Permission> = {
  '/analytics':'reports', '/staff/floor':'floor', '/staff/tables':'floor',
  '/menu/categories':'menu', '/pos':'billing', '/notifications':'dashboard', '/kds':'kitchen',
};
export const routePermission = (path: string) => homeRoutes.find(([, route]) => route === path)?.[0] ?? aliases[path];
export const allows = (roleList: Role[], grants: Grants, permission: Permission) =>
  roleList.some(role => limits[role].includes(permission) && ((role==='Manager'&&permission==='operations') || (grants[role] ?? limits[role]).includes(permission)));
export const defaults = (id: number): Assignment => ({
  roles: id === 1 ? ['Waiter'] : id === 2 ? ['Manager'] : id === 3 ? ['Kitchen Staff'] : id === 4 ? ['Cashier'] : id === -1 ? ['Branch Admin'] : [],
  stations: id === 3 ? ['Maggi Counter','Hot Kitchen','Fryer','Beverages','Wok & Soup','Wok & Starters','Wok & Noodles','Wok & Rice'] : [],
});
export const auditEvent = (actor: string, roleList: Role[], action: string, target: string): Audit =>
  ({id: crypto.randomUUID(), at: new Date().toISOString(), actor, roles: roleList, action, target});
