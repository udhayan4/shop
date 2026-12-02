from typing import List, Optional
from pydantic import BaseModel, Field


class OrderItemIn(BaseModel):
    product_id: str = Field(..., min_length=1)
    quantity: int = Field(..., ge=1, le=50)


class ShippingAddress(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=7, max_length=20)
    address_line: str = Field(..., min_length=5, max_length=300)
    city: str = Field(..., min_length=2, max_length=100)
    postal_code: str = Field(..., min_length=4, max_length=20)


class OrderCreate(BaseModel):
    items: List[OrderItemIn] = Field(..., min_length=1)
    shipping_address: ShippingAddress
    payment_method: str = Field("UPI", pattern="^(UPI|Card|COD)$")
    payment_reference: Optional[str] = Field(None, max_length=120)


class OrderStatusUpdate(BaseModel):
    status: str = Field(
        ...,
        pattern="^(Processing|Packed|Shipped|Out for Delivery|Delivered|Cancelled|Return Requested)$",
    )
    tracking_note: Optional[str] = Field(None, max_length=300)
