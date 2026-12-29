# frozen_string_literal: true

class Customer < ApplicationRecord
  STATUSES = %w[active archived].freeze

  belongs_to :account

  normalizes :email, with: ->(value) { value.strip.downcase }

  validates :name, presence: true, length: { maximum: 120 }
  validates :email, presence: true,
                    format: { with: URI::MailTo::EMAIL_REGEXP },
                    uniqueness: { scope: :account_id }
  validates :status, inclusion: { in: STATUSES }

  scope :ordered, -> { order(created_at: :desc, id: :desc) }

  def as_inertia_props
    {
      id: id,
      name: name,
      email: email,
      status: status
    }
  end
end
