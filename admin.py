import os, re, json, time, hmac, hashlib, secrets, sqlite3
from http.cookies import SimpleCookie
from urllib.parse import urlparse

def db_path():
    configured = os.environ.get("SAVE_DB_PATH")
    if configured: return configured
    if os.path.isdir("/data") and os.access("/data", os.W_OK): return "/data/joglume-save-cloud.sqlite3"
    return os.path.join(os.path.dirname(__file__), "data", "save-cloud.sqlite3")

DB_PATH = db_path()
COOKIE = "joglume_session"

def connect():
    db = sqlite3.connect(DB_PATH, timeout=20)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    return db

def init():
    os.makedirs(os.path.dirname(DB_PATH) or ".", exist_ok=True)
    with connect() as db:
        cols = {r["name"] for r in db.execute("PRAGMA table_info(users)")}
        for name, definition in [
            ("role", "TEXT NOT NULL DEFAULT 'user'"),
            ("password_hash", "TEXT"),
            ("suspended", "INTEGER NOT NULL DEFAULT 0"),
            ("last_login", "INTEGER"),
            ("avatar_data", "TEXT")
        ]:
            if name not in cols: db.execute(f"ALTER TABLE users ADD COLUMN {name} {definition}")
        db.executescript("""
            CREATE TABLE IF NOT EXISTS admin_audit (
                id INTEGER PRIMARY KEY AUTOINCREMENT, actor_id TEXT NOT NULL,
                action TEXT NOT NULL, target_id TEXT, details TEXT NOT NULL DEFAULT '{}',
                created_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS admin_audit_recent ON admin_audit(created_at DESC);
            CREATE TABLE IF NOT EXISTS global_settings (
                key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS auth_attempts (key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, window_start INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS auth_sessions (
                token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL,
                created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS auth_sessions_user ON auth_sessions(user_id);
            CREATE INDEX IF NOT EXISTS auth_sessions_expiry ON auth_sessions(expires_at);
            CREATE TABLE IF NOT EXISTS global_announcements (
                id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL,
                message TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1,
                created_at INTEGER NOT NULL, created_by TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS global_game_overrides (
                game_id TEXT PRIMARY KEY, game_name TEXT NOT NULL, game_type TEXT NOT NULL,
                display_name TEXT, cover_url TEXT, category TEXT, hidden INTEGER NOT NULL DEFAULT 0,
                updated_at INTEGER NOT NULL, updated_by TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS global_sources (
                id TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT NOT NULL, repo TEXT NOT NULL,
                branch TEXT NOT NULL DEFAULT '', path TEXT NOT NULL DEFAULT '',
                platform TEXT NOT NULL DEFAULT 'auto', enabled INTEGER NOT NULL DEFAULT 1,
                recursive INTEGER NOT NULL DEFAULT 1, extensions TEXT NOT NULL DEFAULT '[]',
                updated_at INTEGER NOT NULL, updated_by TEXT NOT NULL
            );
        """)
        from social import init_social
        init_social(db)

def issue_session(db, user_id):
    now = int(time.time())
    db.execute("DELETE FROM auth_sessions WHERE expires_at<=?", (now,))
    token = secrets.token_urlsafe(48)
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    db.execute("INSERT INTO auth_sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)",
               (token_hash, user_id, now, now + 2592000))
    return token

def revoke_session(handler, db):
    header = handler.headers.get("Authorization", "")
    if header.startswith("Bearer "):
        token_hash = hashlib.sha256(header[7:].strip().encode()).hexdigest()
        db.execute("DELETE FROM auth_sessions WHERE token_hash=?", (token_hash,))

