use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("widgets", |table| {
            table.id();
            table.string("name");
        })
        .await
}
