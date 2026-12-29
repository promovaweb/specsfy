# frozen_string_literal: true

class CreateCustomers < ActiveRecord::Migration[8.0]
  def change
    create_table :customers do |t|
      t.references :account, null: false, foreign_key: true
      t.string :name, null: false
      t.string :email, null: false
      t.string :status, null: false, default: "active"

      t.timestamps
    end

    add_index :customers, [:account_id, :email], unique: true
  end
end
