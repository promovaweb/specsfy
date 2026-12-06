<?php

use App\Enums\CustomerStatus;
use App\Models\Customer;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('authenticated people see the customer list with the mockup props', function () {
    $viewer = User::factory()->create();
    Customer::factory()->create(['name' => 'Bruno Costa', 'company' => 'Acme']);
    Customer::factory()->inactive()->create(['name' => 'Ana Lima']);

    $this
        ->actingAs($viewer)
        ->get(route('customers.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('customers/index')
            ->has('customers', 2)
            ->has('customers.0', fn (Assert $customer) => $customer
                ->where('name', 'Ana Lima')
                ->where('status', 'inactive')
                ->hasAll(['id', 'email', 'company', 'createdAt']))
            ->where('filters', ['search' => '', 'status' => 'all'])
            ->where('error', null),
        );
});

test('the customer list filters by search and status', function () {
    $viewer = User::factory()->create();
    Customer::factory()->create(['name' => 'Bruno Costa', 'company' => 'Acme']);
    Customer::factory()->inactive()->create(['name' => 'Bruna Acme', 'company' => 'Globex']);
    Customer::factory()->create(['name' => 'Carla Dias', 'company' => 'Initech']);

    $this
        ->actingAs($viewer)
        ->get(route('customers.index', ['search' => 'acme', 'status' => 'active']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('customers/index')
            ->has('customers', 1)
            ->where('customers.0.name', 'Bruno Costa')
            ->where('filters', ['search' => 'acme', 'status' => 'active']),
        );
});

test('guests are redirected to the login', function () {
    $this->get(route('customers.index'))->assertRedirect(route('login'));
});

test('people open the detail and the edit form of a customer', function () {
    $viewer = User::factory()->create();
    $customer = Customer::factory()->create(['name' => 'Bruno Costa']);

    $this->actingAs($viewer)
        ->get(route('customers.show', $customer))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('customers/show')
            ->where('customer.id', $customer->id)
            ->where('customer.name', 'Bruno Costa')
            ->where('error', null),
        );

    $this->actingAs($viewer)
        ->get(route('customers.edit', $customer))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('customers/form')
            ->where('customer.id', $customer->id),
        );

    $this->actingAs($viewer)
        ->get(route('customers.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('customers/form')
            ->where('customer', null),
        );
});

test('a missing customer answers not found', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('customers.show', 999_999))
        ->assertNotFound();
});

test('people create, update and delete customers', function () {
    $viewer = User::factory()->create();

    $this->actingAs($viewer)
        ->post(route('customers.store'), [
            'name' => 'Diana Prado',
            'email' => 'diana@example.com',
            'company' => 'Umbrella',
            'status' => 'active',
        ])
        ->assertRedirect(route('customers.index'));

    $customer = Customer::query()->where('email', 'diana@example.com')->firstOrFail();
    expect($customer->status)->toBe(CustomerStatus::Active);

    $this->actingAs($viewer)
        ->put(route('customers.update', $customer), [
            'name' => 'Diana Prado',
            'email' => 'diana@example.com',
            'company' => 'Umbrella Corp',
            'status' => 'inactive',
        ])
        ->assertRedirect(route('customers.show', $customer));

    expect($customer->refresh())
        ->company->toBe('Umbrella Corp')
        ->status->toBe(CustomerStatus::Inactive);

    $this->actingAs($viewer)
        ->delete(route('customers.destroy', $customer))
        ->assertRedirect(route('customers.index'));

    $this->assertModelMissing($customer);
});

test('invalid input returns the errors by field', function () {
    $viewer = User::factory()->create();
    Customer::factory()->create(['email' => 'taken@example.com']);

    $this->actingAs($viewer)
        ->from(route('customers.create'))
        ->post(route('customers.store'), [
            'name' => '',
            'email' => 'taken@example.com',
            'company' => 'Acme',
            'status' => 'archived',
        ])
        ->assertRedirect(route('customers.create'))
        ->assertSessionHasErrors(['name', 'email', 'status']);

    expect(Customer::query()->count())->toBe(1);
});
