/**
 * Props contract of the Customers resource. The mockup data module
 * (`mockup/data/customers.ts`) and the server handler deliver this same
 * shape; `specsfy backend contract` deduces it and `specsfy compare`
 * checks the running server against it.
 */
export type CustomerStatus = 'active' | 'inactive';

export interface Customer {
  id: number;
  name: string;
  email: string;
  company: string;
  status: CustomerStatus;
  createdAt: string;
}

export interface CustomerFilters {
  search: string;
  status: CustomerStatus | 'all';
}

/** `customers` absent means loading (mockup `loading` variant or a pending partial reload). */
export interface CustomerIndexProps {
  customers?: Customer[];
  filters: CustomerFilters;
  error: string | null;
}
