<?php

use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\Directory\TeamDirectoryController;
use App\Http\Controllers\Directory\UserDirectoryController;
use App\Http\Controllers\Teams\TeamInvitationController;
use App\Http\Middleware\EnsureTeamMembership;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::prefix('{current_team}')
    ->middleware(['auth', 'verified', EnsureTeamMembership::class])
    ->group(function () {
        Route::get('dashboard', DashboardController::class)->name('dashboard');
    });

Route::middleware(['auth'])->group(function () {
    Route::prefix('directory')->name('directory.')->group(function () {
        Route::get('users', [UserDirectoryController::class, 'index'])->name('users.index');
        Route::get('users/{user}', [UserDirectoryController::class, 'show'])->name('users.show');
        Route::get('teams', [TeamDirectoryController::class, 'index'])->name('teams.index');
        Route::get('teams/{team}', [TeamDirectoryController::class, 'show'])->name('teams.show');
    });

    Route::resource('customers', CustomerController::class);

    Route::get('invitations/{invitation}/accept', [TeamInvitationController::class, 'accept'])->name('invitations.accept');
    Route::delete('invitations/{invitation}', [TeamInvitationController::class, 'decline'])->name('invitations.decline');
});

require __DIR__.'/settings.php';