def session_user(handler, db):
    header = handler.headers.get("Authorization", "")
    if header.startswith("Bearer "):
        token = header[7:].strip()
        if token:
            token_hash = hashlib.sha256(token.encode()).hexdigest()
            session = db.execute("SELECT user_id,expires_at FROM auth_sessions WHERE token_hash=?", (token_hash,)).fetchone()
            if session and session["expires_at"] >= int(time.time()):
                row = db.execute("SELECT * FROM users WHERE id=?", (session["user_id"],)).fetchone()
                if row and not row["suspended"]:
                    return row
            return None
    jar = SimpleCookie()
    raw_cookie = handler.headers.get("Cookie", "")
    try:
        jar.load(raw_cookie)
        if COOKIE not in jar:
            print("[AUTH-TRACE] cookie_missing", flush=True)
            return None
        user_id, expires, signature = jar[COOKIE].value.rsplit(".", 2)
        row = db.execute("SELECT * FROM users WHERE id=?", (user_id,)).fetchone()
        secret = db.execute("SELECT value FROM settings WHERE key='session_secret'").fetchone()
        if not secret:
            print("[AUTH-TRACE] session_secret_missing", flush=True)
            return None
        payload = f"{user_id}.{expires}"
        expected = hmac.new(secret["value"].encode(), payload.encode(), hashlib.sha256).hexdigest()
        if not row:
            print("[AUTH-TRACE] session_user_missing", flush=True)
            return None
        if int(expires) < int(time.time()):
            print("[AUTH-TRACE] session_expired", flush=True)
            return None
        if not hmac.compare_digest(signature, expected):
            print("[AUTH-TRACE] signature_mismatch", flush=True)
            return None
        return row
    except Exception as error:
        print("[AUTH-TRACE] cookie_parse_error " + type(error).__name__, flush=True)
        return None

def guest_session_user_id(handler, db):
    jar = SimpleCookie()
    try:
        jar.load(handler.headers.get("Cookie", ""))
        name = "joglume_guest_session"
        if name not in jar:
            return None
        user_id, expires, signature = jar[name].value.rsplit(".", 2)
        if not user_id.startswith("guest_") or not expires.isdigit() or int(expires) < int(time.time()):
            return None
        secret = db.execute("SELECT value FROM settings WHERE key='session_secret'").fetchone()
        if not secret:
            return None
        payload = f"{user_id}.{expires}"
        expected = hmac.new(secret["value"].encode(), payload.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected):
            return None
        row = db.execute("SELECT id FROM users WHERE id=? AND provider='guest'", (user_id,)).fetchone()
        return row["id"] if row else None
    except Exception:
        return None

def merge_guest_saves(db, guest_id, account_id):
    if not guest_id or not guest_id.startswith("guest_") or guest_id == account_id:
        return
    rows = db.execute("SELECT * FROM saves WHERE user_id=?", (guest_id,)).fetchall()
    for row in rows:
        current = db.execute("SELECT updated_at FROM saves WHERE user_id=? AND game_id=?", (account_id, row["game_id"])).fetchone()
        if not current or row["updated_at"] > current["updated_at"]:
            db.execute("""INSERT INTO saves(user_id,game_id,game_name,platform,filename,data,updated_at)
                VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,game_id) DO UPDATE SET
                game_name=excluded.game_name,platform=excluded.platform,filename=excluded.filename,
                data=excluded.data,updated_at=excluded.updated_at""",
                (account_id,row["game_id"],row["game_name"],row["platform"],row["filename"],row["data"],row["updated_at"]))
    db.execute("INSERT INTO save_versions(user_id,game_id,filename,data,created_at) SELECT ?,game_id,filename,data,created_at FROM save_versions WHERE user_id=?",
               (account_id,guest_id))
    db.execute("DELETE FROM users WHERE id=?", (guest_id,))

def owner_emails():
    values = [os.environ.get("OWNER_EMAIL", "")]
    values.extend(os.environ.get("OWNER_EMAILS", "").split(","))
    return {value.strip().lower() for value in values if value.strip()}

def role_for(user):
    if not user: return "guest"
    email = (user["email"] or "").strip().lower()
    if email and email in owner_emails():
        return "owner"
    return user["role"] or "user"

