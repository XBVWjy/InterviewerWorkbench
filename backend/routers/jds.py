from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import JD, User
from schemas import JDCreate, JDUpdate, JDResponse
from routers.auth import get_current_user
from typing import List

router = APIRouter(prefix="/api/jds", tags=["jds"])


@router.get("", response_model=List[JDResponse])
def list_jds(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return (
        db.query(JD)
        .filter(JD.user_id == user.id)
        .order_by(JD.created_at.desc())
        .all()
    )


@router.post("", response_model=JDResponse)
def create_jd(
    req: JDCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    jd = JD(user_id=user.id, title=req.title, description=req.description)
    db.add(jd)
    db.commit()
    db.refresh(jd)
    return jd


@router.put("/{jd_id}", response_model=JDResponse)
def update_jd(
    jd_id: int,
    req: JDUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    jd = db.query(JD).filter(JD.id == jd_id, JD.user_id == user.id).first()
    if not jd:
        raise HTTPException(status_code=404, detail="JD not found")
    if req.title is not None:
        jd.title = req.title
    if req.description is not None:
        jd.description = req.description
    db.commit()
    db.refresh(jd)
    return jd


@router.delete("/{jd_id}")
def delete_jd(
    jd_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    jd = db.query(JD).filter(JD.id == jd_id, JD.user_id == user.id).first()
    if not jd:
        raise HTTPException(status_code=404, detail="JD not found")
    db.delete(jd)
    db.commit()
    return {"message": "Deleted"}
