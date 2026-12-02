import logging
import uuid
from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, Header, HTTPException

from app.agents.shopping_agent import WELCOME_MESSAGE, shopping_agent
from app.firebase.auth_deps import get_optional_user
from app.firebase.client import FirebaseNotConfiguredError
from app.schemas.chat import ChatRequest, ChatResponse
from app.services import store_service

logger = logging.getLogger("shopora.chat")

router = APIRouter(prefix="/chat", tags=["Chat"])

DEFAULT_SUGGESTIONS = [
    "Show me wireless headphones under ₹2,000",
    "What is your return and refund policy?",
    "Where is my order?",
    "Recommend popular products",
]


@router.get("/welcome")
def get_welcome():
    return {
        "message": WELCOME_MESSAGE,
        "suggested_questions": DEFAULT_SUGGESTIONS,
    }


@router.post("", response_model=ChatResponse)
def chat_with_agent(
    payload: ChatRequest,
    user: Optional[Dict[str, Any]] = Depends(get_optional_user),
    x_shopora_session: Optional[str] = Header(default=None),
):
    conversation_id = payload.conversation_id or str(uuid.uuid4())
    history = [{"role": m.role, "content": m.content} for m in payload.history]

    effective_user = user
    if not effective_user and x_shopora_session and x_shopora_session.strip():
        effective_user = {
            "uid": f"guest:{x_shopora_session.strip()}",
            "email": "",
            "name": "Guest Shopper",
            "role": "customer",
        }

    try:
        result = shopping_agent.run(
            user_message=payload.message,
            history=history,
            user_context=effective_user,
            cart_items=payload.cart_items,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    # Persist conversation turn in Firestore when Firebase is configured
    try:
        store_service.save_chat_turn(
            conversation_id=conversation_id,
            user_id=effective_user["uid"] if effective_user else "guest",
            user_email=effective_user.get("email", "") if effective_user else "",
            user_message=payload.message,
            assistant_reply=result["reply"],
            escalated=result.get("escalated", False),
            products=result.get("products", []),
        )
    except FirebaseNotConfiguredError:
        logger.debug("Skipping chat persistence; Firebase is not configured.")
    except Exception as exc:
        logger.warning("Failed to persist chat turn: %s", exc)

    return ChatResponse(
        conversation_id=conversation_id,
        reply=result["reply"],
        products=result.get("products", []),
        orders=result.get("orders", []),
        escalated=result.get("escalated", False),
        ticket_id=result.get("ticket_id"),
        suggested_questions=DEFAULT_SUGGESTIONS,
        cart_actions=result.get("cart_actions", []),
    )
