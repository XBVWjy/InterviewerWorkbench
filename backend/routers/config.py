from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import ModelConfig, User
from schemas import ModelConfigUpdate, ModelConfigResponse
from routers.auth import get_current_user

router = APIRouter(prefix="/api/config/model", tags=["config"])


@router.get("", response_model=ModelConfigResponse)
def get_config(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    config = (
        db.query(ModelConfig).filter(ModelConfig.user_id == user.id).first()
    )
    if not config:
        config = ModelConfig(user_id=user.id)
        db.add(config)
        db.commit()
        db.refresh(config)
    return config


@router.put("", response_model=ModelConfigResponse)
def update_config(
    req: ModelConfigUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    config = (
        db.query(ModelConfig).filter(ModelConfig.user_id == user.id).first()
    )
    if not config:
        config = ModelConfig(user_id=user.id)
        db.add(config)

    if req.api_base_url is not None:
        config.api_base_url = req.api_base_url
    if req.api_key is not None:
        config.api_key = req.api_key
    if req.model_name is not None:
        config.model_name = req.model_name

    db.commit()
    db.refresh(config)
    return config
