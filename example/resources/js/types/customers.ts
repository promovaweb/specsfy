/**
 * Contrato de props do recurso Customers. O mockup
 * (`mockup/data/customers.ts`) e o servidor Laravel
 * (`App\Http\Controllers\CustomerController`) entregam o mesmo formato, que
 * o `specsfy backend contract` deduz e o `specsfy compare` confere.
 */

/** Situação comercial do cliente. */
export type CustomerStatus = 'active' | 'inactive';

/** Cliente como as páginas o recebem. */
export type Customer = {
    id: number;
    name: string;
    email: string;
    company: string;
    status: CustomerStatus;
    createdAt: string;
};

/** Filtros da lista, devolvidos pelo servidor já normalizados. */
export type CustomerFilters = {
    search: string;
    status: CustomerStatus | 'all';
};

/**
 * Props de `customers/index`. `customers` ausente indica carregamento
 * (variação `loading` do mockup ou recarga parcial ainda pendente).
 */
export type CustomerIndexProps = {
    customers?: Customer[];
    filters: CustomerFilters;
    error: string | null;
};

/** Props de `customers/show`. `customer` ausente indica carregamento. */
export type CustomerShowProps = {
    customer?: Customer | null;
    error: string | null;
};

/** Props de `customers/form`: `customer` nulo cria, preenchido edita. */
export type CustomerFormProps = {
    customer?: Customer | null;
    error: string | null;
};

/** Campos enviados pelo formulário. */
export type CustomerFormData = {
    name: string;
    email: string;
    company: string;
    status: CustomerStatus;
};
