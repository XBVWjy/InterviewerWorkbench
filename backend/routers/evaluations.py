from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import InterviewEvaluation, ModelConfig, User
from routers.auth import get_current_user
from routers.screenings import _perform_ai_call
from services.ai_service import resolve_prompt
from schemas import EvaluationCreate, EvaluationResponse
from typing import List

router = APIRouter(prefix="/api/evaluations", tags=["evaluations"])


@router.post("", response_model=EvaluationResponse)
async def create_evaluation(
    req: EvaluationCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    config = (
        db.query(ModelConfig).filter(ModelConfig.user_id == user.id).first()
    )
    if not config or not config.api_key:
        raise HTTPException(status_code=400, detail="请先在大模型配置中设置API Key")

    evaluation = InterviewEvaluation(
        user_id=user.id,
        candidate_name=req.candidate_name,
        interview_transcript=req.interview_transcript,
        status="processing",
    )
    db.add(evaluation)
    db.commit()
    db.refresh(evaluation)

    try:
        prompt = resolve_prompt(
            user.id,
            "evaluation",
            {
                "candidate_name": req.candidate_name,
                "interview_transcript": req.interview_transcript,
            },
        )

        result = await _perform_ai_call(prompt, config)
        evaluation.ai_evaluation = result
        evaluation.status = "completed"
    except Exception as e:
        evaluation.ai_evaluation = f"评估失败：{e}"
        evaluation.status = "failed"

    db.commit()
    db.refresh(evaluation)
    return evaluation


@router.get("", response_model=List[EvaluationResponse])
def list_evaluations(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return (
        db.query(InterviewEvaluation)
        .filter(InterviewEvaluation.user_id == user.id)
        .order_by(InterviewEvaluation.created_at.desc())
        .all()
    )


@router.get("/{evaluation_id}", response_model=EvaluationResponse)
def get_evaluation(
    evaluation_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ev = (
        db.query(InterviewEvaluation)
        .filter(
            InterviewEvaluation.id == evaluation_id,
            InterviewEvaluation.user_id == user.id,
        )
        .first()
    )
    if not ev:
        raise HTTPException(status_code=404, detail="Evaluation not found")
    return ev
