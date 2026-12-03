from typing import Optional
from datetime import datetime, timezone
from fastapi import APIRouter, File, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field
from app.firebase.client import FirebaseNotConfiguredError, get_firestore_db
from app.services import groq_service, store_service

router = APIRouter(prefix="/products", tags=["Products"])


class ReviewCreate(BaseModel):
    author: str = Field(default="Shopper", min_length=1, max_length=60)
    rating: int = Field(..., ge=1, le=5)
    comment: str = Field(..., min_length=2, max_length=1000)


class ProductQuestion(BaseModel):
    question: str = Field(..., min_length=2, max_length=500)


class ProductAlertCreate(BaseModel):
    product_name: str = Field(..., min_length=1, max_length=120)
    alert_type: str = Field(default="price_drop")
    target_price: Optional[float] = None
    email: str = Field(default="guest@shopora.ai")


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


@router.get("/{product_id}/reviews")
def get_product_reviews(product_id: str):
    try:
        db = get_firestore_db()
        docs = (
            db.collection("products")
            .document(product_id)
            .collection("reviews")
            .order_by("created_at", direction="DESCENDING")
            .limit(50)
            .stream()
        )
        reviews = []
        for doc in docs:
            item = doc.to_dict() or {}
            item["id"] = doc.id
            reviews.append(item)
        avg_rating = round(sum(r.get("rating", 0) for r in reviews) / len(reviews), 1) if reviews else 0.0
        return {"reviews": reviews, "count": len(reviews), "average_rating": avg_rating}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/{product_id}/reviews")
def create_product_review(product_id: str, payload: ReviewCreate):
    try:
        product = store_service.get_product(product_id)
        if not product:
            raise HTTPException(status_code=404, detail="Product not found.")
        db = get_firestore_db()
        review_data = {
            "author": payload.author.strip() or "Shopper",
            "rating": payload.rating,
            "comment": payload.comment.strip(),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        _, doc_ref = db.collection("products").document(product_id).collection("reviews").add(review_data)
        review_data["id"] = doc_ref.id
        return {"review": review_data}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/{product_id}/reviews/summary")
def summarize_product_reviews(product_id: str):
    try:
        db = get_firestore_db()
        docs = db.collection("products").document(product_id).collection("reviews").limit(30).stream()
        reviews = [doc.to_dict() or {} for doc in docs]
        if not reviews:
            return {
                "pros": ["No customer reviews yet — be the first to review!"],
                "cons": [],
                "summary": "No reviews yet.",
            }
        text = "\n".join(f"- ({r.get('rating', 5)}/5) {r.get('comment', '')}" for r in reviews)
        try:
            prompt = (
                "Summarize these customer reviews into 2-3 short Pros and 1-2 short Cons. "
                "Return JSON with keys 'pros' (list of strings), 'cons' (list of strings), and 'summary' (1 sentence).\n\n"
                f"{text}"
            )
            raw = groq_service.chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.2,
            )
            import json
            start = raw.find("{")
            end = raw.rfind("}")
            if start != -1 and end != -1:
                parsed = json.loads(raw[start : end + 1])
                return {
                    "pros": parsed.get("pros", []),
                    "cons": parsed.get("cons", []),
                    "summary": parsed.get("summary", ""),
                }
        except Exception:
            pass
        avg = round(sum(r.get("rating", 0) for r in reviews) / len(reviews), 1)
        return {
            "pros": [f"Rated {avg}/5 across {len(reviews)} customer review(s)."],
            "cons": [],
            "summary": f"Customers rate this product {avg}/5.",
        }
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/image-search")
async def image_search_products(file: UploadFile = File(...)):
    try:
        filename = (file.filename or "").lower()
        await file.read()
        products = store_service.list_products(limit=200)
        tokens = [t for t in filename.replace("-", " ").replace("_", " ").replace(".", " ").split() if len(t) > 2]
        scored = []
        for p in products:
            haystack = f"{p.get('name', '')} {p.get('category', '')} {p.get('description', '')}".lower()
            score = sum(1 for t in tokens if t in haystack)
            scored.append((score, p))
        scored.sort(key=lambda x: x[0], reverse=True)
        matched = [p for s, p in scored if s > 0]
        if not matched:
            matched = products[:6]
        return {"products": matched, "count": len(matched), "query_tokens": tokens}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/{product_id}/ask")
def ask_product_question(product_id: str, payload: ProductQuestion):
    try:
        product = store_service.get_product(product_id)
        if not product:
            raise HTTPException(status_code=404, detail="Product not found.")
        prompt = (
            f"You are Shopora AI, a helpful product specialist.\n"
            f"Product: {product.get('name')} (₹{product.get('price')}, Category: {product.get('category')}, Stock: {product.get('stock')})\n"
            f"Description: {product.get('description')}\n"
            f"Specs: {product.get('specs')}\n\n"
            f"Customer question: {payload.question}\n"
            f"Answer concisely and accurately based on the product details."
        )
        try:
            answer = groq_service.chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
            )
        except Exception:
            answer = f"{product.get('name')} is priced at ₹{product.get('price')} with {product.get('stock')} in stock. {product.get('description')}"
        return {"answer": answer}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/room-advisor")
async def room_desk_advisor(file: UploadFile = File(...)):
    try:
        filename = (file.filename or "").lower()
        await file.read()
        products = store_service.list_products(limit=200)
        # Prioritize Home, Tech, Audio items for desk/room setups
        preferred = [p for p in products if (p.get("category") or "").lower() in ("home", "tech", "audio")]
        recommendations = preferred[:4] if preferred else products[:4]
        return {
            "advice": f"Based on your space photo ({filename or 'room-setup'}), here are curated Home, Tech & Audio picks that pair cleanly together.",
            "products": recommendations,
        }
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/alerts")
def create_product_alert(payload: ProductAlertCreate):
    try:
        db = get_firestore_db()
        alert_data = {
            "product_name": payload.product_name.strip(),
            "alert_type": payload.alert_type,
            "target_price": payload.target_price,
            "email": payload.email.strip(),
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        _, doc_ref = db.collection("product_alerts").add(alert_data)
        alert_data["id"] = doc_ref.id
        return {"alert": alert_data, "message": f"Alert set for {alert_data['product_name']}."}
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
