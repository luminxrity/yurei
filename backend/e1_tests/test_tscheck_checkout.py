import httpx
from conftest import API, login
def test_checkout_stripe():
    h,_=login("client@yurei.fr","Client2026!")
    r=httpx.post(f"{API}/checkout",json={"items":[{"slug":"pull-essential","colorway":"noir","size":"M","qty":1}],"origin_url":"http://localhost:3000"},headers=h,timeout=40)
    assert r.status_code==200,r.text; assert "stripe.com" in str(r.json()),r.text[:300]
def test_checkout_unauth():
    assert httpx.post(f"{API}/checkout",json={"items":[],"origin_url":"x"}).status_code==401
