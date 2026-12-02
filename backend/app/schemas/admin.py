from typing import Optional
from pydantic import BaseModel, Field


class StoreSettingsUpdate(BaseModel):
    store_name: Optional[str] = Field(None, min_length=2, max_length=120)
    support_email: Optional[str] = None
    return_policy: Optional[str] = None
    refund_policy: Optional[str] = None
    shipping_policy: Optional[str] = None
    return_window_days: Optional[int] = Field(None, ge=0, le=90)


class AdminConversationReply(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
