# frozen_string_literal: true

class CustomersController < ApplicationController
  before_action :require_authentication
  before_action :set_customer, only: %i[update destroy]

  def index
    customers = Current.user.account.customers.ordered.limit(50)

    render inertia: "customers/Index", props: {
      customers: customers.map(&:as_inertia_props)
    }
  end

  def create
    customer = Current.user.account.customers.new(customer_params)

    if customer.save
      redirect_to customers_path, notice: "Cliente criado com sucesso."
    else
      redirect_to customers_path, inertia: { errors: customer.errors.to_hash }
    end
  end

  def update
    if @customer.update(customer_params)
      redirect_to customers_path, status: :see_other, notice: "Cliente atualizado."
    else
      redirect_to customers_path, status: :see_other, inertia: { errors: @customer.errors.to_hash }
    end
  end

  def destroy
    @customer.destroy!
    redirect_to customers_path, status: :see_other, notice: "Cliente removido."
  end

  private

  def set_customer
    @customer = Current.user.account.customers.find(params[:id])
  end

  def customer_params
    params.expect(customer: %i[name email status])
  end
end
