from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, Header, HTTPException, status
from app.firebase.auth_deps import get_optional_user
from app.firebase.client import FirebaseNotConfiguredError
from app.schemas.order import OrderCreate
from app.services import store_service

router = APIRouter(prefix="/orders", tags=["Orders"])


def _resolve_customer_id(
    user: Optional[Dict[str, Any]], x_shopora_session: Optional[str]
) -> str:
    if user and user.get("uid"):
        return user["uid"]
    if x_shopora_session and x_shopora_session.strip():
        return f"guest:{x_shopora_session.strip()}"
    return "guest:default"


@router.post("", status_code=status.HTTP_201_CREATED)
def place_order(
    payload: OrderCreate,
    user: Optional[Dict[str, Any]] = Depends(get_optional_user),
    x_shopora_session: Optional[str] = Header(default=None),
):
    customer_id = _resolve_customer_id(user, x_shopora_session)
    customer_name = (
        (user.get("name") if user else None)
        or payload.shipping_address.full_name
        or "Guest Shopper"
    )
    customer_email = (user.get("email") if user else None) or ""

    try:
        order = store_service.create_order(
            user_id=customer_id,
            user_email=customer_email,
            user_name=customer_name,
            items=[item.model_dump() for item in payload.items],
            shipping_address=payload.shipping_address.model_dump(),
            payment_method=payload.payment_method,
            payment_reference=payload.payment_reference,
        )
        return {"order": order}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("")
def get_my_orders(
    user: Optional[Dict[str, Any]] = Depends(get_optional_user),
    x_shopora_session: Optional[str] = Header(default=None),
):
    customer_id = _resolve_customer_id(user, x_shopora_session)
    try:
        orders = store_service.list_orders_for_user(customer_id)
        return {"orders": orders, "count": len(orders)}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/{order_id}")
def get_order_detail(
    order_id: str,
    user: Optional[Dict[str, Any]] = Depends(get_optional_user),
    x_shopora_session: Optional[str] = Header(default=None),
):
    customer_id = _resolve_customer_id(user, x_shopora_session)
    try:
        order = store_service.get_order_by_id(order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")
        if order.get("user_id") != customer_id and (not user or user.get("role") != "admin"):
            raise HTTPException(status_code=403, detail="Not authorized to view this order.")
        return {"order": order}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
