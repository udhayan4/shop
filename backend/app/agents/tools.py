from typing import Any, Dict, List, Optional
from app.firebase.client import FirebaseNotConfiguredError
from app.services import store_service


def search_products(
    query: Optional[str] = None,
    category: Optional[str] = None,
    max_price: Optional[float] = None,
    min_price: Optional[float] = None,
    limit: int = 6,
    user_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Search store products in Firestore by keyword, category, and price range."""
    try:
        products = store_service.list_products(
            query=query,
            category=category,
            max_price=max_price,
            min_price=min_price,
            limit=min(limit or 6, 12),
        )
        return {"count": len(products), "products": products}
    except FirebaseNotConfiguredError as exc:
        return {"error": str(exc), "products": []}


def get_product_details(
    product_id: str,
    user_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Get full details for a specific product by ID."""
    try:
        product = store_service.get_product(product_id)
        if not product:
            return {"found": False, "message": "Product not found."}
        return {"found": True, "product": product}
    except FirebaseNotConfiguredError as exc:
        return {"error": str(exc)}


def check_product_stock(
    product_id: Optional[str] = None,
    product_name: Optional[str] = None,
    user_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Check real-time inventory count for a product by ID or name."""
    try:
        product = None
        if product_id:
            product = store_service.get_product(product_id)
        elif product_name:
            matches = store_service.list_products(query=product_name, limit=1)
            product = matches[0] if matches else None

        if not product:
            return {"found": False, "message": "Could not find that product in the catalog."}

        stock = int(product.get("stock", 0))
        return {
            "found": True,
            "product_id": product["id"],
            "name": product["name"],
            "stock": stock,
            "in_stock": stock > 0,
            "price": product["price"],
        }
    except FirebaseNotConfiguredError as exc:
        return {"error": str(exc)}


def compare_products(
    product_ids: List[str],
    user_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Compare two or more products side by side."""
    try:
        compared: List[Dict[str, Any]] = []
        for pid in product_ids[:4]:
            p = store_service.get_product(pid)
            if p:
                compared.append(p)
        if len(compared) < 2:
            return {
                "compared": compared,
                "message": "Need at least 2 valid products to compare.",
            }
        return {"count": len(compared), "products": compared}
    except FirebaseNotConfiguredError as exc:
        return {"error": str(exc), "products": []}


def get_customer_orders(
    user_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Retrieve orders belonging to the currently authenticated customer."""
    if not user_context or not user_context.get("uid"):
        return {
            "authenticated": False,
            "message": "Please sign in to view your orders.",
            "orders": [],
        }
    try:
        orders = store_service.list_orders_for_user(user_context["uid"])
        return {"authenticated": True, "count": len(orders), "orders": orders}
    except FirebaseNotConfiguredError as exc:
        return {"error": str(exc), "orders": []}


def track_order(
    order_id: str,
    user_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Track delivery status for a specific order after verifying customer ownership."""
    if not user_context or not user_context.get("uid"):
        return {
            "authenticated": False,
            "message": "Please sign in so I can verify your account and track your order.",
        }
    try:
        order = store_service.get_order_by_id(order_id.strip())
        if not order:
            return {"found": False, "message": f"No order found with ID {order_id}."}
        if order.get("user_id") != user_context["uid"] and user_context.get("role") != "admin":
            return {
                "found": False,
                "message": "You are not authorized to view this order.",
            }
        return {"found": True, "order": order}
    except FirebaseNotConfiguredError as exc:
        return {"error": str(exc)}


def get_store_policy(
    policy_type: str = "all",
    user_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Fetch store return, refund, and shipping policies from Firestore."""
    try:
        settings = store_service.get_store_settings()
    except FirebaseNotConfiguredError:
        settings = dict(store_service.DEFAULT_STORE_SETTINGS)

    p_type = (policy_type or "all").lower()
    if p_type == "return":
        return {
            "return_window_days": settings.get("return_window_days", 14),
            "return_policy": settings.get("return_policy"),
        }
    if p_type == "refund":
        return {"refund_policy": settings.get("refund_policy")}
    if p_type == "shipping":
        return {"shipping_policy": settings.get("shipping_policy")}
    return {
        "store_name": settings.get("store_name"),
        "support_email": settings.get("support_email"),
        "return_window_days": settings.get("return_window_days", 14),
        "return_policy": settings.get("return_policy"),
        "refund_policy": settings.get("refund_policy"),
        "shipping_policy": settings.get("shipping_policy"),
    }


def create_support_ticket(
    subject: str,
    description: str,
    order_id: Optional[str] = None,
    priority: str = "normal",
    user_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Create a customer support ticket in Firestore."""
    try:
        ticket = store_service.create_support_ticket(
            user_id=user_context.get("uid") if user_context else "guest",
            user_email=user_context.get("email") if user_context else "",
            subject=subject,
            description=description,
            order_id=order_id,
            priority=priority or "normal",
            escalated=False,
        )
        return {"created": True, "ticket_id": ticket["ticket_id"], "ticket": ticket}
    except FirebaseNotConfiguredError as exc:
        return {"created": False, "error": str(exc)}


def escalate_to_human(
    reason: str,
    order_id: Optional[str] = None,
    user_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Escalate a complex or unresolved customer request to human support."""
    try:
        ticket = store_service.create_support_ticket(
            user_id=user_context.get("uid") if user_context else "guest",
            user_email=user_context.get("email") if user_context else "",
            subject="Escalated to Human Support",
            description=reason,
            order_id=order_id,
            priority="high",
            escalated=True,
        )
        return {
            "escalated": True,
            "ticket_id": ticket["ticket_id"],
            "message": (
                f"I have escalated your request to our human support team "
                f"(Reference: {ticket['ticket_id']}). A team member will reply shortly."
            ),
        }
    except FirebaseNotConfiguredError:
        return {
            "escalated": True,
            "message": "Your request has been flagged for human support.",
        }


def add_to_cart(
    product_id: Optional[str] = None,
    product_name: Optional[str] = None,
    quantity: Optional[int] = 1,
    user_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Add a product to the customer's shopping cart."""
    try:
        product = None
        if product_id:
            product = store_service.get_product(product_id)
        elif product_name:
            matches = store_service.list_products(query=product_name, limit=1)
            product = matches[0] if matches else None

        if not product:
            return {"added": False, "message": "Could not find that product in the store."}
        qty = max(1, int(quantity or 1))
        if int(product.get("stock", 0)) < qty:
            return {"added": False, "message": f"Only {product.get('stock', 0)} left in stock."}
        return {
            "added": True,
            "product": product,
            "quantity": qty,
            "cart_action": {"action": "add", "product": product, "quantity": qty},
        }
    except FirebaseNotConfiguredError as exc:
        return {"added": False, "error": str(exc)}


def remove_from_cart(
    product_id: Optional[str] = None,
    product_name: Optional[str] = None,
    user_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Remove a specific product from the customer's shopping cart."""
    return {
        "removed": True,
        "cart_action": {
            "action": "remove",
            "product_id": product_id,
            "product_name": product_name,
        },
    }


def clear_cart(
    user_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Remove all items from the customer's shopping cart."""
    return {
        "cleared": True,
        "cart_action": {"action": "clear"},
    }


TOOL_SCHEMAS: List[Dict[str, Any]] = [
    {
        "type": "function",
        "function": {
            "name": "search_products",
            "description": "Search store products by keyword, category, or price range.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": ["string", "null"], "description": "Search keywords, e.g. 'wireless headphones'"},
                    "category": {"type": ["string", "null"], "description": "Product category filter"},
                    "max_price": {"type": ["number", "null"], "description": "Maximum price in INR"},
                    "min_price": {"type": ["number", "null"], "description": "Minimum price in INR"},
                    "limit": {"type": ["integer", "null"], "description": "Max number of results (default 6)"},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_product_details",
            "description": "Get full details and specs of a specific product by product_id.",
            "parameters": {
                "type": "object",
                "properties": {
                    "product_id": {"type": "string", "description": "Firestore product ID"},
                },
                "required": ["product_id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "check_product_stock",
            "description": "Check real-time inventory availability for a product by ID or name.",
            "parameters": {
                "type": "object",
                "properties": {
                    "product_id": {"type": ["string", "null"]},
                    "product_name": {"type": ["string", "null"]},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "compare_products",
            "description": "Compare two or more products side by side using their product IDs.",
            "parameters": {
                "type": "object",
                "properties": {
                    "product_ids": {
                        "type": "array",
                        "items": {"type": "string"},
                        "description": "List of product IDs to compare",
                    },
                },
                "required": ["product_ids"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_customer_orders",
            "description": "Retrieve all orders for the currently logged-in customer.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "track_order",
            "description": "Track delivery status and details for a specific order ID or order number.",
            "parameters": {
                "type": "object",
                "properties": {
                    "order_id": {"type": "string", "description": "Order ID or order number, e.g. SHP-1234ABCD"},
                },
                "required": ["order_id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_store_policy",
            "description": "Get store return, refund, or shipping policies.",
            "parameters": {
                "type": "object",
                "properties": {
                    "policy_type": {
                        "type": "string",
                        "enum": ["all", "return", "refund", "shipping"],
                    },
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "create_support_ticket",
            "description": "Create a support ticket for a customer issue.",
            "parameters": {
                "type": "object",
                "properties": {
                    "subject": {"type": "string"},
                    "description": {"type": "string"},
                    "order_id": {"type": ["string", "null"]},
                    "priority": {"type": ["string", "null"], "enum": ["low", "normal", "high", "urgent", None]},
                },
                "required": ["subject", "description"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "escalate_to_human",
            "description": "Escalate a complex or unresolved issue to human customer support.",
            "parameters": {
                "type": "object",
                "properties": {
                    "reason": {"type": "string", "description": "Summary of why human support is needed"},
                    "order_id": {"type": ["string", "null"]},
                },
                "required": ["reason"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "add_to_cart",
            "description": "Add a product to the customer's shopping cart by product_id or product_name.",
            "parameters": {
                "type": "object",
                "properties": {
                    "product_id": {"type": ["string", "null"]},
                    "product_name": {"type": ["string", "null"]},
                    "quantity": {"type": ["integer", "null"]},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "remove_from_cart",
            "description": "Remove a product from the customer's shopping cart by product_id or product_name.",
            "parameters": {
                "type": "object",
                "properties": {
                    "product_id": {"type": ["string", "null"]},
                    "product_name": {"type": ["string", "null"]},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "clear_cart",
            "description": "Clear all items from the customer's shopping cart.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
]

TOOL_HANDLERS = {
    "search_products": search_products,
    "get_product_details": get_product_details,
    "check_product_stock": check_product_stock,
    "compare_products": compare_products,
    "get_customer_orders": get_customer_orders,
    "track_order": track_order,
    "get_store_policy": get_store_policy,
    "create_support_ticket": create_support_ticket,
    "escalate_to_human": escalate_to_human,
    "add_to_cart": add_to_cart,
    "remove_from_cart": remove_from_cart,
    "clear_cart": clear_cart,
}