def cookie_for(db, user_id):
    secret = db.execute("SELECT value FROM settings WHERE key='session_secret'").fetchone()["value"]
    expires = int(time.time()) + 2592000
    payload = f"{user_id}.{expires}"
    sig = hmac.new(secret.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}.{sig}"

def send(handler, payload, status=200, cookie=None, clear=False):
    data = json.dumps(payload, ensure_ascii=False).encode()
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Cache-Control", "no-store")
    handler.send_header("Content-Length", str(len(data)))
    if cookie:
        secure = "; Secure" if handler.headers.get("X-Forwarded-Proto") == "https" or "up.railway.app" in handler.headers.get("Host", "") else ""
        handler.send_header("Set-Cookie", f"{COOKIE}={cookie}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000{secure}")
    if clear:
        secure = "; Secure" if handler.headers.get("X-Forwarded-Proto") == "https" or "up.railway.app" in handler.headers.get("Host", "") else ""
        handler.send_header("Set-Cookie", f"{COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0{secure}")
    handler.end_headers()
    handler.wfile.write(data)

def body(handler):
    length = int(handler.headers.get("Content-Length", "0"))
    if length <= 0 or length > 400000: raise ValueError("Solicitação inválida.")
    data = json.loads(handler.rfile.read(length).decode("utf-8"))
    if not isinstance(data, dict): raise ValueError("Dados inválidos.")
    return data

def audit(db, actor, action, target=None, details=None):
    db.execute("INSERT INTO admin_audit(actor_id,action,target_id,details,created_at) VALUES(?,?,?,?,?)",
               (actor, action, target, json.dumps(details or {}, ensure_ascii=False), int(time.time())))

def password_hash(password, salt=None):
    salt = salt or secrets.token_bytes(16)
    derived = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 310000)
    return "pbkdf2$310000$" + salt.hex() + "$" + derived.hex()

def verify_password(password, encoded):
    try:
        kind, rounds, salt, expected = encoded.split("$")
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), int(rounds)).hex()
        return kind == "pbkdf2" and hmac.compare_digest(actual, expected)
    except Exception: return False

