<?php

namespace App\Http\Controllers;

use App\Enums\CustomerStatus;
use App\Http\Requests\CustomerRequest;
use App\Models\Customer;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Servidor do recurso Customers, construído pelo contrato do
 * mockup: cada ação devolve a mesma página e as mesmas chaves de props que
 * `mockup/data/customers.ts` entregava (`specsfy backend contract`).
 */
class CustomerController extends Controller
{
    /**
     * Lista os clientes com os filtros de busca e situação.
     */
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->limit(100, '')->toString();
        $status = CustomerStatus::tryFrom($request->string('status')->toString());

        $customers = Customer::query()
            ->when($search !== '', fn (Builder $query) => $query->where(
                fn (Builder $inner) => $inner
                    ->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('company', 'like', "%{$search}%"),
            ))
            ->when($status !== null, fn (Builder $query) => $query->where('status', $status))
            ->orderBy('name')
            ->orderBy('id')
            ->limit(100)
            ->get();

        return Inertia::render('customers/index', [
            'customers' => $customers->map(fn (Customer $customer) => $customer->toPageProps())->all(),
            'filters' => [
                'search' => $search,
                'status' => $status->value ?? 'all',
            ],
            'error' => null,
        ]);
    }

    /**
     * Mostra o formulário vazio.
     */
    public function create(): Response
    {
        return Inertia::render('customers/form', [
            'customer' => null,
            'error' => null,
        ]);
    }

    /**
     * Cria o cliente e volta para a lista.
     */
    public function store(CustomerRequest $request): RedirectResponse
    {
        Customer::create($request->validated());

        Inertia::flash('success', 'Customer created.');

        return to_route('customers.index');
    }

    /**
     * Mostra um cliente.
     */
    public function show(Customer $customer): Response
    {
        return Inertia::render('customers/show', [
            'customer' => $customer->toPageProps(),
            'error' => null,
        ]);
    }

    /**
     * Mostra o formulário preenchido.
     */
    public function edit(Customer $customer): Response
    {
        return Inertia::render('customers/form', [
            'customer' => $customer->toPageProps(),
            'error' => null,
        ]);
    }

    /**
     * Atualiza o cliente e volta para o detalhe.
     */
    public function update(CustomerRequest $request, Customer $customer): RedirectResponse
    {
        $customer->update($request->validated());

        Inertia::flash('success', 'Customer updated.');

        return to_route('customers.show', $customer);
    }

    /**
     * Apaga o cliente e volta para a lista.
     */
    public function destroy(Customer $customer): RedirectResponse
    {
        $customer->delete();

        Inertia::flash('success', 'Customer deleted.');

        return to_route('customers.index');
    }
}
