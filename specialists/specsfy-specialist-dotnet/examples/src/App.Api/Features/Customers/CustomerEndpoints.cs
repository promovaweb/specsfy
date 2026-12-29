using System.Collections.Concurrent;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http.HttpResults;

namespace App.Api.Features.Customers;

public sealed record CreateCustomerRequest(string Name, string Email);

public sealed record CustomerResponse(Guid Id, string Name, string Email);

public sealed record CustomerRecord(Guid Id, string TenantId, string Name, string Email);

public sealed class CustomerStore
{
    private readonly ConcurrentBag<CustomerRecord> _records = [];

    public IReadOnlyList<CustomerResponse> ListByTenant(string tenantId) =>
        _records
            .Where(item => item.TenantId == tenantId)
            .Select(item => new CustomerResponse(item.Id, item.Name, item.Email))
            .ToList();

    public CustomerResponse Create(string tenantId, CreateCustomerRequest request)
    {
        var record = new CustomerRecord(
            Guid.NewGuid(),
            tenantId,
            request.Name.Trim(),
            request.Email.Trim().ToLowerInvariant());

        _records.Add(record);
        return new CustomerResponse(record.Id, record.Name, record.Email);
    }

    public CustomerResponse? FindOne(string tenantId, Guid id) =>
        _records
            .Where(item => item.Id == id && item.TenantId == tenantId)
            .Select(item => new CustomerResponse(item.Id, item.Name, item.Email))
            .FirstOrDefault();
}

public static class CustomerEndpoints
{
    public static RouteGroupBuilder MapCustomerEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/customers").WithTags("Customers");

        group.MapGet("/", List);
        group.MapPost("/", Create);
        group.MapGet("/{id:guid}", GetById);

        return group;
    }

    private static Results<Ok<IReadOnlyList<CustomerResponse>>, UnauthorizedHttpResult> List(
        HttpRequest httpRequest,
        CustomerStore store)
    {
        if (!TryGetTenantId(httpRequest, out var tenantId))
        {
            return TypedResults.Unauthorized();
        }

        return TypedResults.Ok(store.ListByTenant(tenantId));
    }

    private static Results<Created<CustomerResponse>, ValidationProblem, UnauthorizedHttpResult> Create(
        HttpRequest httpRequest,
        CreateCustomerRequest request,
        CustomerStore store)
    {
        if (!TryGetTenantId(httpRequest, out var tenantId))
        {
            return TypedResults.Unauthorized();
        }

        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Trim().Length < 2)
        {
            errors["name"] = ["Name must have at least 2 characters."];
        }

        var emailValidator = new EmailAddressAttribute();
        if (string.IsNullOrWhiteSpace(request.Email) || !emailValidator.IsValid(request.Email))
        {
            errors["email"] = ["Enter a valid email address."];
        }

        if (errors.Count > 0)
        {
            return TypedResults.ValidationProblem(errors);
        }

        var created = store.Create(tenantId, request);
        return TypedResults.Created($"/api/customers/{created.Id}", created);
    }

    private static Results<Ok<CustomerResponse>, NotFound, UnauthorizedHttpResult> GetById(
        HttpRequest httpRequest,
        Guid id,
        CustomerStore store)
    {
        if (!TryGetTenantId(httpRequest, out var tenantId))
        {
            return TypedResults.Unauthorized();
        }

        var customer = store.FindOne(tenantId, id);
        return customer is null ? TypedResults.NotFound() : TypedResults.Ok(customer);
    }

    private static bool TryGetTenantId(HttpRequest httpRequest, out string tenantId)
    {
        if (httpRequest.Headers.TryGetValue("X-Tenant-Id", out var values) &&
            !string.IsNullOrWhiteSpace(values.ToString()))
        {
            tenantId = values.ToString().Trim();
            return true;
        }

        tenantId = string.Empty;
        return false;
    }
}
