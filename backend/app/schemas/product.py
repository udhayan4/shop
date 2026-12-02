from typing import List, Optional
from pydantic import BaseModel, Field


class ProductCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    description: str = Field(..., min_length=2, max_length=2000)
    category: str = Field(..., min_length=2, max_length=100)
    price: float = Field(..., gt=0)
    stock: int = Field(..., ge=0)
    image_url: str = ""
    featured: bool = False
    specs: dict = Field(default_factory=dict)


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=200)
    description: Optional[str] = Field(None, min_length=2, max_length=2000)
    category: Optional[str] = Field(None, min_length=2, max_length=100)
    price: Optional[float] = Field(None, gt=0)
    stock: Optional[int] = Field(None, ge=0)
    image_url: Optional[str] = None
    featured: Optional[bool] = None
    specs: Optional[dict] = None


class ProductOut(BaseModel):
    id: str
    name: str
    description: str
    category: str
    price: float
    stock: int
    image_url: str = ""
    featured: bool = False
    specs: dict = Field(default_factory=dict)
    in_stock: bool = True
