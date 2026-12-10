import httpx, pytest
API="http://localhost:8001/api"
def login(email,pw):
    r=httpx.post(f"{API}/auth/login",json={"email":email,"password":pw},timeout=20); assert r.status_code==200,r.text
    return {"Authorization":"Bearer "+r.json()["token"]}, r.json()["user"]
