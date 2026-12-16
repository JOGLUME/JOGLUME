import time, json, secrets, re, base64

def init_social(db):
    db.executescript("""
    CREATE TABLE IF NOT EXISTS social_friendships(id INTEGER PRIMARY KEY AUTOINCREMENT, requester TEXT NOT NULL, addressee TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, UNIQUE(requester,addressee));
    CREATE INDEX IF NOT EXISTS social_friend_lookup ON social_friendships(requester,status,addressee);
    CREATE TABLE IF NOT EXISTS social_blocks(blocker TEXT NOT NULL, blocked TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY(blocker,blocked));
    CREATE TABLE IF NOT EXISTS social_presence(user_id TEXT PRIMARY KEY,last_seen INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'online');
    CREATE TABLE IF NOT EXISTS social_conversations(id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT, created_by TEXT NOT NULL, created_at INTEGER NOT NULL, last_message_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS social_conversation_members(conversation_id TEXT NOT NULL,user_id TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'member',joined_at INTEGER NOT NULL,last_read_at INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(conversation_id,user_id));
    CREATE TABLE IF NOT EXISTS social_messages(id INTEGER PRIMARY KEY AUTOINCREMENT,conversation_id TEXT NOT NULL,sender_id TEXT NOT NULL,content TEXT NOT NULL DEFAULT '',image_data TEXT,created_at INTEGER NOT NULL,deleted INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS social_messages_recent ON social_messages(conversation_id,id DESC);
    CREATE TABLE IF NOT EXISTS social_message_reads(message_id INTEGER NOT NULL,user_id TEXT NOT NULL,read_at INTEGER NOT NULL,PRIMARY KEY(message_id,user_id));
    CREATE TABLE IF NOT EXISTS social_user_settings(user_id TEXT PRIMARY KEY,read_receipts INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS social_group_invites(id TEXT PRIMARY KEY,conversation_id TEXT NOT NULL,inviter_id TEXT NOT NULL,invitee_id TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS social_activities(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id TEXT NOT NULL,kind TEXT NOT NULL,text TEXT NOT NULL,game_id TEXT,created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS social_game_invites(id TEXT PRIMARY KEY,sender_id TEXT NOT NULL,receiver_id TEXT NOT NULL,game_id TEXT NOT NULL,game_name TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS social_achievements(user_id TEXT NOT NULL,achievement TEXT NOT NULL,unlocked_at INTEGER NOT NULL,PRIMARY KEY(user_id,achievement));
    CREATE TABLE IF NOT EXISTS social_voice_signals(id INTEGER PRIMARY KEY AUTOINCREMENT,room_id TEXT NOT NULL,sender_id TEXT NOT NULL,recipient_id TEXT NOT NULL,kind TEXT NOT NULL,payload TEXT NOT NULL,created_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS social_voice_recent ON social_voice_signals(room_id,recipient_id,id);
    """)
    columns={x["name"] for x in db.execute("PRAGMA table_info(social_conversations)").fetchall()}
    if "description" not in columns: db.execute("ALTER TABLE social_conversations ADD COLUMN description TEXT NOT NULL DEFAULT ''")
    db.execute("CREATE INDEX IF NOT EXISTS social_presence_seen ON social_presence(last_seen)")

def _user(db, uid):
    r=db.execute("SELECT id,display_name,avatar_data FROM users WHERE id=? AND provider!='guest' AND suspended=0",(uid,)).fetchone()
    if not r:return None
    p=db.execute("SELECT last_seen,status FROM social_presence WHERE user_id=?",(uid,)).fetchone()
    return {"id":r["id"],"name":r["display_name"] or "Jogador","avatar":r["avatar_data"],"online":bool(p and p["status"]!="offline" and int(time.time())-p["last_seen"]<90),"presenceStatus":p["status"] if p else "offline"}

def _blocked(db,a,b):
    return bool(db.execute("SELECT 1 FROM social_blocks WHERE (blocker=? AND blocked=?) OR (blocker=? AND blocked=?)",(a,b,b,a)).fetchone())

def _members(db,cid):
    return [dict(x) for x in db.execute("SELECT user_id,role,joined_at,last_read_at FROM social_conversation_members WHERE conversation_id=?",(cid,)).fetchall()]

