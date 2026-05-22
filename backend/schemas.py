from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


# ── Auth ──
class LoginRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=4)


class LoginResponse(BaseModel):
    token: str
    username: str


class UserInfo(BaseModel):
    id: int
    username: str

    model_config = {"from_attributes": True}


# ── JD ──
class JDCreate(BaseModel):
    title: str
    description: str


class JDUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None


class JDResponse(BaseModel):
    id: int
    title: str
    description: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Screening ──
class CandidateResult(BaseModel):
    id: int
    resume_filename: str
    resume_file_path: str
    score: Optional[int] = None
    recommend_interview: Optional[bool] = None
    highlights: str
    risks: str
    interview_questions: str
    overall_comment: str
    status: str

    model_config = {"from_attributes": True}


class ScreeningResponse(BaseModel):
    id: int
    jd_id: Optional[int] = None
    jd_content: str
    status: str
    created_at: datetime
    candidates: List[CandidateResult] = []

    model_config = {"from_attributes": True}


class ScreeningListItem(BaseModel):
    id: int
    jd_content: str
    status: str
    created_at: datetime
    candidate_count: int = 0

    model_config = {"from_attributes": True}


# ── Interview Evaluation ──
class EvaluationCreate(BaseModel):
    candidate_name: str
    interview_transcript: str


class EvaluationResponse(BaseModel):
    id: int
    candidate_name: str
    interview_transcript: str
    ai_evaluation: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Prompt Templates ──
class PromptTemplateCreate(BaseModel):
    name: str
    scenario: str  # "screening" | "evaluation"
    content: str


class PromptTemplateUpdate(BaseModel):
    name: Optional[str] = None
    content: Optional[str] = None


class PromptTemplateResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    scenario: str
    name: str
    content: str
    is_active: bool
    is_preset: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Model Config ──
class ModelConfigUpdate(BaseModel):
    api_base_url: Optional[str] = None
    api_key: Optional[str] = None
    model_name: Optional[str] = None


class ModelConfigResponse(BaseModel):
    api_base_url: str
    api_key: str
    model_name: str

    model_config = {"from_attributes": True}
