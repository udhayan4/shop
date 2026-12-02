from typing import Optional
from pydantic import BaseModel, Field


class SupportTicketCreate(BaseModel):
    subject: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=5, max_length=2000)
    order_id: Optional[str] = None
    priority: str = Field("normal", pattern="^(low|normal|high|urgent)$")


class SupportTicketUpdate(BaseModel):
    status: str = Field(..., pattern="^(open|in_progress|resolved|closed)$")
    admin_reply: Optional[str] = Field(None, max_length=2000)
