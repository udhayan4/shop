import time
import uuid
from typing import Any, Dict, Optional
from fastapi import APIRouter, File, HTTPException, UploadFile, status
from app.firebase.client import FirebaseNotConfiguredError, get_storage_bucket
from app.firebase.seed import seed_firestore
from app.schemas.admin import AdminConversationReply, StoreSettingsUpdate
from app.schemas.order import OrderStatusUpdate
from app.schemas.product import ProductCreate, ProductUpdate
from app.schemas.support import SupportTicketUpdate
from app.services import store_service

router = APIRouter(prefix="/admin", tags=["Admin"])

_OVERVIEW_CACHE: Optional[Dict[str, Any]] = None
_OVERVIEW_CACHE_TS: float = 0.0


@router.post("/seed")
def admin_seed_data():
    try:
        seed_firestore()
        return {"seeded": True}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/overview")
def admin_overview():
    global _OVERVIEW_CACHE, _OVERVIEW_CACHE_TS
    now = time.monotonic()
    if _OVERVIEW_CACHE is not None and (now - _OVERVIEW_CACHE_TS) < 20.0:
        return _OVERVIEW_CACHE

    try:
        products = store_service.list_products(limit=500)
        orders = store_service.list_all_orders()
        customers = store_service.list_customers()
        tickets = store_service.list_support_tickets()
        conversations = store_service.list_conversations()

        total_revenue = sum(float(o.get("total_amount", 0)) for o in orders)
        escalated_count = sum(1 for c in conversations if c.get("escalated"))
        open_tickets = sum(1 for t in tickets if t.get("status") in ("open", "in_progress"))
        low_stock = sum(1 for p in products if int(p.get("stock", 0)) <= 5)

        result = {
            "stats": {
                "total_products": len(products),
                "total_orders": len(orders),
                "total_customers": len(customers),
                "total_revenue": round(total_revenue, 2),
                "open_tickets": open_tickets,
                "escalated_conversations": escalated_count,
                "low_stock_products": low_stock,
            },
            "recent_orders": orders[:5],
            "recent_tickets": tickets[:5],
        }
        _OVERVIEW_CACHE = result
        _OVERVIEW_CACHE_TS = now
        return result
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/products", status_code=status.HTTP_201_CREATED)
def admin_create_product(payload: ProductCreate):
    try:
        return {"product": store_service.create_product(payload.model_dump())}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.put("/products/{product_id}")
def admin_update_product(product_id: str, payload: ProductUpdate):
    try:
        updated = store_service.update_product(product_id, payload.model_dump())
        if not updated:
            raise HTTPException(status_code=404, detail="Product not found.")
        return {"product": updated}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.delete("/products/{product_id}")
def admin_delete_product(product_id: str):
    try:
        deleted = store_service.delete_product(product_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="Product not found.")
        return {"deleted": True, "product_id": product_id}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/products/upload-image")
async def admin_upload_product_image(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image files are allowed.")

    try:
        bucket = get_storage_bucket()
        ext = (file.filename or "image.png").split(".")[-1].lower()
        blob_name = f"products/{uuid.uuid4().hex}.{ext}"
        blob = bucket.blob(blob_name)
        contents = await file.read()
        blob.upload_from_string(contents, content_type=file.content_type)
        blob.make_public()
        return {"image_url": blob.public_url}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/orders")
def admin_list_orders():
    try:
        return {"orders": store_service.list_all_orders()}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.patch("/orders/{order_id}")
def admin_update_order(order_id: str, payload: OrderStatusUpdate):
    try:
        order = store_service.update_order_status(order_id, payload.status, payload.tracking_note)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")
        return {"order": order}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/customers")
def admin_list_customers():
    try:
        return {"customers": store_service.list_customers()}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/conversations")
def admin_list_conversations():
    try:
        return {"conversations": store_service.list_conversations()}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/conversations/{conversation_id}/messages")
def admin_conversation_messages(conversation_id: str):
    try:
        return {"messages": store_service.list_messages(conversation_id)}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/conversations/{conversation_id}/reply")
def admin_reply_conversation(conversation_id: str, payload: AdminConversationReply):
    try:
        msg = store_service.add_admin_message(
            conversation_id=conversation_id,
            admin_name="Shopora Support",
            message=payload.message,
        )
        if not msg:
            raise HTTPException(status_code=404, detail="Conversation not found.")
        return {"message": msg}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/support/tickets")
def admin_list_tickets():
    try:
        return {"tickets": store_service.list_support_tickets()}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.patch("/support/tickets/{ticket_id}")
def admin_update_ticket(ticket_id: str, payload: SupportTicketUpdate):
    try:
        ticket = store_service.update_support_ticket(ticket_id, payload.status, payload.admin_reply)
        if not ticket:
            raise HTTPException(status_code=404, detail="Support ticket not found.")
        return {"ticket": ticket}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.put("/settings")
def admin_update_settings(payload: StoreSettingsUpdate):
    try:
        updated = store_service.update_store_settings(payload.model_dump())
        return {"settings": updated}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
