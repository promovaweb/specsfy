<?php

namespace App\Enums;

/**
 * Situação comercial de um cliente.
 */
enum CustomerStatus: string
{
    case Active = 'active';
    case Inactive = 'inactive';
}
