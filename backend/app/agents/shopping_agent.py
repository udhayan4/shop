import json
import logging
from typing import Any, Callable, Dict, List, Optional

from app.services.groq_service import groq_service

logger = logging.getLogger("shopora.agent")

WELCOME_MESSAGE = (
    "Hi! Welcome to Shopora. I'm your personal shopping assistant. "
    "What are you looking for today?"
)

SYSTEM_PROMPT = """You are Shopora AI, a friendly, concise, and helpful personal shopping assistant for the Shopora online store.

Your responsibilities:
1. Understand natural-language customer questions about products, prices, availability, orders, deliveries, and store policies.
2. Always use your tools to search products, check stock, compare products, look up customer orders, track deliveries, read store policies, create support tickets, or escalate to human support.
3. NEVER invent or guess products, prices, stock counts, delivery dates, or order statuses. Only state facts returned by your tools.
4. Format prices in INR (₹) when referring to store prices.
5. Keep replies clear, warm, and easy for non-technical shoppers to understand.
6. Shopora does NOT require sign-in or an account. Never ask the customer to sign in or log in. Use the provided cart context and session tools directly.
7. When the customer asks to add a product to their cart, remove a product from their cart, or clear their cart, ALWAYS call `add_to_cart`, `remove_from_cart`, or `clear_cart` so the website cart updates automatically.
8. If a request is complex, unresolved, or the customer asks for a human agent, use escalate_to_human or create_support_ticket."""


class ShoppingAgent:
    """Single conversational AI shopping agent powered by Groq tool calling."""

    def __init__(self) -> None:
        self.tool_schemas: List[Dict[str, Any]] = []
        self.tool_handlers: Dict[str, Callable[..., Any]] = {}

    def register_tools(
        self,
        schemas: List[Dict[str, Any]],
        handlers: Dict[str, Callable[..., Any]],
    ) -> None:
        self.tool_schemas = schemas
        self.tool_handlers = handlers

    def run(
        self,
        user_message: str,
        history: Optional[List[Dict[str, str]]] = None,
        user_context: Optional[Dict[str, Any]] = None,
        cart_items: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        messages: List[Dict[str, Any]] = [{"role": "system", "content": SYSTEM_PROMPT}]

        if user_context and user_context.get("uid"):
            messages.append(
                {
                    "role": "system",
                    "content": (
                        f"Customer session context: uid={user_context['uid']}, "
                        f"name={user_context.get('name', 'Shopper')}."
                    ),
                }
            )

        if cart_items:
            total_qty = sum(int(i.get("quantity", 1)) for i in cart_items)
            subtotal = sum(float(i.get("price", 0)) * int(i.get("quantity", 1)) for i in cart_items)
            lines = ", ".join(
                f"{i.get('name')} (qty: {i.get('quantity', 1)}, ₹{i.get('price', 0)})"
                for i in cart_items
            )
            messages.append(
                {
                    "role": "system",
                    "content": f"Customer's current shopping cart has {total_qty} item(s), subtotal ₹{subtotal}: {lines}.",
                }
            )
        else:
            messages.append(
                {
                    "role": "system",
                    "content": "Customer's current shopping cart is empty (0 items).",
                }
            )

        for msg in (history or [])[-12:]:
            messages.append({"role": msg["role"], "content": msg["content"]})

        messages.append({"role": "user", "content": user_message})

        collected_products: List[Dict[str, Any]] = []
        collected_orders: List[Dict[str, Any]] = []
        collected_cart_actions: List[Dict[str, Any]] = []
        escalated = False
        ticket_id: Optional[str] = None

        max_iterations = 5
        for _ in range(max_iterations):
            response = groq_service.chat_completion(
                messages=messages,
                tools=self.tool_schemas if self.tool_schemas else None,
                temperature=0.3,
                max_tokens=1024,
            )
            choice = response.choices[0]
            assistant_msg = choice.message
            tool_calls = getattr(assistant_msg, "tool_calls", None)

            if not tool_calls:
                reply_text = (assistant_msg.content or "").strip()
                if not reply_text:
                    reply_text = "I'm here to help! Could you share a bit more detail about what you're looking for?"
                return {
                    "reply": reply_text,
                    "products": _dedupe_by_id(collected_products),
                    "orders": _dedupe_by_id(collected_orders),
                    "cart_actions": collected_cart_actions,
                    "escalated": escalated,
                    "ticket_id": ticket_id,
                }

            messages.append(
                {
                    "role": "assistant",
                    "content": assistant_msg.content or "",
                    "tool_calls": [
                        {
                            "id": tc.id,
                            "type": "function",
                            "function": {
                                "name": tc.function.name,
                                "arguments": tc.function.arguments,
                            },
                        }
                        for tc in tool_calls
                    ],
                }
            )

            for tc in tool_calls:
                fn_name = tc.function.name
                try:
                    args = json.loads(tc.function.arguments or "{}")
                except json.JSONDecodeError:
                    args = {}

                handler = self.tool_handlers.get(fn_name)
                if not handler:
                    tool_result: Dict[str, Any] = {"error": f"Unknown tool: {fn_name}"}
                else:
                    try:
                        tool_result = handler(user_context=user_context, **args)
                    except TypeError:
                        # Fallback if handler does not accept user_context
                        tool_result = handler(**args)
                    except Exception as exc:
                        logger.exception("Tool %s failed: %s", fn_name, exc)
                        tool_result = {"error": f"Tool execution failed: {str(exc)}"}

                if isinstance(tool_result, dict):
                    if "products" in tool_result and isinstance(tool_result["products"], list):
                        collected_products.extend(tool_result["products"])
                    if "product" in tool_result and isinstance(tool_result["product"], dict):
                        collected_products.append(tool_result["product"])
                    if "orders" in tool_result and isinstance(tool_result["orders"], list):
                        collected_orders.extend(tool_result["orders"])
                    if "order" in tool_result and isinstance(tool_result["order"], dict):
                        collected_orders.append(tool_result["order"])
                    if "cart_action" in tool_result and isinstance(tool_result["cart_action"], dict):
                        collected_cart_actions.append(tool_result["cart_action"])
                    if tool_result.get("escalated"):
                        escalated = True
                    if tool_result.get("ticket_id"):
                        ticket_id = tool_result["ticket_id"]

                messages.append(
                    {
                        "role": "tool",
                        "tool_call_id": tc.id,
                        "name": fn_name,
                        "content": json.dumps(tool_result, default=str),
                    }
                )

        return {
            "reply": "I gathered some details, but I need a moment to finish. Could you rephrase or ask your question again?",
            "products": _dedupe_by_id(collected_products),
            "orders": _dedupe_by_id(collected_orders),
            "escalated": escalated,
            "ticket_id": ticket_id,
        }


def _dedupe_by_id(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    seen = set()
    unique: List[Dict[str, Any]] = []
    for item in items:
        item_id = item.get("id") or item.get("order_id")
        if item_id and item_id in seen:
            continue
        if item_id:
            seen.add(item_id)
        unique.append(item)
    return unique


shopping_agent = ShoppingAgent()
