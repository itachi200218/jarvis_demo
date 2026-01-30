from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime
from bson import ObjectId

from auth.security import get_current_user
from jarvis_core import db, handle_command

router = APIRouter(prefix="/workspace", tags=["Workspace"])

# ==============================
# IN-MEMORY TYPING STATE (MVP)
# ==============================
typing_users = {}

# ==============================
# MongoDB Collections
# ==============================
workspaces_col = db["workspaces"]
messages_col = db["workspace_messages"]
invites_col = db["workspace_invites"]

# ==============================
# CREATE WORKSPACE
# ==============================
@router.post("/create")
def create_workspace(
    name: str,
    current_user: dict = Depends(get_current_user)
):
    workspace = {
        "name": name,
        "members": [{
        "user_id": current_user["email"],
        "name": current_user["name"],   # ✅ ADD THIS
        "role": "admin"
}],

        "created_at": datetime.utcnow()
    }

    result = workspaces_col.insert_one(workspace)
    return {
        "workspace_id": str(result.inserted_id),
        "message": "Workspace created"
    }

# =====================================================
# 🔥 NEW — GET MY WORKSPACES (MULTI WORKSPACE SUPPORT)
# =====================================================
@router.get("/my")
def get_my_workspaces(current_user: dict = Depends(get_current_user)):
    workspaces = workspaces_col.find({
        "members.user_id": current_user["email"]
    })

    result = []
    for ws in workspaces:
        result.append({
            "_id": str(ws["_id"]),
            "name": ws["name"],
            "members_count": len(ws["members"])
        })

    return result

# ==============================
# GET MY INVITES
# ==============================
@router.get("/invites")
def get_my_invites(current_user: dict = Depends(get_current_user)):
    invites = invites_col.find({
        "email": current_user["email"],
        "status": "pending"
    })

    return [{**inv, "_id": str(inv["_id"])} for inv in invites]

# ==============================
# ACCEPT INVITE
# ==============================
@router.post("/invites/{invite_id}/accept")
def accept_invite(invite_id: str, current_user: dict = Depends(get_current_user)):
    invite = invites_col.find_one({"_id": ObjectId(invite_id)})
    if not invite:
        raise HTTPException(404, "Invite not found")

    if invite["email"] != current_user["email"]:
        raise HTTPException(403, "Not allowed")

    workspaces_col.update_one(
        {"_id": ObjectId(invite["workspace_id"])},
        {"$addToSet": {"members": {
            "user_id": current_user["email"],
            "name": current_user["name"],
            "role": "member"
        }}}
    )


    invites_col.update_one(
        {"_id": ObjectId(invite_id)},
        {"$set": {"status": "accepted"}}
    )

    return {
        "message": "Joined workspace",
        "workspace_id": invite["workspace_id"]
    }

# ==============================
# REJECT INVITE
# ==============================
@router.post("/invites/{invite_id}/reject")
def reject_invite(invite_id: str, current_user: dict = Depends(get_current_user)):
    invite = invites_col.find_one({"_id": ObjectId(invite_id)})
    if not invite:
        raise HTTPException(404, "Invite not found")

    if invite["email"] != current_user["email"]:
        raise HTTPException(403, "Not allowed")

    invites_col.update_one(
        {"_id": ObjectId(invite_id)},
        {"$set": {"status": "rejected"}}
    )

    return {"message": "Invite rejected"}

# ==============================
# GET WORKSPACE
# ==============================
@router.get("/{workspace_id}")
def get_workspace(workspace_id: str, current_user: dict = Depends(get_current_user)):
    ws = workspaces_col.find_one({"_id": ObjectId(workspace_id)})
    if not ws:
        raise HTTPException(404, "Workspace not found")

    if current_user["email"] not in [m["user_id"] for m in ws["members"]]:
        raise HTTPException(403, "Access denied")

    ws["_id"] = str(ws["_id"])
    return ws