def self_test():
    init()
    with connect() as db:
        db.execute("SAVEPOINT joglume_auth_self_test")
        try:
            now = int(time.time())
            account_id = "auth_test_" + secrets.token_hex(8)
            admin_id = "auth_test_admin_" + secrets.token_hex(8)
            suspended_id = "auth_test_suspended_" + secrets.token_hex(8)
            guest_id = "guest_auth_test_" + secrets.token_hex(8)
            db.execute("INSERT INTO users(id,provider,created_at) VALUES(?,'email',?)", (account_id, now))
            db.execute("INSERT INTO users(id,provider,created_at,role) VALUES(?,'email',?,'admin')", (admin_id, now))
            db.execute("INSERT INTO users(id,provider,created_at,suspended) VALUES(?,'email',?,1)", (suspended_id, now))
            db.execute("INSERT INTO users(id,provider,created_at) VALUES(?,'guest',?)", (guest_id, now))

            class TestHandler:
                def __init__(self, authorization="", cookie=""):
                    self.headers = {"Authorization": authorization, "Cookie": cookie}

            token = issue_session(db, account_id)
            authenticated = TestHandler("Bearer " + token)
            account = session_user(authenticated, db)
            if not account or account["id"] != account_id:
                raise RuntimeError("A validação de sessão Bearer falhou.")
            if role_for(db.execute("SELECT * FROM users WHERE id=?", (admin_id,)).fetchone()) != "admin":
                raise RuntimeError("A identificação do administrador falhou.")
            suspended_token = issue_session(db, suspended_id)
            if session_user(TestHandler("Bearer " + suspended_token), db):
                raise RuntimeError("O bloqueio de conta suspensa falhou.")
            db.execute("UPDATE auth_sessions SET expires_at=? WHERE token_hash=?",
                       (now - 1, hashlib.sha256(token.encode()).hexdigest()))
            if session_user(authenticated, db):
                raise RuntimeError("A expiração de sessão falhou.")
            revoke_session(TestHandler("Bearer " + suspended_token), db)
            if db.execute("SELECT 1 FROM auth_sessions WHERE token_hash=?",
                          (hashlib.sha256(suspended_token.encode()).hexdigest(),)).fetchone():
                raise RuntimeError("A revogação de sessão falhou.")

            secret = db.execute("SELECT value FROM settings WHERE key='session_secret'").fetchone()["value"]
            expires = now + 300
            payload = f"{guest_id}.{expires}"
            signature = hmac.new(secret.encode(), payload.encode(), hashlib.sha256).hexdigest()
            guest_cookie = f"joglume_guest_session={payload}.{signature}"
            if guest_session_user_id(TestHandler(cookie=guest_cookie), db) != guest_id:
                raise RuntimeError("A validação de sessão visitante falhou.")

            db.execute("INSERT INTO saves(user_id,game_id,game_name,platform,filename,data,updated_at) VALUES(?,?,?,?,?,?,?)",
                       (guest_id,"auth_test_game","Teste","test","test.sav",sqlite3.Binary(b"auth-test"),now))
            db.execute("INSERT INTO save_versions(user_id,game_id,filename,data,created_at) VALUES(?,?,?,?,?)",
                       (guest_id,"auth_test_game","test.sav",sqlite3.Binary(b"auth-version"),now))
            merge_guest_saves(db, guest_id, account_id)
            migrated = db.execute("SELECT data FROM saves WHERE user_id=? AND game_id=?",
                                  (account_id,"auth_test_game")).fetchone()
            version = db.execute("SELECT data FROM save_versions WHERE user_id=? AND game_id=?",
                                 (account_id,"auth_test_game")).fetchone()
            if not migrated or bytes(migrated["data"]) != b"auth-test" or not version:
                raise RuntimeError("A migração dos saves do visitante falhou.")

            encoded = password_hash("JoglumeAuthSelfTest!2026")
            if not verify_password("JoglumeAuthSelfTest!2026", encoded):
                raise RuntimeError("A verificação de senha falhou.")
            if verify_password("senha-incorreta", encoded):
                raise RuntimeError("A rejeição de senha incorreta falhou.")

            owner_email = os.environ.get("OWNER_EMAIL", "").strip().lower()
            if owner_email:
                owner_id = "auth_test_owner_" + secrets.token_hex(8)
                db.execute("INSERT INTO users(id,provider,email,created_at) VALUES(?,'google',?,?)",
                           (owner_id,owner_email,now))
                owner = db.execute("SELECT * FROM users WHERE id=?", (owner_id,)).fetchone()
                if role_for(owner) != "owner":
                    raise RuntimeError("A identificação do proprietário falhou.")

            db.execute("ROLLBACK TO joglume_auth_self_test")
            db.execute("RELEASE joglume_auth_self_test")
        except Exception:
            db.execute("ROLLBACK TO joglume_auth_self_test")
            db.execute("RELEASE joglume_auth_self_test")
            raise
    return True

