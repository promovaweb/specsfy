//! Server of the Customers resource. It renders the same page
//! (`customers/index`) with the same prop keys and types that
//! `mockup/data/customers.ts` delivered. Check with `specsfy backend contract`
//! before writing it and with `specsfy compare` after.
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::{Customer, CustomerStatus};

/// Query string of the list. Invalid values fall back to `None`, so a stale
/// `?status=deleted` lists everyone instead of failing the page.
#[laravel::query]
pub struct Filters {
    #[validate(max_length(100))]
    search: Option<String>,
    status: Option<CustomerStatus>,
}

/// Body of `POST /customers`: the fields of the mockup form. `fills` limits
/// the columns a request may write.
#[laravel::input(fills = Customer)]
#[validate(authenticated)]
pub struct StoreCustomer {
    #[validate(required, max_length(255))]
    name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(Customer::email))]
    email: String,
    #[validate(required, max_length(255))]
    company: String,
    status: CustomerStatus,
}

/// Lists customers with the search and status filters of the mockup.
pub async fn index(Query(filters): Query<Filters>) -> laravel::Result<Page> {
    let search = filters
        .search
        .as_deref()
        .map(str::trim)
        .unwrap_or_default()
        .to_owned();

    let customers = Customer::query()
        .filter((!search.is_empty()).then(|| {
            Customer::name.contains(&search)
                | Customer::email.contains(&search)
                | Customer::company.contains(&search)
        }))
        .filter(filters.status.map(|status| Customer::status.eq(status)))
        .order_by(Customer::name)
        .order_by(Customer::id)
        .get()
        .await?;

    let status = match filters.status {
        Some(CustomerStatus::Active) => "active",
        Some(CustomerStatus::Inactive) => "inactive",
        None => "all",
    };

    Ok(inertia::render(
        "customers/index",
        props! {
            customers,
            filters => json!({ "search": search, "status": status }),
            error => None::<String>,
        },
    ))
}

/// Creates the customer and redirects with the flash the mockup declared.
pub async fn store(Valid(form): Valid<StoreCustomer>) -> laravel::Result<Redirect> {
    create!(Customer { ..form }).await?;

    inertia::flash("success", "Customer created.")?;

    Ok(redirect!(index))
}
