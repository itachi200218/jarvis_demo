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
                "role": current_user.get("role", "guest")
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
# GET WORKSPACE (ACCESS CHECK)
# ==============================
@router.get("/{workspace_id}")
def get_workspace(
    workspace_id: str,
    current_user: dict = Depends(get_current_user)
):
    ws = workspaces_col.find_one({"_id": ObjectId(workspace_id)})
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")

    if current_user["email"] not in [m["user_id"] for m in ws["members"]]:
        raise HTTPException(status_code=403, detail="Access denied")

    ws["_id"] = str(ws["_id"])
    return ws

# ==============================
# SEND MESSAGE (HUMAN / JARVIS)
# ==============================
@router.post("/{workspace_id}/message")
def send_message(
    workspace_id: str,
    content: str,
    current_user: dict = Depends(get_current_user)
):
    ws = workspaces_col.find_one({"_id": ObjectId(workspace_id)})
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")

    if current_user["email"] not in [m["user_id"] for m in ws["members"]]:
        raise HTTPException(status_code=403, detail="Access denied")

    # ------------------------------
    # Store human message
    # ------------------------------
    messages_col.insert_one({
        "workspace_id": workspace_id,
        "sender": current_user["email"],
        "type": "human",
        "content": content,
        "created_at": datetime.utcnow()
    })

    response = None

    # ------------------------------
    # Explicit JARVIS invocation
    # ------------------------------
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
        raise HTTPException(status_code=404, detail="Workspace not found")

    if current_user["email"] not in [m["user_id"] for m in ws["members"]]:
        raise HTTPException(status_code=403, detail="Access denied")

    msgs = messages_col.find(
        {"workspace_id": workspace_id}
    ).sort("created_at", 1)

    results = []
    for m in msgs:
        m["_id"] = str(m["_id"])
        results.append(m)

    return results
