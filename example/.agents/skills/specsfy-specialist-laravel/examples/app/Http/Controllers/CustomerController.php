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
 * Server of the Customers resource, built from the mockup contract: the
 * same page (`customers/index`) and the same prop keys and types that
 * `mockup/data/customers.ts` delivered. Check with `specsfy backend
 * contract` before and `specsfy compare` after.
 */
class CustomerController extends Controller
{
    /**
     * List customers with the search and status filters of the mockup.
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
     * Create the customer and redirect with the flash the mockup declared.
     */
    public function store(CustomerRequest $request): RedirectResponse
    {
        Customer::create($request->validated());

        Inertia::flash('success', 'Customer created.');

        return to_route('customers.index');
    }
}
