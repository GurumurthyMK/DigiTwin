"""Identity flow: register, login, session, logout, guards, validation."""

EMAIL = "ada@example.com"
PASSWORD = "correct-horse-2026"


def register(client, email=EMAIL, password=PASSWORD, name="Ada"):
    return client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "name": name},
    )


def test_register_and_me(client):
    res = register(client)
    assert res.status_code == 201, res.text
    token = res.json()["access_token"]
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == EMAIL


def test_register_duplicate_email_conflicts(client):
    assert register(client).status_code == 201
    dup = register(client)
    assert dup.status_code == 409


def test_register_validation(client):
    bad_password = register(client, email="new@example.com", password="short")
    assert bad_password.status_code == 422
    bad_email = register(client, email="not-an-email")
    assert bad_email.status_code == 422


def test_login_round_trip_and_wrong_password(client):
    assert register(client).status_code == 201
    ok = client.post("/api/v1/auth/login", json={"email": EMAIL, "password": PASSWORD})
    assert ok.status_code == 200
    assert ok.json()["user"]["email"] == EMAIL
    wrong = client.post(
        "/api/v1/auth/login", json={"email": EMAIL, "password": "nope-nope-nope"}
    )
    assert wrong.status_code == 401


def test_protected_routes_reject_anonymous_and_bad_tokens(client):
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/twin").status_code == 401
    bad = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer garbage"})
    assert bad.status_code == 401


def test_logout_acknowledges_session(client):
    token = register(client).json()["access_token"]
    res = client.post(
        "/api/v1/auth/logout", headers={"Authorization": f"Bearer {token}"}
    )
    assert res.status_code == 200
    assert res.json()["ok"] is True
    assert client.post("/api/v1/auth/logout").status_code == 401