# ==============================
# SEND INVITE
# ==============================
@router.post("/{workspace_id}/invite")
def invite_member(
    workspace_id: str,
    user_email: str,
    current_user: dict = Depends(get_current_user)
):
    ws = workspaces_col.find_one({"_id": ObjectId(workspace_id)})
    if not ws:
        raise HTTPException(404, "Workspace not found")

    # ✅ Ensure inviter is a workspace member
    if current_user["email"] not in [m["user_id"] for m in ws["members"]]:
        raise HTTPException(403, "Only workspace members can invite")

    # ✅ CHECK: user already in workspace
    if user_email in [m["user_id"] for m in ws["members"]]:
        raise HTTPException(
            status_code=400,
            detail="User already belongs to this workspace"
        )

    # ✅ CHECK: pending invite already exists
    existing_invite = invites_col.find_one({
        "workspace_id": workspace_id,
        "email": user_email,
        "status": "pending"
    })
    if existing_invite:
        raise HTTPException(
            status_code=400,
            detail="Invite already sent to this user"
        )

    invites_col.insert_one({
        "workspace_id": workspace_id,
        "workspace_name": ws["name"],
        "email": user_email,
        "invited_by": current_user["email"],
        "status": "pending",
        "created_at": datetime.utcnow()
    })

    return {"message": "Invite sent"}

# ==============================
# SEND MESSAGE
# ==============================
@router.post("/{workspace_id}/message")
def send_message(
    workspace_id: str,
    content: str,
    current_user: dict = Depends(get_current_user)
):
    ws = workspaces_col.find_one({"_id": ObjectId(workspace_id)})
    if not ws:
        raise HTTPException(404, "Workspace not found")

    if current_user["email"] not in [m["user_id"] for m in ws["members"]]:
        raise HTTPException(403, "Access denied")

    messages_col.insert_one({
        "workspace_id": workspace_id,
        "sender": current_user["email"],
        "type": "human",
        "content": content,
        "created_at": datetime.utcnow()
    })

    if "@jarvis" in content.lower():
        response = handle_command(
            command=content.replace("@jarvis", "").strip(),
            user_role=current_user.get("role", "guest"),
            user_name=current_user.get("name"),
            chat_id=workspace_id
        )

        messages_col.insert_one({
            "workspace_id": workspace_id,
            "sender": "jarvis",
            "type": "jarvis",
            "content": response["reply"],
            "created_at": datetime.utcnow()
        })

    return {"status": "ok"}

# ==============================
# GET MESSAGES
# ==============================
@router.get("/{workspace_id}/messages")
def get_messages(workspace_id: str, current_user: dict = Depends(get_current_user)):
    ws = workspaces_col.find_one({"_id": ObjectId(workspace_id)})
    if not ws:
        raise HTTPException(404, "Workspace not found")

    if current_user["email"] not in [m["user_id"] for m in ws["members"]]:
        raise HTTPException(403, "Access denied")

    msgs = messages_col.find({"workspace_id": workspace_id}).sort("created_at", 1)
    return [{**m, "_id": str(m["_id"])} for m in msgs]

# ==============================
# TYPING INDICATOR
# ==============================
@router.post("/{workspace_id}/typing")
def set_typing(workspace_id: str, current_user: dict = Depends(get_current_user)):
    typing_users[workspace_id] = {
        "user": current_user["email"],
        "time": datetime.utcnow()
    }
    return {"status": "typing"}

@router.get("/{workspace_id}/typing")
def get_typing(workspace_id: str, current_user: dict = Depends(get_current_user)):
    data = typing_users.get(workspace_id)
    if not data:
        return None

    if (datetime.utcnow() - data["time"]).total_seconds() > 2:
        typing_users.pop(workspace_id, None)
        return None

    return data

# =====================================================
# 🔥 NEW — LEAVE WORKSPACE (ANYTIME)
# =====================================================
@router.post("/{workspace_id}/leave")
def leave_workspace(
    workspace_id: str,
    current_user: dict = Depends(get_current_user)
):
    ws = workspaces_col.find_one({"_id": ObjectId(workspace_id)})
    if not ws:
        raise HTTPException(404, "Workspace not found")

    workspaces_col.update_one(
        {"_id": ObjectId(workspace_id)},
        {"$pull": {"members": {"user_id": current_user["email"]}}}
    )

    return {"message": "Left workspace"}
# ==============================
# GET WORKSPACE MEMBERS
# ==============================
@router.get("/{workspace_id}/members")
def get_workspace_members(
    workspace_id: str,
    current_user: dict = Depends(get_current_user)
):
    ws = workspaces_col.find_one({"_id": ObjectId(workspace_id)})
    if not ws:
        raise HTTPException(404, "Workspace not found")

    if current_user["email"] not in [m["user_id"] for m in ws["members"]]:
        raise HTTPException(403, "Access denied")

    return [
        {
            "_id": m["user_id"],
            "email": m["user_id"],
            "name": m.get("name", m["user_id"].split("@")[0]),
            "role": m.get("role", "member")
        }
        for m in ws.get("members", [])
    ]
