from fastapi.testclient import TestClient
from app.main import app
from app.agents.shopping_agent import shopping_agent, WELCOME_MESSAGE
from app.agents.tools import get_customer_orders, track_order

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_welcome_endpoint():
    res = client.get("/chat/welcome")
    assert res.status_code == 200
    data = res.json()
    assert data["message"] == WELCOME_MESSAGE
    assert len(data["suggested_questions"]) > 0


def test_settings_endpoint():
    res = client.get("/settings")
    assert res.status_code == 200
    assert "return_policy" in res.json()["settings"]


def test_products_limit_200():
    res = client.get("/products?limit=200")
    assert res.status_code in (200, 503)


def test_all_ai_tools_registered():
    expected = {
        "search_products",
        "get_product_details",
        "check_product_stock",
        "compare_products",
        "get_customer_orders",
        "track_order",
        "get_store_policy",
        "create_support_ticket",
        "escalate_to_human",
        "add_to_cart",
        "remove_from_cart",
        "clear_cart",
    }
    registered = {t["function"]["name"] for t in shopping_agent.tool_schemas}
    assert expected == registered


def test_guest_session_orders_and_admin_accessible():
    headers = {"X-Shopora-Session": "pytest-session"}
    assert client.get("/orders", headers=headers).status_code in (200, 503)
    assert client.get("/conversations", headers=headers).status_code in (200, 503)
    assert client.get("/admin/overview").status_code in (200, 503)


def test_order_tools_require_user_context():
    orders_res = get_customer_orders(user_context=None)
    assert orders_res["authenticated"] is False
    track_res = track_order(order_id="SHP-1234", user_context=None)
    assert track_res["authenticated"] is False
