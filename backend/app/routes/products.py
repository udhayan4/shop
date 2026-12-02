from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from app.firebase.client import FirebaseNotConfiguredError
from app.services import store_service

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("")
def get_products(
    q: Optional[str] = Query(None, description="Search query"),
    category: Optional[str] = Query(None),
    max_price: Optional[float] = Query(None, ge=0),
    min_price: Optional[float] = Query(None, ge=0),
    featured: bool = Query(False),
    limit: int = Query(50, ge=1, le=500),
):
    try:
        items = store_service.list_products(
            query=q,
            category=category,
            max_price=max_price,
            min_price=min_price,
            featured_only=featured,
            limit=limit,
        )
        return {"products": items, "count": len(items)}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/{product_id}")
def get_product_detail(product_id: str):
    try:
        product = store_service.get_product(product_id)
        if not product:
            raise HTTPException(status_code=404, detail="Product not found.")
        return {"product": product}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
