# frozen_string_literal: true

require "test_helper"

class CustomersControllerTest < ActionDispatch::IntegrationTest
  setup do
    @account = accounts(:acme)
    @other_account = accounts(:beta)
    @user = users(:alice)
    @customer = customers(:acme_first)
    @other_customer = customers(:beta_first)
  end

  test "redirects unauthenticated request" do
    get customers_path
    assert_redirected_to new_session_path
  end

  test "lists customers scoped to current account" do
    sign_in_as(@user)

    get customers_path
    assert_response :success
    assert_inertia_component "customers/Index"
    emails = inertia.props[:customers].map { |item| item[:email] }
    assert_includes emails, @customer.email
    assert_not_includes emails, @other_customer.email
  end

  test "creates customer with valid strong params" do
    sign_in_as(@user)

    assert_difference -> { @account.customers.count }, 1 do
      post customers_path, params: {
        customer: { name: "Ada Lovelace", email: "ADA@EXAMPLE.COM", status: "active" }
      }
    end

    assert_redirected_to customers_path
    assert_equal "ada@example.com", @account.customers.order(:id).last.email
  end

  test "returns validation errors on invalid payload" do
    sign_in_as(@user)

    assert_no_difference -> { Customer.count } do
      post customers_path, params: { customer: { name: "", email: "invalid" } }
    end

    assert_redirected_to customers_path
    assert_includes inertia.props[:errors].keys.map(&:to_s), "email"
  end

  test "returns 404 when updating customer from another account" do
    sign_in_as(@user)

    patch customer_path(@other_customer), params: { customer: { name: "Blocked" } }
    assert_response :not_found
  end
end
