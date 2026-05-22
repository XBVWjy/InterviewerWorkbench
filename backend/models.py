from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(4), unique=True, nullable=False, index=True)

    jds = relationship("JD", back_populates="user", cascade="all, delete-orphan")
    screenings = relationship(
        "ResumeScreening", back_populates="user", cascade="all, delete-orphan"
    )
    evaluations = relationship(
        "InterviewEvaluation", back_populates="user", cascade="all, delete-orphan"
    )
    model_config = relationship(
        "ModelConfig", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class JD(Base):
    __tablename__ = "jds"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="jds")


class ResumeScreening(Base):
    __tablename__ = "resume_screenings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    jd_id = Column(Integer, ForeignKey("jds.id"), nullable=True)
    jd_content = Column(Text, nullable=False)
    status = Column(String(20), default="pending")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="screenings")
    candidates = relationship(
        "ScreeningCandidate", back_populates="screening", cascade="all, delete-orphan"
    )


class ScreeningCandidate(Base):
    __tablename__ = "screening_candidates"

    id = Column(Integer, primary_key=True, index=True)
    screening_id = Column(
        Integer, ForeignKey("resume_screenings.id"), nullable=False
    )
    resume_filename = Column(String(500), nullable=False)
    resume_file_path = Column(String(500), nullable=False)
    extracted_text = Column(Text, default="")
    score = Column(Integer, nullable=True)
    recommend_interview = Column(Boolean, nullable=True)
    highlights = Column(Text, default="")
    risks = Column(Text, default="")
    interview_questions = Column(Text, default="")
    overall_comment = Column(Text, default="")
    status = Column(String(20), default="pending")

    screening = relationship("ResumeScreening", back_populates="candidates")


class InterviewEvaluation(Base):
    __tablename__ = "interview_evaluations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    candidate_name = Column(String(200), nullable=False)
    interview_transcript = Column(Text, nullable=False)
    ai_evaluation = Column(Text, default="")
    status = Column(String(20), default="pending")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="evaluations")


class ModelConfig(Base):
    __tablename__ = "model_configs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    api_base_url = Column(
        String(500),
        default="https://hk-intra-paas.transsion.com/tranai-proxy/v1",
    )
    api_key = Column(String(500), default="")
    model_name = Column(String(100), default="gemini-3.1-flash-lite")

    user = relationship("User", back_populates="model_config")


class PromptTemplate(Base):
    __tablename__ = "prompt_templates"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    scenario = Column(String(20), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    content = Column(Text, nullable=False)
    is_active = Column(Boolean, default=False)
    is_preset = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
