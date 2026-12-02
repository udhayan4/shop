import json
import logging
from pathlib import Path
from typing import Any, Dict, Optional

import firebase_admin
from firebase_admin import auth, credentials, firestore, storage
from app.config import ROOT_DIR, settings

logger = logging.getLogger("shopora.firebase")

_firebase_app: Optional[firebase_admin.App] = None
_init_error: Optional[str] = None


class FirebaseNotConfiguredError(RuntimeError):
    """Raised when Firebase Admin SDK credentials are not configured."""


def init_firebase() -> Optional[firebase_admin.App]:
    global _firebase_app, _init_error

    if _firebase_app is not None:
        return _firebase_app

    if firebase_admin._apps:
        _firebase_app = firebase_admin.get_app()
        return _firebase_app

    cred_value = (settings.FIREBASE_CREDENTIALS or "").strip()
    if not cred_value:
        _init_error = "FIREBASE_CREDENTIALS is not set in .env."
        logger.warning(_init_error)
        return None

    try:
        if cred_value.startswith("{"):
            cred_dict = json.loads(cred_value)
            cred = credentials.Certificate(cred_dict)
        else:
            cred_path = Path(cred_value)
            if not cred_path.is_absolute():
                cred_path = ROOT_DIR / cred_path
            if not cred_path.exists():
                _init_error = f"Firebase credentials file not found: {cred_path}"
                logger.warning(_init_error)
                return None
            cred = credentials.Certificate(str(cred_path))

        options: Dict[str, Any] = {}
        if settings.FIREBASE_PROJECT_ID:
            options["projectId"] = settings.FIREBASE_PROJECT_ID
        if settings.FIREBASE_STORAGE_BUCKET:
            options["storageBucket"] = settings.FIREBASE_STORAGE_BUCKET

        _firebase_app = firebase_admin.initialize_app(cred, options or None)
        _init_error = None
        logger.info("Firebase Admin SDK initialized successfully.")
        return _firebase_app
    except Exception as exc:
        _init_error = f"Failed to initialize Firebase: {exc}"
        logger.error(_init_error)
        return None


def is_firebase_configured() -> bool:
    return init_firebase() is not None


def get_firebase_status() -> Dict[str, Any]:
    configured = is_firebase_configured()
    return {
        "configured": configured,
        "project_id": settings.FIREBASE_PROJECT_ID or None,
        "storage_bucket": settings.FIREBASE_STORAGE_BUCKET or None,
        "error": None if configured else _init_error,
    }


def get_firestore_db():
    if not is_firebase_configured():
        raise FirebaseNotConfiguredError(_init_error or "Firebase is not configured.")
    return firestore.client()


def get_storage_bucket():
    if not is_firebase_configured():
        raise FirebaseNotConfiguredError(_init_error or "Firebase is not configured.")
    if not settings.FIREBASE_STORAGE_BUCKET:
        raise FirebaseNotConfiguredError("FIREBASE_STORAGE_BUCKET is not set in .env.")
    return storage.bucket(settings.FIREBASE_STORAGE_BUCKET)


def verify_id_token(id_token: str) -> Dict[str, Any]:
    if not is_firebase_configured():
        raise FirebaseNotConfiguredError(_init_error or "Firebase is not configured.")
    return auth.verify_id_token(id_token)
