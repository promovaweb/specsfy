<?php

use App\Http\Controllers\CustomerController;
use Illuminate\Support\Facades\Route;

/*
 * Customers routes: the paths of `mockup/routes.json` (`GET /customers` and
 * the `POST /customers` action), now answered by the server.
 */
Route::middleware(['auth'])->group(function () {
    Route::resource('customers', CustomerController::class)->only(['index', 'store']);
});
