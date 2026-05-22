from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database import get_db
from models import PromptTemplate, User
from routers.auth import get_current_user
from schemas import (
    PromptTemplateCreate,
    PromptTemplateResponse,
    PromptTemplateUpdate,
)

router = APIRouter(prefix="/api/prompts", tags=["prompts"])


@router.get("", response_model=List[PromptTemplateResponse])
def list_templates(
    scenario: Optional[str] = Query(None, description="Filter by scenario"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List templates: system presets + user's custom templates."""
    query = db.query(PromptTemplate).filter(
        (PromptTemplate.user_id == user.id)
        | (PromptTemplate.user_id.is_(None))
    )
    if scenario:
        query = query.filter(PromptTemplate.scenario == scenario)

    templates = query.order_by(
        PromptTemplate.is_preset.desc(),
        PromptTemplate.is_active.desc(),
        PromptTemplate.updated_at.desc(),
    ).all()

    return templates


@router.post("", response_model=PromptTemplateResponse)
def create_template(
    req: PromptTemplateCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new custom prompt template."""
    if req.scenario not in ("screening", "evaluation"):
        raise HTTPException(status_code=400, detail="无效的场景，仅支持 screening/evaluation")
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="模板名称不能为空")
    if not req.content.strip():
        raise HTTPException(status_code=400, detail="Prompt 内容不能为空")

    template = PromptTemplate(
        user_id=user.id,
        scenario=req.scenario,
        name=req.name.strip(),
        content=req.content,
        is_active=False,
        is_preset=False,
    )
    db.add(template)
    db.commit()
    db.refresh(template)
    return template


@router.put("/{template_id}", response_model=PromptTemplateResponse)
def update_template(
    template_id: int,
    req: PromptTemplateUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update a custom prompt template (presets cannot be edited)."""
    template = db.query(PromptTemplate).filter(
        PromptTemplate.id == template_id,
        PromptTemplate.user_id == user.id,
    ).first()
    if not template:
        raise HTTPException(
            status_code=404, detail="模板不存在或无法编辑系统预设模板"
        )

    if req.name is not None:
        if not req.name.strip():
            raise HTTPException(status_code=400, detail="模板名称不能为空")
        template.name = req.name.strip()
    if req.content is not None:
        if not req.content.strip():
            raise HTTPException(status_code=400, detail="Prompt 内容不能为空")
        template.content = req.content

    db.commit()
    db.refresh(template)
    return template


@router.delete("/{template_id}")
def delete_template(
    template_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a custom prompt template (presets cannot be deleted)."""
    template = db.query(PromptTemplate).filter(
        PromptTemplate.id == template_id,
        PromptTemplate.user_id == user.id,
    ).first()
    if not template:
        raise HTTPException(
            status_code=404, detail="模板不存在或无法删除系统预设模板"
        )

    db.delete(template)
    db.commit()
    return {"message": "已删除"}


@router.post("/{template_id}/activate", response_model=PromptTemplateResponse)
def activate_template(
    template_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Set a template as active for its scenario (deactivates others)."""
    template = db.query(PromptTemplate).filter(
        PromptTemplate.id == template_id,
        (PromptTemplate.user_id == user.id)
        | (PromptTemplate.user_id.is_(None)),
    ).first()
    if not template:
        raise HTTPException(status_code=404, detail="模板不存在")

    # Deactivate all templates in this scenario for this user
    db.query(PromptTemplate).filter(
        PromptTemplate.user_id == user.id,
        PromptTemplate.scenario == template.scenario,
        PromptTemplate.is_active == True,
    ).update({"is_active": False})

    # If it's a preset, clone it for the user first, then activate the clone
    if template.is_preset and template.user_id is None:
        new_template = PromptTemplate(
            user_id=user.id,
            scenario=template.scenario,
            name=template.name,
            content=template.content,
            is_active=True,
            is_preset=False,
        )
        db.add(new_template)
        db.commit()
        db.refresh(new_template)
        return new_template
    else:
        template.is_active = True
        db.commit()
        db.refresh(template)
        return template


@router.post("/{template_id}/clone", response_model=PromptTemplateResponse)
def clone_template(
    template_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Clone any template into a user-owned custom template."""
    source = db.query(PromptTemplate).filter(
        PromptTemplate.id == template_id,
    ).first()
    if not source:
        raise HTTPException(status_code=404, detail="模板不存在")

    # Find a unique name
    base_name = source.name
    existing_names = [
        r[0]
        for r in db.query(PromptTemplate.name)
        .filter(
            PromptTemplate.user_id == user.id,
            PromptTemplate.scenario == source.scenario,
            PromptTemplate.name.like(f"{base_name}%"),
        )
        .all()
    ]

    name = base_name
    if name in existing_names:
        counter = 2
        while f"{base_name} ({counter})" in existing_names:
            counter += 1
        name = f"{base_name} ({counter})"

    new_template = PromptTemplate(
        user_id=user.id,
        scenario=source.scenario,
        name=name,
        content=source.content,
        is_active=False,
        is_preset=False,
    )
    db.add(new_template)
    db.commit()
    db.refresh(new_template)
    return new_template
