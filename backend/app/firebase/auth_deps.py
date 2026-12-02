import logging
from typing import Any, Dict, Optional
from fastapi import Depends, HTTPException, Request, status
from app.firebase.client import (
    FirebaseNotConfiguredError,
    get_firestore_db,
    verify_id_token,
)

logger = logging.getLogger("shopora.auth")


def _extract_bearer_token(request: Request) -> Optional[str]:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header.split(" ", 1)[1].strip()
    return None


def get_optional_user(request: Request) -> Optional[Dict[str, Any]]:
    token = _extract_bearer_token(request)
    if not token:
        return None

    try:
        decoded = verify_id_token(token)
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        logger.warning("Invalid Firebase ID token: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        ) from exc

    uid = decoded["uid"]
    role = decoded.get("role", "customer")
    name = decoded.get("name", "")
    email = decoded.get("email", "")

    try:
        db = get_firestore_db()
        user_doc = db.collection("users").document(uid).get()
        if user_doc.exists:
            data = user_doc.to_dict() or {}
            role = data.get("role", role)
            name = data.get("name", name)
            email = data.get("email", email)
    except Exception as exc:
        logger.warning("Could not fetch user profile for %s: %s", uid, exc)

    user_info = {
        "uid": uid,
        "email": email,
        "name": name or (email.split("@")[0] if email else "Customer"),
        "role": role,
    }
    request.state.user = user_info
    return user_info


def get_current_user(
    user: Optional[Dict[str, Any]] = Depends(get_optional_user),
) -> Dict[str, Any]:
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in.",
        )
    return user


def require_admin(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    if user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required.",
        )
    return user
