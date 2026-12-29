use std::collections::BTreeMap;
use std::sync::{Arc, RwLock};

use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use thiserror::Error;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Customer {
    pub id: i64,
    #[serde(skip_serializing)]
    pub account_id: i64,
    pub name: String,
    pub email: String,
    pub status: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateCustomerInput {
    pub name: String,
    pub email: String,
}

#[derive(Debug, Serialize)]
struct CustomersResponse {
    customers: Vec<Customer>,
}

#[derive(Debug, Error)]
pub enum AppError {
    #[error("authentication required")]
    Unauthorized,
    #[error("validation failed")]
    Validation(BTreeMap<String, String>),
    #[error("email already exists")]
    Conflict,
    #[error("internal server error")]
    Internal,
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        match self {
            AppError::Unauthorized => (
                StatusCode::UNAUTHORIZED,
                Json(serde_json::json!({ "error": "authentication required" })),
            )
                .into_response(),
            AppError::Validation(fields) => (
                StatusCode::UNPROCESSABLE_ENTITY,
                Json(serde_json::json!({ "error": "validation failed", "fields": fields })),
            )
                .into_response(),
            AppError::Conflict => (
                StatusCode::CONFLICT,
                Json(serde_json::json!({ "error": "email already exists" })),
            )
                .into_response(),
            AppError::Internal => (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({ "error": "internal server error" })),
            )
                .into_response(),
        }
    }
}

#[derive(Default)]
struct StoreInner {
    seq: i64,
    items: Vec<Customer>,
}

#[derive(Clone, Default)]
pub struct AppState {
    store: Arc<RwLock<StoreInner>>,
}

pub fn build_router(state: AppState) -> Router {
    Router::new()
        .route("/api/customers", get(list_customers).post(create_customer))
        .with_state(state)
}

fn require_account_id(headers: &HeaderMap) -> Result<i64, AppError> {
    headers
        .get("x-account-id")
        .and_then(|value| value.to_str().ok())
        .and_then(|raw| raw.parse::<i64>().ok())
        .filter(|id| *id > 0)
        .ok_or(AppError::Unauthorized)
}

async fn list_customers(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<CustomersResponse>, AppError> {
    let account_id = require_account_id(&headers)?;
    let guard = state.store.read().map_err(|_| AppError::Internal)?;
    let customers = guard
        .items
        .iter()
        .filter(|item| item.account_id == account_id)
        .cloned()
        .collect();
    Ok(Json(CustomersResponse { customers }))
}

async fn create_customer(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(input): Json<CreateCustomerInput>,
) -> Result<(StatusCode, Json<Customer>), AppError> {
    let account_id = require_account_id(&headers)?;

    let name = input.name.trim().to_string();
    let email = input.email.trim().to_lowercase();
    let mut fields = BTreeMap::new();
    if name.is_empty() {
        fields.insert("name".into(), "required".into());
    }
    if !email.contains('@') {
        fields.insert("email".into(), "must be a valid email".into());
    }
    if !fields.is_empty() {
        return Err(AppError::Validation(fields));
    }

    let mut guard = state.store.write().map_err(|_| AppError::Internal)?;
    if guard
        .items
        .iter()
        .any(|item| item.account_id == account_id && item.email == email)
    {
        return Err(AppError::Conflict);
    }

    guard.seq += 1;
    let customer = Customer {
        id: guard.seq,
        account_id,
        name,
        email,
        status: "active".into(),
    };
    guard.items.push(customer.clone());
    Ok((StatusCode::CREATED, Json(customer)))
}
