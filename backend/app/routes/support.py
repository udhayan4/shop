from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from app.firebase.auth_deps import get_current_user, get_optional_user
from app.firebase.client import FirebaseNotConfiguredError
from app.schemas.support import SupportTicketCreate
from app.services import store_service

router = APIRouter(tags=["Support & Settings"])


@router.post("/support/tickets", status_code=status.HTTP_201_CREATED)
def create_ticket(
    payload: SupportTicketCreate,
    user: Optional[Dict[str, Any]] = Depends(get_optional_user),
):
    try:
        ticket = store_service.create_support_ticket(
            user_id=user["uid"] if user else "guest",
            user_email=user.get("email", "") if user else "",
            subject=payload.subject,
            description=payload.description,
            order_id=payload.order_id,
            priority=payload.priority,
        )
        return {"ticket": ticket}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/support/tickets")
def get_my_tickets(user: Dict[str, Any] = Depends(get_current_user)):
    try:
        tickets = store_service.list_support_tickets(user_id=user["uid"])
        return {"tickets": tickets}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/settings")
def get_public_store_settings():
    try:
        return {"settings": store_service.get_store_settings()}
    except FirebaseNotConfiguredError:
        return {"settings": dict(store_service.DEFAULT_STORE_SETTINGS)}
