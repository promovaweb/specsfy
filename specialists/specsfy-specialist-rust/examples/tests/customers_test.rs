use axum::body::Body;
use axum::http::{Request, StatusCode};
use http_body_util::BodyExt;
use specsfy_rust_customers_example::{AppState, build_router};
use tower::ServiceExt;

#[tokio::test]
async fn rejects_unauthenticated_request() {
    let app = build_router(AppState::default());
    let response = app
        .oneshot(
            Request::builder()
                .uri("/api/customers")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();

    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn creates_customer_and_isolates_accounts() {
    let app = build_router(AppState::default());

    let create_res = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/customers")
                .header("content-type", "application/json")
                .header("x-account-id", "10")
                .body(Body::from(r#"{"name":"Ada","email":"ADA@EXAMPLE.COM"}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(create_res.status(), StatusCode::CREATED);

    let list_other = app
        .oneshot(
            Request::builder()
                .uri("/api/customers")
                .header("x-account-id", "99")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(list_other.status(), StatusCode::OK);
    let body = list_other.into_body().collect().await.unwrap().to_bytes();
    let parsed: serde_json::Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(parsed["customers"].as_array().unwrap().len(), 0);
}
