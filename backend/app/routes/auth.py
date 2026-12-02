from typing import Any, Dict
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.firebase.auth_deps import get_current_user
from app.firebase.client import FirebaseNotConfiguredError
from app.services import store_service

router = APIRouter(prefix="/auth", tags=["Auth"])


class ProfileSyncIn(BaseModel):
    name: str = ""


@router.get("/me")
def get_me(user: Dict[str, Any] = Depends(get_current_user)):
    return {"user": user}


@router.post("/profile")
def sync_profile(
    payload: ProfileSyncIn,
    user: Dict[str, Any] = Depends(get_current_user),
):
    try:
        profile = store_service.upsert_user_profile(
            uid=user["uid"],
            email=user.get("email", ""),
            name=payload.name or user.get("name", "Customer"),
        )
        return {"user": profile}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