def handle_social(handler,method,path,db,user,role,send,body,audit):
    if not path.startswith("/api/social/"): return False
    if not user or user["provider"]=="guest": return send(handler,{"error":"Entre na sua conta para usar os recursos sociais."},401)
    me=user["id"]; now=int(time.time())
    if method=="POST" and path=="/api/social/presence":
        d=body(handler); requested=str(d.get("status") or "")
        current=db.execute("SELECT status FROM social_presence WHERE user_id=?",(me,)).fetchone()
        presence=requested if requested in ("online","offline") else (current["status"] if current else "online")
        db.execute("INSERT INTO social_presence(user_id,last_seen,status) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET last_seen=excluded.last_seen,status=excluded.status",(me,now,presence))
        return send(handler,{"ok":True,"status":presence})
    if method=="POST" and path=="/api/social/settings":
        d=body(handler); enabled=1 if d.get("readReceipts") is True else 0
        db.execute("INSERT INTO social_user_settings(user_id,read_receipts) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET read_receipts=excluded.read_receipts",(me,enabled))
        return send(handler,{"ok":True,"readReceipts":bool(enabled)})
    if method=="GET" and path=="/api/social/users":
        import urllib.parse
        q=urllib.parse.parse_qs(urllib.parse.urlparse(handler.path).query).get("q",[""])[0].strip()[:60]
        rows=db.execute("SELECT id FROM users WHERE provider!='guest' AND suspended=0 AND id!=? AND (display_name LIKE ? OR email LIKE ?) ORDER BY display_name COLLATE NOCASE LIMIT 20",(me,"%"+q+"%","%"+q+"%")).fetchall()
        return send(handler,{"users":[_user(db,x["id"]) for x in rows if not _blocked(db,me,x["id"])]})
    if method=="GET" and path=="/api/social/bootstrap":
        db.execute("INSERT INTO social_presence(user_id,last_seen,status) VALUES(?,?,'online') ON CONFLICT(user_id) DO UPDATE SET last_seen=excluded.last_seen",(me,now))
        friends=db.execute("""SELECT CASE WHEN f.requester=? THEN f.addressee ELSE f.requester END uid FROM social_friendships f WHERE (f.requester=? OR f.addressee=?) AND f.status='accepted' ORDER BY f.updated_at DESC""",(me,me,me)).fetchall()
        incoming=db.execute("SELECT id,requester,created_at FROM social_friendships WHERE addressee=? AND status='pending' ORDER BY created_at DESC",(me,)).fetchall()
        outgoing=db.execute("SELECT id,addressee,created_at FROM social_friendships WHERE requester=? AND status='pending' ORDER BY created_at DESC",(me,)).fetchall()
        group_invites=db.execute("SELECT id,conversation_id,inviter_id,created_at FROM social_group_invites WHERE invitee_id=? AND status='pending' ORDER BY created_at DESC",(me,)).fetchall()
        game_invites=db.execute("SELECT id,sender_id,game_id,game_name,created_at FROM social_game_invites WHERE receiver_id=? AND status='pending' ORDER BY created_at DESC",(me,)).fetchall()
        conv=db.execute("""SELECT c.id,c.kind,c.title,c.last_message_at,m.last_read_at FROM social_conversation_members m JOIN social_conversations c ON c.id=m.conversation_id WHERE m.user_id=? ORDER BY c.last_message_at DESC LIMIT 100""",(me,)).fetchall()
        conversations=[]
        for c in conv:
            last=db.execute("SELECT id,content,sender_id,created_at FROM social_messages WHERE conversation_id=? AND deleted=0 ORDER BY id DESC LIMIT 1",(c["id"],)).fetchone()
            members=[_user(db,x["user_id"]) for x in _members(db,c["id"])]
            conversations.append({"id":c["id"],"kind":c["kind"],"title":c["title"],"members":[x for x in members if x],"last":dict(last) if last else None,"unread":db.execute("SELECT COUNT(*) n FROM social_messages WHERE conversation_id=? AND id>(SELECT COALESCE(MAX(id),0) FROM social_messages WHERE conversation_id=? AND created_at<=?) AND sender_id!=?",(c["id"],c["id"],c["last_read_at"],me)).fetchone()["n"]})
        groups=[x for x in conversations if x["kind"] in ("group","community")]
        activities=db.execute("SELECT a.id,a.kind,a.text,a.game_id,a.created_at,u.id user_id,u.display_name,u.avatar_data FROM social_activities a JOIN users u ON u.id=a.user_id WHERE a.user_id=? OR a.user_id IN (SELECT CASE WHEN requester=? THEN addressee ELSE requester END FROM social_friendships WHERE (requester=? OR addressee=?) AND status='accepted') ORDER BY a.id DESC LIMIT 40",(me,me,me,me)).fetchall()
        prefs=db.execute("SELECT read_receipts FROM social_user_settings WHERE user_id=?",(me,)).fetchone()
        return send(handler,{"settings":{"readReceipts":bool(prefs["read_receipts"]) if prefs else True},"me":_user(db,me),"friends":[_user(db,x["uid"]) for x in friends],"incoming":[{"id":x["id"],"user":_user(db,x["requester"]),"createdAt":x["created_at"]} for x in incoming],"outgoing":[{"id":x["id"],"user":_user(db,x["addressee"])} for x in outgoing],"groupInvites":[{"id":x["id"],"groupId":x["conversation_id"],"from":_user(db,x["inviter_id"]),"createdAt":x["created_at"]} for x in group_invites],"gameInvites":[{"id":x["id"],"from":_user(db,x["sender_id"]),"gameId":x["game_id"],"gameName":x["game_name"],"createdAt":x["created_at"]} for x in game_invites],"conversations":conversations,"groups":groups,"activities":[dict(x) for x in activities],"blocked":[_user(db,x["blocked"]) for x in db.execute("SELECT blocked FROM social_blocks WHERE blocker=?",(me,)).fetchall()]})
    if method=="POST" and path=="/api/social/friends/request":
        d=body(handler); target=str(d.get("userId") or "")
        if target==me or not _user(db,target) or _blocked(db,me,target):return send(handler,{"error":"Usuário indisponível."},400)
        existing=db.execute("SELECT id,requester,addressee,status FROM social_friendships WHERE (requester=? AND addressee=?) OR (requester=? AND addressee=?)",(me,target,target,me)).fetchone()
        if existing:
            if existing["status"]=="accepted":return send(handler,{"error":"Vocês já são amigos."},409)
            if existing["status"]=="pending":
                if existing["requester"]==target and existing["addressee"]==me:
                    db.execute("UPDATE social_friendships SET status='accepted',updated_at=? WHERE id=?",(now,existing["id"]))
                    db.execute("INSERT OR IGNORE INTO social_achievements(user_id,achievement,unlocked_at) VALUES(?,'Primeira amizade',?)",(me,now))
                    return send(handler,{"ok":True,"acceptedReciprocal":True})
                return send(handler,{"error":"Você já enviou uma solicitação para este jogador."},409)
            db.execute("DELETE FROM social_friendships WHERE id=?",(existing["id"],))
        recent=db.execute("SELECT COUNT(*) n FROM social_friendships WHERE requester=? AND created_at>?",(me,now-60)).fetchone()["n"]
        if recent>=20:return send(handler,{"error":"Você enviou muitas solicitações. Aguarde um minuto."},429)
        db.execute("INSERT INTO social_friendships(requester,addressee,status,created_at,updated_at) VALUES(?,?,'pending',?,?)",(me,target,now,now))
        return send(handler,{"ok":True})
    if method=="POST" and path=="/api/social/friends/respond":
        d=body(handler); fid=int(d.get("requestId") or 0); action=d.get("action")
        row=db.execute("SELECT * FROM social_friendships WHERE id=? AND addressee=? AND status='pending'",(fid,me)).fetchone()
        if not row:return send(handler,{"error":"Solicitação não encontrada."},404)
        if action=="accept":
            db.execute("UPDATE social_friendships SET status='accepted',updated_at=? WHERE id=?",(now,fid))
            db.execute("INSERT OR IGNORE INTO social_achievements(user_id,achievement,unlocked_at) VALUES(?,'Primeira amizade',?)",(me,now))
        elif action=="reject":db.execute("DELETE FROM social_friendships WHERE id=?",(fid,))
        else:return send(handler,{"error":"Ação inválida."},400)
        return send(handler,{"ok":True})
    if method=="POST" and path=="/api/social/friends/remove":
        d=body(handler); target=str(d.get("userId") or "")
        db.execute("DELETE FROM social_friendships WHERE (requester=? AND addressee=?) OR (requester=? AND addressee=?)",(me,target,target,me))
        return send(handler,{"ok":True})
    if method=="POST" and path=="/api/social/block":
        d=body(handler); target=str(d.get("userId") or "")
        if target==me or not _user(db,target):return send(handler,{"error":"Usuário inválido."},400)
        db.execute("INSERT OR IGNORE INTO social_blocks(blocker,blocked,created_at) VALUES(?,?,?)",(me,target,now))
        db.execute("DELETE FROM social_friendships WHERE (requester=? AND addressee=?) OR (requester=? AND addressee=?)",(me,target,target,me))
        return send(handler,{"ok":True})
    if method=="POST" and path=="/api/social/unblock":
        d=body(handler); db.execute("DELETE FROM social_blocks WHERE blocker=? AND blocked=?",(me,str(d.get("userId") or "")))
        return send(handler,{"ok":True})
    if method=="POST" and path=="/api/social/conversations/open":
        d=body(handler); target=str(d.get("userId") or "")
        if target==me or not _user(db,target) or _blocked(db,me,target):return send(handler,{"error":"Não é possível iniciar esta conversa."},400)
        friendship=db.execute("SELECT 1 FROM social_friendships WHERE status='accepted' AND ((requester=? AND addressee=?) OR (requester=? AND addressee=?))",(me,target,target,me)).fetchone()
        if not friendship:return send(handler,{"error":"Adicione esta pessoa como amiga antes de conversar."},403)
        pair=":".join(sorted([me,target]))
        row=db.execute("SELECT id FROM social_conversations WHERE id=?",( "dm_"+__import__("hashlib").sha256(pair.encode()).hexdigest()[:32],)).fetchone()
        cid="dm_"+__import__("hashlib").sha256(pair.encode()).hexdigest()[:32]
        if not row:
            db.execute("INSERT INTO social_conversations(id,kind,created_by,created_at,last_message_at) VALUES(?,'direct',?,?,?)",(cid,me,now,now))
            db.executemany("INSERT INTO social_conversation_members(conversation_id,user_id,role,joined_at) VALUES(?,?,'member',?)",[(cid,me,now),(cid,target,now)])
        return send(handler,{"ok":True,"conversationId":cid})
    if method=="POST" and path=="/api/social/groups/create":
        d=body(handler); title=str(d.get("name") or "").strip()[:60]; desc=str(d.get("description") or "").strip()[:300]; kind="community" if d.get("public") else "group"
        if len(title)<2:return send(handler,{"error":"O nome precisa ter pelo menos 2 caracteres."},400)
        cid="grp_"+secrets.token_urlsafe(18)
        db.execute("INSERT INTO social_conversations(id,kind,title,description,created_by,created_at,last_message_at) VALUES(?,?,?,?,?,?,?)",(cid,kind,title,desc,me,now,now))
        db.execute("INSERT INTO social_conversation_members(conversation_id,user_id,role,joined_at) VALUES(?,?,'owner',?)",(cid,me,now))
        db.execute("INSERT INTO social_activities(user_id,kind,text,created_at) VALUES(?,?,?,?)",(me,"community","criou "+("a comunidade " if kind=="community" else "o grupo ")+title,now))
        return send(handler,{"ok":True,"groupId":cid,"inviteCode":cid})
    if method=="GET" and path=="/api/social/communities":
        rows=db.execute("SELECT c.id,c.title,c.description,c.created_at,COUNT(m.user_id) members FROM social_conversations c LEFT JOIN social_conversation_members m ON m.conversation_id=c.id WHERE c.kind='community' GROUP BY c.id ORDER BY c.created_at DESC LIMIT 50").fetchall()
        return send(handler,{"communities":[dict(x) for x in rows]})
    if method=="POST" and path=="/api/social/groups/join":
        d=body(handler); cid=str(d.get("groupId") or "")
        g=db.execute("SELECT id,kind FROM social_conversations WHERE id=? AND kind IN ('group','community')",(cid,)).fetchone()
        if not g:return send(handler,{"error":"Grupo não encontrado."},404)
        if g["kind"]=="group":
            invite=db.execute("SELECT id FROM social_group_invites WHERE conversation_id=? AND invitee_id=? AND status='pending'",(cid,me)).fetchone()
            # O identificador aleatório do grupo também funciona como convite compartilhável.
            if invite:db.execute("UPDATE social_group_invites SET status='accepted' WHERE id=?",(invite["id"],))
        db.execute("INSERT OR IGNORE INTO social_conversation_members(conversation_id,user_id,role,joined_at) VALUES(?,?,'member',?)",(cid,me,now))
        return send(handler,{"ok":True})
    if method=="POST" and path=="/api/social/groups/invite":
        d=body(handler); cid=str(d.get("groupId") or ""); target=str(d.get("userId") or "")
        member=db.execute("SELECT role FROM social_conversation_members WHERE conversation_id=? AND user_id=?",(cid,me)).fetchone()
        target_row=db.execute("SELECT id FROM users WHERE provider!='guest' AND suspended=0 AND (id=? OR lower(display_name)=lower(?) OR lower(email)=lower(?))",(target,target,target)).fetchone()
        target=target_row["id"] if target_row else ""
        if not member or member["role"] not in ("owner","admin") or not target or not _user(db,target) or _blocked(db,me,target):return send(handler,{"error":"Você não pode convidar este usuário."},403)
        iid=secrets.token_urlsafe(18)
        db.execute("INSERT INTO social_group_invites(id,conversation_id,inviter_id,invitee_id,created_at) VALUES(?,?,?,?,?)",(iid,cid,me,target,now))
        return send(handler,{"ok":True,"inviteId":iid})
    if method=="GET" and path=="/api/social/groups/members":
        import urllib.parse
        cid=(urllib.parse.parse_qs(urllib.parse.urlparse(handler.path).query).get("groupId") or [""])[0]
        if not db.execute("SELECT 1 FROM social_conversation_members WHERE conversation_id=? AND user_id=?",(cid,me)).fetchone():return send(handler,{"error":"Você não participa deste grupo."},403)
        rows=db.execute("SELECT u.id,u.display_name,u.avatar_data,m.role FROM social_conversation_members m JOIN users u ON u.id=m.user_id WHERE m.conversation_id=? ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END,u.display_name COLLATE NOCASE",(cid,)).fetchall()
        return send(handler,{"members":[{"id":x["id"],"name":x["display_name"] or "Jogador","avatar":x["avatar_data"],"role":x["role"]} for x in rows]})
    if method=="POST" and path=="/api/social/groups/remove-member":
        d=body(handler); cid=str(d.get("groupId") or ""); target=str(d.get("userId") or "")
        actor=db.execute("SELECT role FROM social_conversation_members WHERE conversation_id=? AND user_id=?",(cid,me)).fetchone()
        member=db.execute("SELECT role FROM social_conversation_members WHERE conversation_id=? AND user_id=?",(cid,target)).fetchone()
        if not actor or not member or target==me or member["role"]=="owner" or actor["role"] not in ("owner","admin") or (actor["role"]=="admin" and member["role"]!="member"):return send(handler,{"error":"Você não tem permissão para remover este membro."},403)
        db.execute("DELETE FROM social_conversation_members WHERE conversation_id=? AND user_id=?",(cid,target))
        return send(handler,{"ok":True})
    if method=="POST" and path=="/api/social/groups/role":
        d=body(handler); cid=str(d.get("groupId") or ""); target=str(d.get("userId") or ""); action=str(d.get("role") or "member")
        target_row=db.execute("SELECT id FROM users WHERE provider!='guest' AND suspended=0 AND (id=? OR lower(display_name)=lower(?) OR lower(email)=lower(?))",(target,target,target)).fetchone()
        target=target_row["id"] if target_row else ""
        owner=db.execute("SELECT role FROM social_conversation_members WHERE conversation_id=? AND user_id=?",(cid,me)).fetchone()
        if not owner or owner["role"]!="owner" or target==me or action not in ("admin","member"):return send(handler,{"error":"Somente o dono do grupo pode alterar cargos."},403)
        db.execute("UPDATE social_conversation_members SET role=? WHERE conversation_id=? AND user_id=?",(action,cid,target))
        return send(handler,{"ok":True})
    if method=="POST" and path=="/api/social/groups/respond":
        d=body(handler); iid=str(d.get("inviteId") or ""); action=d.get("action")
        inv=db.execute("SELECT * FROM social_group_invites WHERE id=? AND invitee_id=? AND status='pending'",(iid,me)).fetchone()
        if not inv:return send(handler,{"error":"Convite não encontrado."},404)
        if action=="accept":
            db.execute("UPDATE social_group_invites SET status='accepted' WHERE id=?",(iid,))
            db.execute("INSERT OR IGNORE INTO social_conversation_members(conversation_id,user_id,role,joined_at) VALUES(?,?,'member',?)",(inv["conversation_id"],me,now))
        elif action=="reject":db.execute("UPDATE social_group_invites SET status='rejected' WHERE id=?",(iid,))
        else:return send(handler,{"error":"Ação inválida."},400)
        return send(handler,{"ok":True})
    if method=="POST" and path=="/api/social/game-invite/respond":
        d=body(handler); iid=str(d.get("inviteId") or ""); action=d.get("action")
        inv=db.execute("SELECT * FROM social_game_invites WHERE id=? AND receiver_id=? AND status='pending'",(iid,me)).fetchone()
        if not inv:return send(handler,{"error":"Convite de jogo não encontrado."},404)
        if action not in ("accept","reject"):return send(handler,{"error":"Ação inválida."},400)
        db.execute("UPDATE social_game_invites SET status=? WHERE id=?",("accepted" if action=="accept" else "rejected",iid))
        return send(handler,{"ok":True,"gameId":inv["game_id"],"gameName":inv["game_name"]})
    if method=="POST" and path=="/api/social/messages/send":
        d=body(handler); cid=str(d.get("conversationId") or ""); content=str(d.get("content") or "").strip()[:4000]; img=d.get("imageData")
        member=db.execute("SELECT 1 FROM social_conversation_members WHERE conversation_id=? AND user_id=?",(cid,me)).fetchone()
        if not member:return send(handler,{"error":"Você não participa desta conversa."},403)
        if img is not None:
            if not isinstance(img,str) or len(img)>450000 or not re.fullmatch(r"data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+",img):return send(handler,{"error":"Imagem inválida (limite de 320 KB)."},400)
            try:b=base64.b64decode(img.split(",",1)[1],validate=True)
            except Exception:return send(handler,{"error":"Imagem inválida."},400)
            if len(b)>320*1024 or not (b.startswith(bytes.fromhex("ffd8ff")) or b.startswith(bytes.fromhex("89504e470d0a1a0a")) or (b[:4]==b"RIFF" and b[8:12]==b"WEBP")):return send(handler,{"error":"Imagem inválida ou maior que 320 KB."},400)
        if not content and not img:return send(handler,{"error":"Escreva uma mensagem ou anexe uma imagem."},400)
        cur=db.execute("INSERT INTO social_messages(conversation_id,sender_id,content,image_data,created_at) VALUES(?,?,?,?,?)",(cid,me,content,img,now))
        db.execute("UPDATE social_conversations SET last_message_at=? WHERE id=?",(now,cid))
        db.execute("INSERT OR IGNORE INTO social_achievements(user_id,achievement,unlocked_at) VALUES(?,'Primeira mensagem',?)",(me,now))
        return send(handler,{"ok":True,"messageId":cur.lastrowid})
    if method=="GET" and path=="/api/social/messages":
        import urllib.parse
        q=urllib.parse.parse_qs(urllib.parse.urlparse(handler.path).query); cid=(q.get("conversationId") or [""])[0]; after=int((q.get("after") or ["0"])[0])
        if not db.execute("SELECT 1 FROM social_conversation_members WHERE conversation_id=? AND user_id=?",(cid,me)).fetchone():return send(handler,{"error":"Conversa indisponível."},403)
        kind=db.execute("SELECT kind FROM social_conversations WHERE id=?",(cid,)).fetchone()
        prefs=db.execute("SELECT read_receipts FROM social_user_settings WHERE user_id=?",(me,)).fetchone()
        receipts=bool(prefs["read_receipts"]) if prefs else True
        rows=db.execute("SELECT id,sender_id,content,image_data,created_at FROM social_messages WHERE conversation_id=? AND id>? AND deleted=0 ORDER BY id ASC LIMIT 100",(cid,after)).fetchall()
        if kind and kind["kind"]=="direct" and receipts:
            db.executemany("INSERT OR IGNORE INTO social_message_reads(message_id,user_id,read_at) VALUES(?,?,?)",[(x["id"],me,now) for x in rows if x["sender_id"]!=me])
        result=[]
        for x in rows:
            item=dict(x)
            item["read"]=bool(kind and kind["kind"]=="direct" and db.execute("SELECT 1 FROM social_message_reads r LEFT JOIN social_user_settings s ON s.user_id=r.user_id WHERE r.message_id=? AND r.user_id!=? AND COALESCE(s.read_receipts,1)=1 LIMIT 1",(x["id"],me)).fetchone())
            result.append(item)
        db.execute("UPDATE social_conversation_members SET last_read_at=? WHERE conversation_id=? AND user_id=?",(now,cid,me))
        return send(handler,{"messages":result})
    if method=="POST" and path=="/api/social/messages/delete":
        d=body(handler); mid=int(d.get("messageId") or 0)
        cur=db.execute("UPDATE social_messages SET deleted=1,content='',image_data=NULL WHERE id=? AND sender_id=?",(mid,me))
        return send(handler,{"ok":cur.rowcount>0})
    if method=="POST" and path=="/api/social/activity":
        d=body(handler); kind=str(d.get("kind") or "status")[:30]; txt=str(d.get("text") or "").strip()[:240]
        if not txt:return send(handler,{"error":"Escreva uma atividade."},400)
        db.execute("INSERT INTO social_activities(user_id,kind,text,game_id,created_at) VALUES(?,?,?,?,?)",(me,kind,txt,str(d.get("gameId") or "")[:200],now))
        return send(handler,{"ok":True})
    if method=="POST" and path=="/api/social/game-invite":
        d=body(handler); target=str(d.get("userId") or ""); gid=str(d.get("gameId") or "")[:200]; name=str(d.get("gameName") or "Jogo")[:120]
        target_row=db.execute("SELECT id FROM users WHERE provider!='guest' AND suspended=0 AND (id=? OR lower(display_name)=lower(?) OR lower(email)=lower(?))",(target,target,target)).fetchone()
        target=target_row["id"] if target_row else ""
        if not db.execute("SELECT 1 FROM social_friendships WHERE status='accepted' AND ((requester=? AND addressee=?) OR (requester=? AND addressee=?))",(me,target,target,me)).fetchone():return send(handler,{"error":"Convide apenas amigos."},403)
        iid=secrets.token_urlsafe(18); db.execute("INSERT INTO social_game_invites(id,sender_id,receiver_id,game_id,game_name,created_at) VALUES(?,?,?,?,?,?)",(iid,me,target,gid,name,now))
        return send(handler,{"ok":True,"inviteId":iid})
    if method=="POST" and path=="/api/social/voice/signal":
        d=body(handler); room=str(d.get("roomId") or "")[:100]; target=str(d.get("toUserId") or ""); kind=str(d.get("kind") or "")
        if kind not in ("offer","answer","ice","leave") or not db.execute("SELECT 1 FROM social_conversation_members WHERE conversation_id=? AND user_id=?",(room,me)).fetchone() or not db.execute("SELECT 1 FROM social_conversation_members WHERE conversation_id=? AND user_id=?",(room,target)).fetchone():return send(handler,{"error":"Sinal de voz não autorizado."},403)
        payload=json.dumps(d.get("payload") or {},separators=(",",":"))[:12000]
        db.execute("INSERT INTO social_voice_signals(room_id,sender_id,recipient_id,kind,payload,created_at) VALUES(?,?,?,?,?,?)",(room,me,target,kind,payload,now))
        return send(handler,{"ok":True})
    if method=="GET" and path=="/api/social/voice/signals":
        import urllib.parse
        q=urllib.parse.parse_qs(urllib.parse.urlparse(handler.path).query); room=(q.get("roomId") or [""])[0]; after=int((q.get("after") or ["0"])[0])
        if not db.execute("SELECT 1 FROM social_conversation_members WHERE conversation_id=? AND user_id=?",(room,me)).fetchone():return send(handler,{"error":"Sala indisponível."},403)
        rows=db.execute("SELECT id,sender_id,kind,payload FROM social_voice_signals WHERE room_id=? AND recipient_id=? AND id>? ORDER BY id LIMIT 50",(room,me,after)).fetchall()
        db.execute("DELETE FROM social_voice_signals WHERE created_at<?",(now-300,))
        return send(handler,{"signals":[{**dict(x),"payload":json.loads(x["payload"])} for x in rows]})
    if method=="GET" and path=="/api/social/achievements":
        rows=db.execute("SELECT achievement,unlocked_at FROM social_achievements WHERE user_id=? ORDER BY unlocked_at DESC",(me,)).fetchall()
        return send(handler,{"achievements":[dict(x) for x in rows]})
    return send(handler,{"error":"Recurso social não encontrado."},404)
