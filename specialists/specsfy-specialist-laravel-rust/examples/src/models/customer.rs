//! Customer model. `rename_all = "camelCase"` makes the props match the
//! mockup contract (`createdAt`, not `created_at`).
use laravel::model::{Faker, IntoCreate, create, factory, model};
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

/// Commercial status, stored by its Serde name (`"active"`, `"inactive"`).
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum CustomerStatus {
    Active,
    Inactive,
}

#[model]
#[serde(rename_all = "camelCase")]
pub struct Customer {
    pub id: i64,
    pub name: String,
    pub email: String,
    pub company: String,
    #[default]
    pub status: CustomerStatus,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

/// Builds customers for the tests, like the Faker module of the mockup.
#[factory(Customer)]
pub struct CustomerFactory;

impl CustomerFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Customer> {
        create!(Customer {
            name: fake.name(),
            email: fake.unique().email(),
            company: fake.company(),
            status: CustomerStatus::Active,
        })
    }

    pub fn inactive(self) -> Self {
        self.state(|customer, _| customer.status(CustomerStatus::Inactive))
    }
}
