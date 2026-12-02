"""One-time Firestore seed script for initial Shopora store settings and sample products.

Run from backend/:
    python -m app.firebase.seed
"""

from app.firebase.client import get_firestore_db
from app.services.store_service import DEFAULT_STORE_SETTINGS, create_product, update_store_settings

SAMPLE_PRODUCTS = [
    {
        "name": "SoundCore Lite Wireless Headphones",
        "description": "Lightweight Bluetooth 5.3 over-ear headphones with 30-hour battery life and clear voice calls.",
        "category": "Audio",
        "price": 1799,
        "stock": 24,
        "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
        "featured": True,
        "specs": {"battery": "30 hours", "connectivity": "Bluetooth 5.3", "weight": "195g"},
    },
    {
        "name": "AeroPods Pro Earbuds",
        "description": "Compact true wireless earbuds with active noise cancellation and USB-C fast charging.",
        "category": "Audio",
        "price": 1999,
        "stock": 18,
        "image_url": "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
        "featured": True,
        "specs": {"battery": "24 hours with case", "anc": "Yes", "water_resistance": "IPX4"},
    },
    {
        "name": "Minimalist Leather Backpack",
        "description": "Clean everyday laptop backpack fitting up to 15-inch devices with water-resistant lining.",
        "category": "Accessories",
        "price": 2499,
        "stock": 12,
        "image_url": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
        "featured": True,
        "specs": {"capacity": "20L", "laptop_sleeve": "Up to 15.6 inch", "material": "Vegan leather"},
    },
    {
        "name": "ChronoFit Smart Watch",
        "description": "AMOLED fitness smartwatch with heart-rate tracking, sleep insights, and 7-day battery.",
        "category": "Wearables",
        "price": 3499,
        "stock": 15,
        "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
        "featured": True,
        "specs": {"display": "1.43-inch AMOLED", "battery": "7 days", "waterproof": "5ATM"},
    },
    {
        "name": "Nordic Ceramic Desk Lamp",
        "description": "Warm diffused LED desk lamp with touch dimmer for clean, glare-free workspaces.",
        "category": "Home",
        "price": 1499,
        "stock": 20,
        "image_url": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
        "featured": False,
        "specs": {"color_temp": "3000K-5000K", "power": "10W LED", "dimmable": "3 levels"},
    },
    {
        "name": "PureBrew Insulated Tumbler",
        "description": "Double-wall stainless steel travel tumbler that keeps drinks hot for 8 hours or cold for 16 hours.",
        "category": "Home",
        "price": 899,
        "stock": 40,
        "image_url": "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=80",
        "featured": False,
        "specs": {"capacity": "450ml", "material": "304 Stainless Steel", "bpa_free": "Yes"},
    },
    {
        "name": "PulseBeat Portable Bluetooth Speaker",
        "description": "360-degree room-filling stereo sound with IPX6 splash protection and 12-hour playtime.",
        "category": "Audio",
        "price": 2299,
        "stock": 22,
        "image_url": "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80",
        "featured": False,
        "specs": {"battery": "12 hours", "waterproof": "IPX6", "output": "16W"},
    },
    {
        "name": "KeyCraft Compact Mechanical Keyboard",
        "description": "75% wireless mechanical keyboard with tactile brown switches and multi-device Bluetooth.",
        "category": "Tech",
        "price": 3999,
        "stock": 14,
        "image_url": "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
        "featured": False,
        "specs": {"layout": "75% compact", "switches": "Tactile Brown", "connectivity": "USB-C & Bluetooth"},
    },
    {
        "name": "VoltDock 3-in-1 Wireless Charger",
        "description": "Fast magnetic wireless charging stand for phone, earbuds, and smartwatch.",
        "category": "Tech",
        "price": 1899,
        "stock": 30,
        "image_url": "https://images.unsplash.com/photo-1586816879360-004f5b0c51e5?auto=format&fit=crop&w=800&q=80",
        "featured": False,
        "specs": {"output": "15W Qi Fast Charge", "input": "USB-C PD", "foldable": "Yes"},
    },
    {
        "name": "Solace Polarized Wayfarer Sunglasses",
        "description": "Lightweight UV400 polarized sunglasses with scratch-resistant matte frame.",
        "category": "Accessories",
        "price": 1199,
        "stock": 35,
        "image_url": "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80",
        "featured": False,
        "specs": {"protection": "UV400 Polarized", "frame": "TR90 Matte", "weight": "24g"},
    },
    {
        "name": "Stride Band Fitness Tracker",
        "description": "Ultra-slim activity band with step counter, SpO2 monitor, and 14-day battery.",
        "category": "Wearables",
        "price": 1699,
        "stock": 28,
        "image_url": "https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?auto=format&fit=crop&w=800&q=80",
        "featured": False,
        "specs": {"battery": "14 days", "waterproof": "5ATM", "weight": "18g"},
    },
    {
        "name": "LinenDesk Minimalist Felt Desk Mat",
        "description": "Soft merino-blend desk pad that organizes your keyboard, mouse, and notebook cleanly.",
        "category": "Home",
        "price": 799,
        "stock": 45,
        "image_url": "https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=800&q=80",
        "featured": False,
        "specs": {"size": "80cm x 40cm", "material": "Wool Felt", "anti_slip": "Yes"},
    },
]


def seed_firestore() -> None:
    db = get_firestore_db()
    update_store_settings(DEFAULT_STORE_SETTINGS)

    existing_names = {
        (doc.to_dict() or {}).get("name")
        for doc in db.collection("products").stream()
    }

    added = 0
    for product in SAMPLE_PRODUCTS:
        if product["name"] in existing_names:
            continue
        created = create_product(product)
        added += 1
        print(f"Seeded product: {created['name']} ({created['id']})")

    if added == 0:
        print("All sample products already exist in Firestore.")


if __name__ == "__main__":
    seed_firestore()
