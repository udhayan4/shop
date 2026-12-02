import logging
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import uuid

from app.firebase.client import get_firestore_db

logger = logging.getLogger("shopora.store")

_PRODUCTS_CACHE: Optional[List[Dict[str, Any]]] = None
_PRODUCTS_CACHE_TS: float = 0.0
_PRODUCTS_CACHE_TTL: float = 60.0


def invalidate_products_cache() -> None:
    global _PRODUCTS_CACHE, _PRODUCTS_CACHE_TS
    _PRODUCTS_CACHE = None
    _PRODUCTS_CACHE_TS = 0.0

DEFAULT_STORE_SETTINGS: Dict[str, Any] = {
    "store_name": "Shopora",
    "support_email": "support@shopora.ai",
    "return_window_days": 14,
    "return_policy": (
        "Most unused items in original packaging can be returned within 14 days of delivery. "
        "Electronics must include all original accessories."
    ),
    "refund_policy": (
        "Refunds are processed to your original payment method within 5-7 business days "
        "after the returned item is inspected."
    ),
    "shipping_policy": (
        "Standard delivery takes 3-5 business days across India. "
        "Orders above ₹999 qualify for free shipping."
    ),
}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _serialize_doc(doc) -> Dict[str, Any]:
    data = doc.to_dict() or {}
    data["id"] = doc.id
    return data


# ---------------- Products ----------------

def _get_all_products_cached() -> List[Dict[str, Any]]:
    global _PRODUCTS_CACHE, _PRODUCTS_CACHE_TS
    now = time.monotonic()
    if _PRODUCTS_CACHE is not None and (now - _PRODUCTS_CACHE_TS) < _PRODUCTS_CACHE_TTL:
        return _PRODUCTS_CACHE

    db = get_firestore_db()
    docs = db.collection("products").stream()
    all_items: List[Dict[str, Any]] = []
    for doc in docs:
        item = _serialize_doc(doc)
        item["in_stock"] = int(item.get("stock", 0)) > 0
        all_items.append(item)

    all_items.sort(key=lambda x: (not x.get("featured", False), x.get("name", "")))
    _PRODUCTS_CACHE = all_items
    _PRODUCTS_CACHE_TS = now
    return all_items


def list_products(
    query: Optional[str] = None,
    category: Optional[str] = None,
    max_price: Optional[float] = None,
    min_price: Optional[float] = None,
    featured_only: bool = False,
    limit: int = 50,
) -> List[Dict[str, Any]]:
    all_items = _get_all_products_cached()
    results: List[Dict[str, Any]] = []

    q_lower = (query or "").strip().lower()
    cat_lower = (category or "").strip().lower()

    for item in all_items:
        if featured_only and not item.get("featured", False):
            continue
        if cat_lower and cat_lower != "all" and item.get("category", "").lower() != cat_lower:
            continue
        price = float(item.get("price", 0))
        if max_price is not None and price > max_price:
            continue
        if min_price is not None and price < min_price:
            continue
        if q_lower:
            haystack = " ".join(
                [
                    str(item.get("name", "")),
                    str(item.get("description", "")),
                    str(item.get("category", "")),
                ]
            ).lower()
            if not all(token in haystack for token in q_lower.split()):
                continue

        results.append(item)

    return results[:limit]


def get_product(product_id: str) -> Optional[Dict[str, Any]]:
    if _PRODUCTS_CACHE is not None and (time.monotonic() - _PRODUCTS_CACHE_TS) < _PRODUCTS_CACHE_TTL:
        for item in _PRODUCTS_CACHE:
            if item.get("id") == product_id:
                return item
    db = get_firestore_db()
    doc = db.collection("products").document(product_id).get()
    if not doc.exists:
        return None
    item = _serialize_doc(doc)
    item["in_stock"] = int(item.get("stock", 0)) > 0
    return item


def create_product(data: Dict[str, Any]) -> Dict[str, Any]:
    db = get_firestore_db()
    now = _now_iso()
    payload = {
        **data,
        "in_stock": int(data.get("stock", 0)) > 0,
        "created_at": now,
        "updated_at": now,
    }
    doc_ref = db.collection("products").document()
    doc_ref.set(payload)
    payload["id"] = doc_ref.id
    invalidate_products_cache()
    return payload


