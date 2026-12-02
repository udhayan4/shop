import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.agents.shopping_agent import shopping_agent
from app.agents.tools import TOOL_HANDLERS, TOOL_SCHEMAS
from app.config import settings
from app.firebase.client import get_firebase_status
from app.routes.admin import router as admin_router
from app.routes.auth import router as auth_router
from app.routes.chat import router as chat_router
from app.routes.conversations import router as conversations_router
from app.routes.orders import router as orders_router
from app.routes.products import router as products_router
from app.routes.support import router as support_router
from app.services.groq_service import groq_service

logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("shopora.api")

# Register AI agent tools
shopping_agent.register_tools(TOOL_SCHEMAS, TOOL_HANDLERS)

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=[f"{settings.RATE_LIMIT_PER_MINUTE}/minute"],
)

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Shopora AI Shopping Assistant & Storefront API",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat_router)
app.include_router(products_router)
app.include_router(orders_router)
app.include_router(support_router)
app.include_router(conversations_router)
app.include_router(auth_router)
app.include_router(admin_router)


@app.get("/health")
@limiter.limit("30/minute")
def health_check(request: Request):
    return {"status": "ok", "app": settings.APP_NAME, "env": settings.APP_ENV}


@app.get("/health/groq")
@limiter.limit("10/minute")
def groq_health_check(request: Request):
    try:
        return groq_service.test_connection()
    except RuntimeError as exc:
        return JSONResponse(status_code=503, content={"status": "error", "detail": str(exc)})


@app.get("/health/firebase")
@limiter.limit("20/minute")
def firebase_health_check(request: Request):
    return get_firebase_status()