def handle(handler, method, path):
    init()
    if not handler.headers.get("Origin") or urlparse(handler.headers.get("Origin")).netloc.lower() != handler.headers.get("Host", "").lower():
        if method != "GET": return send(handler, {"error":"Origem não autorizada."}, 403)
    with connect() as db:
        user = session_user(handler, db)
        role = role_for(user)
        from social import handle_social
        if path.startswith("/api/social/"):
            return handle_social(handler,method,path,db,user,role,send,body,audit)
        if user and user["suspended"]:
            return send(handler, {"error":"Esta conta está suspensa."}, 403, clear=True)
        if method == "GET" and path == "/api/account/session":
            if not user or user["provider"] == "guest": return send(handler, {"signedIn":False,"role":"guest"})
            return send(handler, {"signedIn":True,"userId":user["id"],"email":user["email"],"displayName":user["display_name"],"avatarData":user["avatar_data"],"provider":user["provider"],"role":role})
        if method == "POST" and path == "/api/account/profile":
            if not user or user["provider"] == "guest": return send(handler, {"error":"Entre na sua conta para editar o perfil."}, 401)
            try: data = body(handler)
            except Exception as e: return send(handler, {"error":str(e)}, 400)
            display_name = str(data.get("displayName") or "").strip()[:60]
            avatar_data = data.get("avatarData")
            if not display_name: return send(handler, {"error":"Informe um nome para o perfil."}, 400)
            if avatar_data is not None:
                if not isinstance(avatar_data,str) or len(avatar_data)>280000 or not re.fullmatch(r"data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+",avatar_data):
                    return send(handler, {"error":"Imagem inválida. Escolha uma foto JPG, PNG ou WebP de até 200 KB."}, 400)
                try:
                    import base64
                    image_bytes=base64.b64decode(avatar_data.split(",",1)[1],validate=True)
                except Exception: return send(handler, {"error":"Não foi possível processar a foto."}, 400)
                if not image_bytes or len(image_bytes)>200*1024: return send(handler, {"error":"A foto deve ter no máximo 200 KB."}, 400)
                if not (image_bytes.startswith(bytes.fromhex("ffd8ff")) or image_bytes.startswith(bytes.fromhex("89504e470d0a1a0a")) or (image_bytes[:4]==b"RIFF" and image_bytes[8:12]==b"WEBP")):
                    return send(handler, {"error":"O arquivo enviado não é uma imagem válida."}, 400)
            db.execute("UPDATE users SET display_name=?, avatar_data=COALESCE(?,avatar_data) WHERE id=?",(display_name,avatar_data,user["id"]))
            audit(db,user["id"],"account.profile.update",user["id"],{"avatarChanged":avatar_data is not None})
            updated=db.execute("SELECT * FROM users WHERE id=?",(user["id"],)).fetchone()
            return send(handler,{"ok":True,"displayName":updated["display_name"],"avatarData":updated["avatar_data"]})
        if method == "POST" and path in ("/api/account/register", "/api/account/login"):
            guest_id = guest_session_user_id(handler, db)
            try: data = body(handler)
            except Exception as e: return send(handler, {"error":str(e)}, 400)
            email = str(data.get("email") or "").strip().lower()
            password = data.get("password")
            if not re.fullmatch(r"[^\s@]{1,100}@[^\s@]{1,150}\.[^\s@]{2,30}", email) or not isinstance(password,str) or len(password) < 8 or len(password) > 200:
                return send(handler, {"error":"Informe um e-mail válido e uma senha com pelo menos 8 caracteres."}, 400)
            if email == os.environ.get("OWNER_EMAIL","").strip().lower():
                return send(handler, {"error":"Esta conta principal deve entrar pelo Google."}, 403)
            if path.endswith("register"):
                if user and not user["id"].startswith("guest_"): return send(handler, {"error":"Saia da conta atual antes de criar outra."}, 409)
                existing = db.execute("SELECT id FROM users WHERE lower(email)=? AND provider!='guest'",(email,)).fetchone()
                if existing: return send(handler, {"error":"Já existe uma conta com este e-mail."}, 409)
                uid = "email_" + secrets.token_urlsafe(24)
                now = int(time.time())
                db.execute("INSERT INTO users(id,provider,provider_sub,email,display_name,created_at,role,password_hash,last_login) VALUES(?,'email',?,?,?,?, 'user',?,?)",
                           (uid,email,email,email.split("@")[0][:120],now,password_hash(password),now))
                audit(db,uid,"account.register",uid,{"provider":"email"})
            else:
                ip = handler.client_address[0] if handler.client_address else "unknown"
                attempt_key = hashlib.sha256((email + "|" + ip).encode()).hexdigest()
                now = int(time.time())
                attempt = db.execute("SELECT attempts,window_start FROM auth_attempts WHERE key=?",(attempt_key,)).fetchone()
                if attempt and now - attempt["window_start"] < 900 and attempt["attempts"] >= 10:
                    return send(handler, {"error":"Muitas tentativas. Aguarde 15 minutos e tente novamente."}, 429)
                any_provider = db.execute("SELECT * FROM users WHERE lower(email)=? AND provider!='guest' ORDER BY CASE WHEN provider='google' THEN 0 ELSE 1 END LIMIT 1",(email,)).fetchone()
                if any_provider and any_provider["provider"] == "google":
                    return send(handler, {"error":"Este e-mail já possui uma conta vinculada ao Google. Entre usando a opção Continuar com Google."}, 409)
                row = any_provider if any_provider and any_provider["provider"] == "email" else None
                if row and row["suspended"]:
                    return send(handler, {"error":"Esta conta está suspensa. Entre em contato com a equipe do Joglume."}, 403)
                if not row or not row["password_hash"] or not verify_password(password,row["password_hash"]):
                    if attempt and now - attempt["window_start"] < 900:
                        db.execute("UPDATE auth_attempts SET attempts=attempts+1 WHERE key=?",(attempt_key,))
                    else:
                        db.execute("INSERT INTO auth_attempts(key,attempts,window_start) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=1,window_start=excluded.window_start",(attempt_key,now))
                    return send(handler, {"error":"E-mail ou senha incorretos."}, 401)
                db.execute("DELETE FROM auth_attempts WHERE key=?",(attempt_key,))
                uid = row["id"]
                db.execute("UPDATE users SET last_login=? WHERE id=?",(now,uid))
                audit(db,uid,"account.login",uid,{"provider":"email"})
            # Transfere o progresso do visitante para a conta antes de criar a sessão.
            if guest_id:
                merge_guest_saves(db, guest_id, uid)
            # Sessão opaca persistida no banco: não depende de o navegador aceitar cookies.
            db.commit()
            token = issue_session(db, uid)
            db.commit()
            signed_user = db.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
            return send(handler, {"signedIn":True,"role":role_for(signed_user),"sessionToken":token,
                                  "userId":uid,"email":signed_user["email"],
                                  "displayName":signed_user["display_name"],"provider":signed_user["provider"]},
                        cookie=cookie_for(db,uid))
        if method == "POST" and path == "/api/account/logout":
            revoke_session(handler, db)
            db.commit()
            return send(handler, {"signedOut":True}, clear=True)
        if path.startswith("/api/admin/"):
            if role not in ("owner","admin"):
                return send(handler, {"error":"Acesso restrito à equipe do Joglume."}, 403)
            if method == "GET" and path == "/api/admin/sources":
                rows = db.execute("SELECT * FROM global_sources ORDER BY name COLLATE NOCASE").fetchall()
                return send(handler, {"sources":[{**dict(x),"extensions":json.loads(x["extensions"] or "[]")} for x in rows]})
            if method == "POST" and path == "/api/admin/source":
                try: data = body(handler)
                except Exception as e: return send(handler, {"error":str(e)}, 400)
                source_id = re.sub(r"[^a-z0-9_-]", "-", str(data.get("id") or "").lower())[:80].strip("-")
                action = data.get("action", "save")
                if not source_id: return send(handler,{"error":"Identificador da fonte inválido."},400)
                if action == "delete":
                    db.execute("DELETE FROM global_sources WHERE id=?",(source_id,))
                    audit(db,user["id"],"source.delete",source_id)
                    return send(handler,{"ok":True})
                name = str(data.get("name") or "").strip()[:120]
                owner = str(data.get("owner") or "").strip()[:100]
                repo_name = str(data.get("repo") or "").strip()[:100]
                branch = str(data.get("branch") or "").strip()[:100]
                path_value = str(data.get("path") or "").strip().strip("/")[:300]
                platform = str(data.get("platform") or "auto").strip()[:30]
                enabled = 1 if data.get("enabled",True) else 0
                recursive = 1 if data.get("recursive",True) else 0
                extensions = data.get("extensions") or []
                if not name or not re.fullmatch(r"[A-Za-z0-9_.-]+",owner) or not re.fullmatch(r"[A-Za-z0-9_.-]+",repo_name):
                    return send(handler,{"error":"Informe nome, proprietário e repositório GitHub válidos."},400)
                if not isinstance(extensions,list) or any(not re.fullmatch(r"[a-z0-9]{1,8}",str(x).lower()) for x in extensions):
                    return send(handler,{"error":"Extensões inválidas."},400)
                db.execute("""INSERT INTO global_sources(id,name,owner,repo,branch,path,platform,enabled,recursive,extensions,updated_at,updated_by)
                    VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
                    name=excluded.name,owner=excluded.owner,repo=excluded.repo,branch=excluded.branch,path=excluded.path,
                    platform=excluded.platform,enabled=excluded.enabled,recursive=excluded.recursive,
                    extensions=excluded.extensions,updated_at=excluded.updated_at,updated_by=excluded.updated_by""",
                    (source_id,name,owner,repo_name,branch,path_value,platform,enabled,recursive,json.dumps([str(x).lower() for x in extensions]),int(time.time()),user["id"]))
                audit(db,user["id"],"source.save",source_id,{"name":name,"repo":owner+"/"+repo_name})
                return send(handler,{"ok":True})
            if method == "GET" and path == "/api/admin/games":
                rows = db.execute("SELECT * FROM global_game_overrides ORDER BY updated_at DESC").fetchall()
                return send(handler, {"overrides":[dict(x) for x in rows]})
            if method == "POST" and path == "/api/admin/game":
                try: data = body(handler)
                except Exception as e: return send(handler, {"error":str(e)}, 400)
                game_id = str(data.get("gameId") or "").strip()[:200]
                game_name = str(data.get("gameName") or "").strip()[:200]
                game_type = str(data.get("gameType") or "").strip()[:40]
                action = data.get("action", "save")
                if not game_id or not game_name or not game_type:
                    return send(handler, {"error":"Selecione um jogo válido."}, 400)
                if action == "delete":
                    db.execute("DELETE FROM global_game_overrides WHERE game_id=?", (game_id,))
                    audit(db,user["id"],"catalog.override.delete",game_id,{"name":game_name})
                    return send(handler,{"ok":True})
                display_name = str(data.get("displayName") or "").strip()[:200] or None
                cover_url = str(data.get("coverUrl") or "").strip()[:2000] or None
                category = str(data.get("category") or "").strip()[:60] or None
                hidden = 1 if data.get("hidden") else 0
                if cover_url and not re.match(r"^https?://", cover_url, re.I):
                    return send(handler,{"error":"A capa precisa ser um endereço HTTP ou HTTPS."},400)
                db.execute("""INSERT INTO global_game_overrides(game_id,game_name,game_type,display_name,cover_url,category,hidden,updated_at,updated_by)
                    VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(game_id) DO UPDATE SET
                    game_name=excluded.game_name,game_type=excluded.game_type,display_name=excluded.display_name,
                    cover_url=excluded.cover_url,category=excluded.category,hidden=excluded.hidden,
                    updated_at=excluded.updated_at,updated_by=excluded.updated_by""",
                    (game_id,game_name,game_type,display_name,cover_url,category,hidden,int(time.time()),user["id"]))
                audit(db,user["id"],"catalog.override.save",game_id,{"name":game_name,"hidden":bool(hidden)})
                return send(handler,{"ok":True})
            if method == "GET" and path == "/api/admin/overview":
                users = db.execute("SELECT COUNT(*) n FROM users WHERE provider!='guest'").fetchone()["n"]
                active = db.execute("SELECT COUNT(*) n FROM users WHERE last_login>=?",(int(time.time())-30*86400,)).fetchone()["n"]
                saves = db.execute("SELECT COUNT(*) n FROM saves").fetchone()["n"]
                logs = db.execute("SELECT a.*,u.email,u.display_name FROM admin_audit a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 30").fetchall()
                return send(handler,{"role":role,"metrics":{"users":users,"active30d":active,"saves":saves},"audit":[dict(x) for x in logs]})
            if method == "GET" and path == "/api/admin/users":
                rows = db.execute("SELECT id,email,display_name,provider,role,suspended,created_at,last_login FROM users WHERE provider!='guest' ORDER BY created_at DESC LIMIT 500").fetchall()
                return send(handler,{"users":[dict(x) for x in rows]})
            if method == "POST" and path == "/api/admin/user":
                if role != "owner": return send(handler,{"error":"Somente o dono pode alterar permissões."},403)
                try: data=body(handler)
                except Exception as e: return send(handler,{"error":str(e)},400)
                target=str(data.get("userId") or "")
                action=data.get("action")
                target_user=db.execute("SELECT * FROM users WHERE id=?",(target,)).fetchone()
                if not target_user: return send(handler,{"error":"Usuário não encontrado."},404)
                if role_for(target_user)=="owner": return send(handler,{"error":"A conta do dono não pode ser modificada."},403)
                if action=="promote":
                    db.execute("UPDATE users SET role='admin' WHERE id=?",(target,))
                elif action=="demote":
                    db.execute("UPDATE users SET role='user' WHERE id=?",(target,))
                elif action=="suspend":
                    db.execute("UPDATE users SET suspended=1 WHERE id=?",(target,))
                    db.execute("DELETE FROM auth_sessions WHERE user_id=?",(target,))
                elif action=="reactivate":
                    db.execute("UPDATE users SET suspended=0 WHERE id=?",(target,))
                elif action=="ban":
                    db.execute("DELETE FROM users WHERE id=?",(target,))
                else: return send(handler,{"error":"Ação inválida."},400)
                audit(db,user["id"],"user."+action,target,{"email":target_user["email"]})
                return send(handler,{"ok":True})
            if method == "POST" and path == "/api/admin/announcement":
                if role != "owner": return send(handler,{"error":"Somente o dono pode publicar avisos."},403)
                try: data=body(handler)
                except Exception as e: return send(handler,{"error":str(e)},400)
                title=str(data.get("title") or "").strip()[:120]
                message=str(data.get("message") or "").strip()[:1000]
                if not title or not message: return send(handler,{"error":"Preencha título e mensagem."},400)
                db.execute("INSERT INTO global_announcements(title,message,created_at,created_by) VALUES(?,?,?,?)",(title,message,int(time.time()),user["id"]))
                audit(db,user["id"],"announcement.create",None,{"title":title})
                return send(handler,{"ok":True})
            if method == "GET" and path == "/api/admin/announcements":
                rows=db.execute("SELECT id,title,message,active,created_at FROM global_announcements ORDER BY id DESC LIMIT 50").fetchall()
                return send(handler,{"announcements":[dict(x) for x in rows]})
            if method == "POST" and path == "/api/admin/announcement/delete":
                if role != "owner": return send(handler,{"error":"Somente o dono pode remover avisos."},403)
                try: data=body(handler)
                except Exception as e: return send(handler,{"error":str(e)},400)
                aid=int(data.get("id") or 0)
                db.execute("DELETE FROM global_announcements WHERE id=?",(aid,))
                audit(db,user["id"],"announcement.delete",str(aid))
                return send(handler,{"ok":True})
            return send(handler,{"error":"Endpoint administrativo não encontrado."},404)
    return False
