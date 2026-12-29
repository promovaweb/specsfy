using System.Net;
using System.Net.Http.Json;
using App.Api.Features.Customers;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace App.Api.Tests;

public sealed class CustomerEndpointsTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task Customers_RequireTenantHeader_AndIsolateTenants()
    {
        using var client = factory.CreateClient();

        var unauth = await client.GetAsync("/api/customers");
        Assert.Equal(HttpStatusCode.Unauthorized, unauth.StatusCode);

        using var invalidRequest = new HttpRequestMessage(HttpMethod.Post, "/api/customers")
        {
            Content = JsonContent.Create(new CreateCustomerRequest("A", "invalid"))
        };
        invalidRequest.Headers.Add("X-Tenant-Id", "tenant-a");
        var invalidResponse = await client.SendAsync(invalidRequest);
        Assert.Equal(HttpStatusCode.BadRequest, invalidResponse.StatusCode);

        using var createRequest = new HttpRequestMessage(HttpMethod.Post, "/api/customers")
        {
            Content = JsonContent.Create(new CreateCustomerRequest("Ada Lovelace", "ADA@EXAMPLE.COM"))
        };
        createRequest.Headers.Add("X-Tenant-Id", "tenant-a");
        var createResponse = await client.SendAsync(createRequest);
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var created = await createResponse.Content.ReadFromJsonAsync<CustomerResponse>();
        Assert.NotNull(created);
        Assert.Equal("ada@example.com", created.Email);

        using var crossTenant = new HttpRequestMessage(HttpMethod.Get, $"/api/customers/{created.Id}");
        crossTenant.Headers.Add("X-Tenant-Id", "tenant-b");
        var forbiddenResponse = await client.SendAsync(crossTenant);
        Assert.Equal(HttpStatusCode.NotFound, forbiddenResponse.StatusCode);
    }
}
