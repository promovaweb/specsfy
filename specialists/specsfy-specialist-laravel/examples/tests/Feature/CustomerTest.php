<?php

use App\Models\Customer;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

/*
 * Page tests of the Customers resource. The keys asserted here are the keys
 * of the mockup contract; `specsfy compare` checks the same thing against
 * the running server.
 */

test('the customer list renders the mockup page with its props', function () {
    $viewer = User::factory()->create();
    Customer::factory()->create(['name' => 'Bruno Costa']);
    Customer::factory()->inactive()->create(['name' => 'Ana Lima']);

    $this->actingAs($viewer)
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
            ->where('error', null));
});

test('the list filters by search and status', function () {
    $viewer = User::factory()->create();
    Customer::factory()->create(['name' => 'Bruno Costa', 'company' => 'Acme']);
    Customer::factory()->inactive()->create(['name' => 'Bruna Lopes', 'company' => 'Acme']);

    $this->actingAs($viewer)
        ->get(route('customers.index', ['search' => 'acme', 'status' => 'active']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('customers', 1)
            ->where('customers.0.name', 'Bruno Costa'));
});

test('store validates by field and redirects with 302 and the flash', function () {
    $viewer = User::factory()->create();

    $this->actingAs($viewer)
        ->from(route('customers.index'))
        ->post(route('customers.store'), ['name' => '', 'email' => 'nope', 'company' => 'Acme', 'status' => 'active'])
        ->assertRedirect(route('customers.index'))
        ->assertSessionHasErrors(['name', 'email']);

    $this->actingAs($viewer)
        ->post(route('customers.store'), ['name' => 'Diana Prado', 'email' => 'diana@example.com', 'company' => 'Umbrella', 'status' => 'active'])
        ->assertRedirect(route('customers.index'));

    $this->assertDatabaseHas('customers', ['email' => 'diana@example.com', 'status' => 'active']);
});

test('guests are sent to the login', function () {
    $this->get(route('customers.index'))->assertRedirect(route('login'));
});
