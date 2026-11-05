from typing import Literal
from pydantic import BaseModel, Field


class ChatMessageRequest(BaseModel):
    session_id: str = Field(..., description="Unique consultation session ID")
    message: str = Field(..., min_length=1, description="Student remark or question")
    dialect: str = Field(default="darija", description="Clinical consultation dialect")


class DialogueTurn(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str
    timestamp: float | None = None


class ChatTokenChunk(BaseModel):
    token: str
    done: bool = False
