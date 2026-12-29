package com.app.customers;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public final class CustomerDtos {
    private CustomerDtos() {}

    public record CreateCustomerRequest(
            @NotBlank @Size(min = 2, max = 120) String name,
            @NotBlank @Email String email) {}

    public record CustomerResponse(UUID id, String name, String email) {}
}
