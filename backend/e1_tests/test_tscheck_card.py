import httpx
from conftest import API, login
def test_client_card_rules():
    h,u=login("client@yurei.fr","Client2026!"); orig=u["card"]
    try:
        r=httpx.put(f"{API}/me/profile",json={"card":{"color":"graphite","finish":"mat"}},headers=h); assert r.status_code==200,r.text
        assert httpx.get(f"{API}/auth/me",headers=h).json()["card"]["color"]=="graphite"
        for c in ({"color":"anthracite","finish":"mat"},{"color":"albatre","finish":"satine"},{"color":"albatre","finish":"gaufre"}):
            assert httpx.put(f"{API}/me/profile",json={"card":c},headers=h).status_code==403
    finally: httpx.put(f"{API}/me/profile",json={"card":orig},headers=h)
def test_legacy_card():
    h,u=login("legacy@yurei.fr","Legacy2026!")
    assert u["card"]=={"color":"anthracite","finish":"gaufre"},u["card"]
    r=httpx.put(f"{API}/me/profile",json={"card":u["card"]},headers=h); assert r.status_code==200
