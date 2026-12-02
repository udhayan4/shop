from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, Header, HTTPException
from app.firebase.auth_deps import get_optional_user
from app.firebase.client import FirebaseNotConfiguredError, get_firestore_db
from app.services import store_service

router = APIRouter(prefix="/conversations", tags=["Conversations"])


def _resolve_owner(user: Optional[Dict[str, Any]], x_shopora_session: Optional[str]) -> str:
    if user and user.get("uid"):
        return user["uid"]
    if x_shopora_session and x_shopora_session.strip():
        return f"guest:{x_shopora_session.strip()}"
    return "guest"


@router.get("")
def get_my_conversations(
    user: Optional[Dict[str, Any]] = Depends(get_optional_user),
    x_shopora_session: Optional[str] = Header(default=None),
):
    owner_id = _resolve_owner(user, x_shopora_session)
    try:
        convs = store_service.list_conversations(user_id=owner_id)
        return {"conversations": convs}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/{conversation_id}/messages")
def get_conversation_messages(
    conversation_id: str,
    user: Optional[Dict[str, Any]] = Depends(get_optional_user),
    x_shopora_session: Optional[str] = Header(default=None),
):
    owner_id = _resolve_owner(user, x_shopora_session)
    try:
        db = get_firestore_db()
        conv = db.collection("conversations").document(conversation_id).get()
        if not conv.exists:
            return {"messages": []}
        conv_data = conv.to_dict() or {}
        if conv_data.get("user_id") not in (owner_id, "guest") and (
            not user or user.get("role") != "admin"
        ):
            raise HTTPException(status_code=403, detail="Not authorized to view this conversation.")
        msgs = store_service.list_messages(conversation_id)
        return {"messages": msgs}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