def update_product(product_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    db = get_firestore_db()
    doc_ref = db.collection("products").document(product_id)
    doc = doc_ref.get()
    if not doc.exists:
        return None

    clean_updates = {k: v for k, v in updates.items() if v is not None}
    if "stock" in clean_updates:
        clean_updates["in_stock"] = int(clean_updates["stock"]) > 0
    clean_updates["updated_at"] = _now_iso()

    doc_ref.update(clean_updates)
    invalidate_products_cache()
    updated = _serialize_doc(doc_ref.get())
    updated["in_stock"] = int(updated.get("stock", 0)) > 0
    return updated


def delete_product(product_id: str) -> bool:
    db = get_firestore_db()
    doc_ref = db.collection("products").document(product_id)
    if not doc_ref.get().exists:
        return False
    doc_ref.delete()
    invalidate_products_cache()
    return True


# ---------------- Orders ----------------

def create_order(
    user_id: str,
    user_email: str,
    user_name: str,
    items: List[Dict[str, Any]],
    shipping_address: Dict[str, Any],
    payment_method: str = "UPI",
    payment_reference: Optional[str] = None,
) -> Dict[str, Any]:
    db = get_firestore_db()
    order_items: List[Dict[str, Any]] = []
    total_amount = 0.0

    product_refs = []
    for req_item in items:
        pid = req_item["product_id"]
        qty = int(req_item["quantity"])
        ref = db.collection("products").document(pid)
        snap = ref.get()
        if not snap.exists:
            raise ValueError(f"Product {pid} not found.")
        pdata = snap.to_dict() or {}
        stock = int(pdata.get("stock", 0))
        if stock < qty:
            raise ValueError(
                f"Insufficient stock for {pdata.get('name', pid)}. Available: {stock}."
            )
        price = float(pdata.get("price", 0))
        line_total = round(price * qty, 2)
        total_amount += line_total
        order_items.append(
            {
                "product_id": pid,
                "name": pdata.get("name", ""),
                "price": price,
                "quantity": qty,
                "image_url": pdata.get("image_url", ""),
                "line_total": line_total,
            }
        )
        product_refs.append((ref, stock - qty))

    now = _now_iso()
    for ref, new_stock in product_refs:
        ref.update({"stock": new_stock, "in_stock": new_stock > 0, "updated_at": now})
    invalidate_products_cache()

    order_number = f"SHP-{uuid.uuid4().hex[:8].upper()}"
    payment_status = "Pay on Delivery" if payment_method == "COD" else "Paid"
    order_payload = {
        "order_number": order_number,
        "user_id": user_id,
        "customer_email": user_email,
        "customer_name": user_name,
        "items": order_items,
        "total_amount": round(total_amount, 2),
        "shipping_address": shipping_address,
        "payment_method": payment_method,
        "payment_status": payment_status,
        "payment_reference": payment_reference or "",
        "status": "Processing",
        "tracking_note": "Order placed and confirmed.",
        "created_at": now,
        "updated_at": now,
    }
    doc_ref = db.collection("orders").document(order_number)
    doc_ref.set(order_payload)
    order_payload["id"] = order_number
    return order_payload


def list_orders_for_user(user_id: str) -> List[Dict[str, Any]]:
    db = get_firestore_db()
    docs = db.collection("orders").where("user_id", "==", user_id).stream()
    orders = [_serialize_doc(d) for d in docs]
    orders.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return orders


def list_all_orders() -> List[Dict[str, Any]]:
    db = get_firestore_db()
    docs = db.collection("orders").stream()
    orders = [_serialize_doc(d) for d in docs]
    orders.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return orders


def get_order_by_id(order_id: str) -> Optional[Dict[str, Any]]:
    db = get_firestore_db()
    doc = db.collection("orders").document(order_id).get()
    if doc.exists:
        return _serialize_doc(doc)
    matches = list(db.collection("orders").where("order_number", "==", order_id).limit(1).stream())
    if matches:
        return _serialize_doc(matches[0])
    return None


def update_order_status(
    order_id: str, status: str, tracking_note: Optional[str] = None
) -> Optional[Dict[str, Any]]:
    db = get_firestore_db()
    doc_ref = db.collection("orders").document(order_id)
    if not doc_ref.get().exists:
        return None
    updates: Dict[str, Any] = {"status": status, "updated_at": _now_iso()}
    if tracking_note is not None:
        updates["tracking_note"] = tracking_note
    doc_ref.update(updates)
    return _serialize_doc(doc_ref.get())


# ---------------- Store Settings ----------------

def get_store_settings() -> Dict[str, Any]:
    db = get_firestore_db()
    doc = db.collection("store_settings").document("general").get()
    if not doc.exists:
        return dict(DEFAULT_STORE_SETTINGS)
    merged = dict(DEFAULT_STORE_SETTINGS)
    merged.update(doc.to_dict() or {})
    return merged


def update_store_settings(updates: Dict[str, Any]) -> Dict[str, Any]:
    db = get_firestore_db()
    doc_ref = db.collection("store_settings").document("general")
    current = get_store_settings()
    clean = {k: v for k, v in updates.items() if v is not None}
    current.update(clean)
    current["updated_at"] = _now_iso()
    doc_ref.set(current, merge=True)
    return current


# ---------------- Support Tickets ----------------

def create_support_ticket(
    user_id: Optional[str],
    user_email: Optional[str],
    subject: str,
    description: str,
    order_id: Optional[str] = None,
    priority: str = "normal",
    escalated: bool = False,
) -> Dict[str, Any]:
    db = get_firestore_db()
    now = _now_iso()
    ticket_id = f"TKT-{uuid.uuid4().hex[:8].upper()}"
    payload = {
        "ticket_id": ticket_id,
        "user_id": user_id or "guest",
        "user_email": user_email or "",
        "subject": subject,
        "description": description,
        "order_id": order_id,
        "priority": priority,
        "escalated": escalated,
        "status": "open",
        "admin_reply": "",
        "created_at": now,
        "updated_at": now,
    }
    db.collection("support_tickets").document(ticket_id).set(payload)
    payload["id"] = ticket_id
    return payload


def list_support_tickets(user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    db = get_firestore_db()
    col = db.collection("support_tickets")
    docs = col.where("user_id", "==", user_id).stream() if user_id else col.stream()
    tickets = [_serialize_doc(d) for d in docs]
    tickets.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return tickets


def update_support_ticket(
    ticket_id: str, status: str, admin_reply: Optional[str] = None
) -> Optional[Dict[str, Any]]:
    db = get_firestore_db()
    doc_ref = db.collection("support_tickets").document(ticket_id)
    if not doc_ref.get().exists:
        return None
    updates: Dict[str, Any] = {"status": status, "updated_at": _now_iso()}
    if admin_reply is not None:
        updates["admin_reply"] = admin_reply
    doc_ref.update(updates)
    return _serialize_doc(doc_ref.get())


# ---------------- Conversations & Messages ----------------

def save_chat_turn(
    conversation_id: str,
    user_id: str,
    user_email: str,
    user_message: str,
    assistant_reply: str,
    escalated: bool = False,
    products: Optional[List[Dict[str, Any]]] = None,
) -> None:
    db = get_firestore_db()
    now = _now_iso()
    conv_ref = db.collection("conversations").document(conversation_id)
    conv_snap = conv_ref.get()

    if not conv_snap.exists:
        conv_ref.set(
            {
                "user_id": user_id,
                "user_email": user_email,
                "last_message": user_message[:200],
                "escalated": escalated,
                "created_at": now,
                "updated_at": now,
            }
        )
    else:
        updates: Dict[str, Any] = {"last_message": user_message[:200], "updated_at": now}
        if escalated:
            updates["escalated"] = True
        conv_ref.update(updates)

    msgs_col = db.collection("messages")
    msgs_col.add(
        {
            "conversation_id": conversation_id,
            "user_id": user_id,
            "role": "user",
            "content": user_message,
            "created_at": now,
        }
    )
    msgs_col.add(
        {
            "conversation_id": conversation_id,
            "user_id": user_id,
            "role": "assistant",
            "content": assistant_reply,
            "products": products or [],
            "created_at": _now_iso(),
        }
    )


def add_admin_message(conversation_id: str, admin_name: str, message: str) -> Optional[Dict[str, Any]]:
    db = get_firestore_db()
    conv_ref = db.collection("conversations").document(conversation_id)
    conv_snap = conv_ref.get()
    if not conv_snap.exists:
        return None
    conv_data = conv_snap.to_dict() or {}
    now = _now_iso()
    msg_payload = {
        "conversation_id": conversation_id,
        "user_id": conv_data.get("user_id", "guest"),
        "role": "human_agent",
        "sender_name": admin_name,
        "content": message,
        "created_at": now,
    }
    doc_ref = db.collection("messages").add(msg_payload)
    conv_ref.update({"last_message": message[:200], "updated_at": now, "escalated": False})
    msg_payload["id"] = doc_ref[1].id
    return msg_payload


def list_conversations(user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    db = get_firestore_db()
    col = db.collection("conversations")
    docs = col.where("user_id", "==", user_id).stream() if user_id else col.stream()
    convs = [_serialize_doc(d) for d in docs]
    convs.sort(key=lambda x: x.get("updated_at", ""), reverse=True)
    return convs


def list_messages(conversation_id: str) -> List[Dict[str, Any]]:
    db = get_firestore_db()
    docs = db.collection("messages").where("conversation_id", "==", conversation_id).stream()
    msgs = [_serialize_doc(d) for d in docs]
    msgs.sort(key=lambda x: x.get("created_at", ""))
    return msgs


# ---------------- Users ----------------

def upsert_user_profile(uid: str, email: str, name: str) -> Dict[str, Any]:
    db = get_firestore_db()
    doc_ref = db.collection("users").document(uid)
    snap = doc_ref.get()
    now = _now_iso()
    if snap.exists:
        doc_ref.update({"email": email, "name": name, "updated_at": now})
        return _serialize_doc(doc_ref.get())
    payload = {
        "uid": uid,
        "email": email,
        "name": name,
        "role": "customer",
        "created_at": now,
        "updated_at": now,
    }
    doc_ref.set(payload)
    payload["id"] = uid
    return payload


def list_customers() -> List[Dict[str, Any]]:
    db = get_firestore_db()
    docs = db.collection("users").stream()
    users = [_serialize_doc(d) for d in docs]
    users.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return users
