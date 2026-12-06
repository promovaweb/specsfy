//! Page tests of the Customers resource. `src/testing.rs` must call
//! `.refresh_database()`: each test runs on a numbered copy of the database
//! and rolls back. Without it the test writes to DATABASE_URL, and
//! `specsfy gate database` answers PENDING.
use laravel::testing::prelude::*;

use app::models::{Customer, User};

#[laravel::test]
async fn the_customer_list_renders_the_mockup_props(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    Customer::factory().inactive().create().await?;
    Customer::factory().count(2).create().await?;

    app.get("/customers")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("customers/index")
        .has_count("customers", 3)
        .has("customers.0.createdAt")
        .equals("filters.status", "all")
        .equals("filters.search", "");

    Ok(())
}

#[laravel::test]
async fn store_validates_and_redirects(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/customers")
        .acting_as(&user)
        .form([
            ("name", ""),
            ("email", "nope"),
            ("company", "Acme"),
            ("status", "active"),
        ])
        .await
        .assert_invalid(&["name", "email"]);

    app.post("/customers")
        .acting_as(&user)
        .form([
            ("name", "Diana Prado"),
            ("email", "diana@example.com"),
            ("company", "Umbrella"),
            ("status", "active"),
        ])
        .await
        .assert_redirect_to("/customers");

    app.assert_database_has(
        "customers",
        json!({ "email": "diana@example.com", "status": "active" }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn guests_are_sent_to_the_login(app: Application) {
    app.get("/customers").await.assert_redirect_to("/login");
}
