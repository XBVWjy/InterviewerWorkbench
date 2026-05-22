from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from database import get_db
from models import User
from schemas import LoginRequest, LoginResponse, UserInfo
import uuid

router = APIRouter(prefix="/api/auth", tags=["auth"])

# in-memory token → user_id mapping
_token_store: dict[str, int] = {}


def get_current_user(
    authorization: str = Header(...), db: Session = Depends(get_db)
) -> User:
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid token")
    token = authorization[7:]
    user_id = _token_store.get(token)
    if user_id is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user


@router.post("/login", response_model=LoginResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    username = req.username.strip()
    if len(username) < 2 or len(username) > 4:
        raise HTTPException(status_code=400, detail="用户名必须是2-4个汉字")
    if not all("一" <= c <= "鿿" for c in username):
        raise HTTPException(status_code=400, detail="用户名必须是2-4个汉字")

    user = db.query(User).filter(User.username == username).first()
    if not user:
        user = User(username=username)
        db.add(user)
        db.commit()
        db.refresh(user)

    token = str(uuid.uuid4())
    _token_store[token] = user.id

    return LoginResponse(token=token, username=user.username)


@router.get("/me", response_model=UserInfo)
def get_me(user: User = Depends(get_current_user)):
    return user
