package com.app.customers;

import com.app.customers.CustomerDtos.CreateCustomerRequest;
import com.app.customers.CustomerDtos.CustomerResponse;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private record CustomerRecord(UUID id, String tenantId, String name, String email) {}

    private final Map<UUID, CustomerRecord> store = new ConcurrentHashMap<>();

    @GetMapping
    public List<CustomerResponse> list(
            @RequestHeader(name = "X-Tenant-Id", required = false) String tenantId) {
        String tenant = requireTenant(tenantId);
        return store.values().stream()
                .filter(item -> item.tenantId().equals(tenant))
                .map(item -> new CustomerResponse(item.id(), item.name(), item.email()))
                .toList();
    }

    @PostMapping
    public ResponseEntity<CustomerResponse> create(
            @RequestHeader(name = "X-Tenant-Id", required = false) String tenantId,
            @Valid @RequestBody CreateCustomerRequest request) {
        String tenant = requireTenant(tenantId);
        UUID id = UUID.randomUUID();
        CustomerRecord record = new CustomerRecord(
                id,
                tenant,
                request.name().trim(),
                request.email().trim().toLowerCase());
        store.put(id, record);

        CustomerResponse body = new CustomerResponse(record.id(), record.name(), record.email());
        return ResponseEntity.created(URI.create("/api/customers/" + id)).body(body);
    }

    @GetMapping("/{id}")
    public CustomerResponse findOne(
            @RequestHeader(name = "X-Tenant-Id", required = false) String tenantId,
            @PathVariable UUID id) {
        String tenant = requireTenant(tenantId);
        CustomerRecord record = store.get(id);
        if (record == null || !record.tenantId().equals(tenant)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found");
        }
        return new CustomerResponse(record.id(), record.name(), record.email());
    }

    private String requireTenant(String tenantId) {
        if (tenantId == null || tenantId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return tenantId.trim();
    }
}
