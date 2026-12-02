from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ChatMessageIn(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[str] = None
    history: List[ChatMessageIn] = Field(default_factory=list)
    cart_items: List[Dict[str, Any]] = Field(default_factory=list)


class ChatResponse(BaseModel):
    conversation_id: str
    reply: str
    products: List[Dict[str, Any]] = Field(default_factory=list)
    orders: List[Dict[str, Any]] = Field(default_factory=list)
    escalated: bool = False
    ticket_id: Optional[str] = None
    suggested_questions: List[str] = Field(default_factory=list)
    cart_actions: List[Dict[str, Any]] = Field(default_factory=list)
