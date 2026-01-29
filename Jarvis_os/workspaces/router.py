from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime
from bson import ObjectId

from auth.security import get_current_user
from jarvis_core import db
from jarvis_core import handle_command

router = APIRouter(prefix="/workspace", tags=["Workspace"])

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
        "members": [
            {
                "user_id": current_user["email"],
                "role": "admin"
            }
        ],
        "created_at": datetime.utcnow()
    }

    result = workspaces_col.insert_one(workspace)

    return {
        "workspace_id": str(result.inserted_id),
        "message": "Workspace created"
    }

# ==============================
# GET MY INVITES (MUST BE ABOVE /{workspace_id})
# ==============================
@router.get("/invites")
def get_my_invites(current_user: dict = Depends(get_current_user)):
    invites = invites_col.find({
        "email": current_user["email"],
        "status": "pending"
    })

    results = []
    for inv in invites:
        inv["_id"] = str(inv["_id"])
        results.append(inv)

    return results

# ==============================
# ACCEPT INVITE
# ==============================
@router.post("/invites/{invite_id}/accept")
def accept_invite(
    invite_id: str,
    current_user: dict = Depends(get_current_user)
):
    invite = invites_col.find_one({"_id": ObjectId(invite_id)})
    if not invite:
        raise HTTPException(404, "Invite not found")

    if invite["email"] != current_user["email"]:
        raise HTTPException(403, "Not allowed")

    workspaces_col.update_one(
        {"_id": ObjectId(invite["workspace_id"])},
        {"$push": {
            "members": {
                "user_id": current_user["email"],
                "role": "member"
            }
        }}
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
def reject_invite(
    invite_id: str,
    current_user: dict = Depends(get_current_user)
):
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
# GET WORKSPACE (DYNAMIC — MUST BE BELOW)
# ==============================
@router.get("/{workspace_id}")
def get_workspace(
    workspace_id: str,
    current_user: dict = Depends(get_current_user)
):
    ws = workspaces_col.find_one({"_id": ObjectId(workspace_id)})
    if not ws:
        raise HTTPException(404, "Workspace not found")

    if current_user["email"] not in [m["user_id"] for m in ws["members"]]:
        raise HTTPException(403, "Access denied")

    ws["_id"] = str(ws["_id"])
    return ws

# ==============================
# SEND INVITE (ADMIN ONLY)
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

    is_admin = any(
        m["user_id"] == current_user["email"] and m["role"] == "admin"
        for m in ws["members"]
    )
    if not is_admin:
        raise HTTPException(403, "Only admin can invite")

    if user_email in [m["user_id"] for m in ws["members"]]:
        return {"message": "User already a member"}

    existing = invites_col.find_one({
        "workspace_id": workspace_id,
        "email": user_email,
        "status": "pending"
    })
    if existing:
        return {"message": "Invite already sent"}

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

    response = None

    if "@jarvis" in content.lower():
        clean_command = content.replace("@jarvis", "").strip()

        response = handle_command(
            command=clean_command,
            user_role=current_user.get("role", "guest"),
            user_name=current_user.get("name"),
            chat_id=workspace_id
        )

        messages_col.insert_one({
            "workspace_id": workspace_id,
            "sender": "jarvis",
            "type": "jarvis",
            "content": response["reply"],
            "intent": response["intent"],
            "confidence": response["confidence"],
            "created_at": datetime.utcnow()
        })

    return {
        "status": "ok",
        "jarvis_response": response
    }

# ==============================
# GET MESSAGES
# ==============================
@router.get("/{workspace_id}/messages")
def get_messages(
    workspace_id: str,
    current_user: dict = Depends(get_current_user)
):
    ws = workspaces_col.find_one({"_id": ObjectId(workspace_id)})
    if not ws:
        raise HTTPException(404, "Workspace not found")

    if current_user["email"] not in [m["user_id"] for m in ws["members"]]:
        raise HTTPException(403, "Access denied")

    msgs = messages_col.find(
        {"workspace_id": workspace_id}
    ).sort("created_at", 1)

    results = []
    for m in msgs:
        m["_id"] = str(m["_id"])
        results.append(m)

    return results
