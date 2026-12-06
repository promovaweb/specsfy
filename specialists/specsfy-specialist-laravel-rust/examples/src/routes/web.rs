//! Paths of `mockup/routes.json` (`GET /customers` and the `POST /customers`
//! action), now answered by the server.
use laravel::auth::Authenticate;
use laravel::prelude::*;
use laravel::routing::resource;

use crate::http::handlers::customers;

pub fn routes(route: &mut Router) {
    route.middleware(Authenticate).group(|route| {
        resource!(customers::{index, store});
    });
}
