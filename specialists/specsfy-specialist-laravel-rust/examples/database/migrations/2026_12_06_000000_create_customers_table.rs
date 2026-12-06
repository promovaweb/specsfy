// Table of the Customers resource. `laravel::db::migrations!("database/migrations")`
// embeds this file in the binary.
use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("customers", |table| {
            table.id();
            table.string("name");
            table.string("email").unique();
            table.string("company");
            table.string("status").default("active").index();
            table.timestamps();
        })
        .await
}
