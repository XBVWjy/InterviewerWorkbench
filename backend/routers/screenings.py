import os
import re
import uuid
from typing import List

import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from database import SessionLocal, get_db
from models import JD, ModelConfig, ResumeScreening, ScreeningCandidate, User
from routers.auth import get_current_user
from schemas import ScreeningListItem, ScreeningResponse
from services.ai_service import resolve_prompt
from services.resume_parser import extract_text_from_file

router = APIRouter(prefix="/api/screenings", tags=["screenings"])
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


# ── helpers ──
async def _perform_ai_call(prompt: str, config: ModelConfig) -> str:
    headers = {
        "Authorization": f"Bearer {config.api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": config.model_name,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.7,
    }
    async with httpx.AsyncClient(timeout=180.0) as client:
        resp = await client.post(
            f"{config.api_base_url}/chat/completions",
            headers=headers,
            json=payload,
        )
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"]


def _parse_candidate_result(text: str) -> dict:
    result: dict = {
        "score": 0,
        "recommend_interview": False,
        "highlights": "",
        "risks": "",
        "interview_questions": "",
        "overall_comment": text,
    }
    # score patterns
    for pat in [
        r"综合评分[：:]\s*(\d+)",
        r"评分[：:]\s*(\d+)",
        r"分数[：:]\s*(\d+)",
        r"[Ss]core[：:]\s*(\d+)",
        r"(\d+)\s*分",
        r"(\d+)/100",
    ]:
        m = re.search(pat, text)
        if m:
            result["score"] = int(m.group(1))
            break

    if re.search(r"推荐进入面试|建议面试|推荐面试|进入面试", text):
        result["recommend_interview"] = True

    return result


async def _process_screening(screening_id: int):
    db = SessionLocal()
    try:
        screening = (
            db.query(ResumeScreening)
            .filter(ResumeScreening.id == screening_id)
            .first()
        )
        if not screening:
            return

        screening.status = "processing"
        db.commit()

        config = (
            db.query(ModelConfig)
            .filter(ModelConfig.user_id == screening.user_id)
            .first()
        )
        candidates = (
            db.query(ScreeningCandidate)
            .filter(ScreeningCandidate.screening_id == screening_id)
            .all()
        )

        for candidate in candidates:
            candidate.status = "processing"
            db.commit()

            try:
                # extract text if needed
                if not candidate.extracted_text:
                    full_path = os.path.join(
                        UPLOAD_DIR, candidate.resume_file_path
                    )
                    candidate.extracted_text = extract_text_from_file(full_path)
                    db.commit()

                prompt = resolve_prompt(
                    screening.user_id,
                    "screening",
                    {
                        "jd_content": screening.jd_content,
                        "resume_text": candidate.extracted_text,
                        "resume_filename": candidate.resume_filename,
                    },
                )
                ai_text = await _perform_ai_call(prompt, config)

                parsed = _parse_candidate_result(ai_text)
                candidate.score = parsed.get("score")
                candidate.recommend_interview = parsed.get("recommend_interview")
                candidate.highlights = parsed.get("highlights", "")
                candidate.risks = parsed.get("risks", "")
                candidate.interview_questions = parsed.get(
                    "interview_questions", ""
                )
                candidate.overall_comment = parsed.get("overall_comment", ai_text)
                candidate.status = "completed"
            except Exception as exc:
                candidate.status = "failed"
                candidate.overall_comment = f"评估失败：{exc}"
            db.commit()

        screening.status = "completed"
        db.commit()
    except Exception as exc:
        screening = (
            db.query(ResumeScreening)
            .filter(ResumeScreening.id == screening_id)
            .first()
        )
        if screening:
            screening.status = "failed"
            db.commit()
    finally:
        db.close()


# ── endpoints ──
@router.post("")
async def create_screening(
    background_tasks: BackgroundTasks,
    files: List[UploadFile] = File(...),
    jd_id: int = Form(None),
    jd_content: str = Form(""),
    upload_jd: UploadFile = File(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    final_jd = jd_content
    jd_title = ""

    # priority: jd_id > upload_jd > jd_content
    if jd_id:
        jd = db.query(JD).filter(JD.id == jd_id, JD.user_id == user.id).first()
        if jd:
            final_jd = jd.description
            jd_title = jd.title

    if upload_jd and upload_jd.filename:
        jd_bytes = await upload_jd.read()
        jd_filename = f"jd_{uuid.uuid4().hex}_{upload_jd.filename}"
        jd_filepath = os.path.join(UPLOAD_DIR, jd_filename)
        with open(jd_filepath, "wb") as f:
            f.write(jd_bytes)
        final_jd = extract_text_from_file(jd_filepath)
        jd_title = os.path.splitext(upload_jd.filename)[0]

    if not final_jd.strip():
        raise HTTPException(status_code=400, detail="JD内容不能为空")

    # auto-save as JD entry when not selecting existing one
    if not jd_id:
        if not jd_title:
            jd_title = final_jd.strip()[:50]
        new_jd = JD(user_id=user.id, title=jd_title, description=final_jd)
        db.add(new_jd)

    screening = ResumeScreening(
        user_id=user.id, jd_id=jd_id, jd_content=final_jd, status="pending"
    )
    db.add(screening)
    db.commit()
    db.refresh(screening)

    for file in files:
        if not file.filename:
            continue
        file_bytes = await file.read()
        stored_name = f"{uuid.uuid4().hex}_{file.filename}"
        file_path = os.path.join(UPLOAD_DIR, stored_name)
        with open(file_path, "wb") as f:
            f.write(file_bytes)

        text = ""
        try:
            text = extract_text_from_file(file_path)
        except Exception:
            pass

        candidate = ScreeningCandidate(
            screening_id=screening.id,
            resume_filename=file.filename,
            resume_file_path=stored_name,
            extracted_text=text,
            status="pending",
        )
        db.add(candidate)

    db.commit()

    background_tasks.add_task(_process_screening, screening.id)

    return {"id": screening.id, "status": "pending"}


@router.get("", response_model=List[ScreeningListItem])
def list_screenings(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    rows = (
        db.query(ResumeScreening)
        .filter(ResumeScreening.user_id == user.id)
        .order_by(ResumeScreening.created_at.desc())
        .all()
    )
    result = []
    for s in rows:
        count = (
            db.query(ScreeningCandidate)
            .filter(ScreeningCandidate.screening_id == s.id)
            .count()
        )
        result.append(
            ScreeningListItem(
                id=s.id,
                jd_content=(
                    s.jd_content[:100] + "..."
                    if len(s.jd_content) > 100
                    else s.jd_content
                ),
                status=s.status,
                created_at=s.created_at,
                candidate_count=count,
            )
        )
    return result


@router.get("/{screening_id}", response_model=ScreeningResponse)
def get_screening(
    screening_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    screening = (
        db.query(ResumeScreening)
        .filter(
            ResumeScreening.id == screening_id,
            ResumeScreening.user_id == user.id,
        )
        .first()
    )
    if not screening:
        raise HTTPException(status_code=404, detail="Screening not found")
    return screening


@router.get("/files/{filename:path}")
async def preview_file(
    filename: str,
):
    full_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(full_path):
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(full_path)
