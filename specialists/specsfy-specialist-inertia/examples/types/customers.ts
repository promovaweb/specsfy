export type CustomerStatus = 'active' | 'inactive' | 'pending';

export type CustomerPlan = 'starter' | 'growth' | 'enterprise';

export interface Customer {
  id: string;
  name: string;
  email: string;
  company: string;
  status: CustomerStatus;
  plan: CustomerPlan;
  monthlyValueCents: number;
  createdAt: string;
}

export interface CustomerListFilters {
  search: string;
  status: CustomerStatus | 'all';
}

export interface PaginationMeta {
  page: number;
  perPage: number;
  total: number;
  lastPage: number;
}

export interface CustomerIndexProps {
  customers: Customer[];
  filters: CustomerListFilters;
  meta: PaginationMeta;
  error?: string | null;
}

export interface CustomerFormData {
  name: string;
  email: string;
  company: string;
  status: CustomerStatus;
  plan: CustomerPlan;
  monthlyValueCents: number;
}

export interface CustomerFormProps {
  mode: 'create' | 'edit';
  customer: Customer | null;
  submitUrl: string;
}

export interface SharedUser {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'member';
}

export interface SharedTeam {
  id: string;
  name: string;
  slug: string;
}

export interface SharedFlash {
  success?: string;
  error?: string;
}

export interface NavigationItem {
  label: string;
  href: string;
}

export interface SharedProps {
  [key: string]: unknown;
  auth: {
    user: SharedUser | null;
  };
  team: SharedTeam;
  flash: SharedFlash;
  navigation: NavigationItem[];
}
