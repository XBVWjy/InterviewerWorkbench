from sqlalchemy.orm import Session

from database import SessionLocal
from models import PromptTemplate

# ── Default prompt definitions (fallback) ──

DEFAULT_SCREENING_PROMPT = """你是一位资深的招聘专家和简历筛选顾问。请根据以下岗位描述（JD）和候选人简历，进行全面的匹配度评估。

## 岗位描述（JD）
{jd_content}

## 候选人简历
候选人文件名：{resume_filename}
简历内容：
{resume_text}

## 评估要求
请从以下几个维度对候选人进行全面评估：

1. **技能匹配度**：候选人的技能与JD要求的匹配程度
2. **经验匹配度**：候选人的工作经验与JD的契合度
3. **教育背景**：学历和专业是否满足岗位要求
4. **项目经验**：过往项目是否与岗位相关
5. **综合潜力**：候选人的成长潜力和发展空间

## 输出格式
请按以下格式输出评估结果：

**综合评分**：XX/100

**是否推荐进入面试**：是/否

**亮点**：
- 具体列出候选人的优势和亮点

**不足/风险**：
- 具体列出候选人的不足之处或潜在风险

**综合评价**：
给出整体的综合评价和建议

**面试问题**（如推荐进入面试，请提供5-8个结合简历内容的具体面试问题，覆盖技术能力、项目经验、软技能等维度）：
1. ...
2. ...
...

请确保评估客观、全面、具体，避免泛泛而谈。"""

DEFAULT_EVALUATION_PROMPT = """你是一位资深的面试官和招聘专家。请根据以下面试文字记录，对候选人进行综合评估。

候选人：{candidate_name}

面试文字记录：
{interview_transcript}

请从以下几个方面进行评估，并以结构化的方式输出：
1. 整体评价：候选人的综合表现如何
2. 优势：候选人在面试中展现出的优点和强项
3. 不足：候选人在面试中暴露的问题或短板
4. 技术能力评估（如适用）
5. 沟通与软技能评估
6. 是否推荐入职：给出明确建议及理由
7. 如推荐入职，给出定级建议和薪资参考（如适用）"""


# ── Preset definitions (seeded into DB) ──

PRESET_TEMPLATES = [
    {
        "scenario": "screening",
        "name": "默认简历筛选模板",
        "content": DEFAULT_SCREENING_PROMPT,
    },
    {
        "scenario": "evaluation",
        "name": "默认面试评估模板",
        "content": DEFAULT_EVALUATION_PROMPT,
    },
]

# Variables available for each scenario
SCENARIO_VARIABLES = {
    "screening": ["jd_content", "resume_text", "resume_filename"],
    "evaluation": ["candidate_name", "interview_transcript"],
}


def resolve_prompt(
    user_id: int, scenario: str, variables: dict[str, str]
) -> str:
    """
    Resolve the active prompt template for a given user + scenario.
    Falls back to the built-in default prompt if no active template is set.
    Performs variable substitution using {variable_name} placeholders.
    """
    db: Session = SessionLocal()
    try:
        template = (
            db.query(PromptTemplate)
            .filter(
                PromptTemplate.user_id == user_id,
                PromptTemplate.scenario == scenario,
                PromptTemplate.is_active == True,
            )
            .first()
        )

        if template:
            prompt_text = template.content
        else:
            # Fall back to the default preset
            preset = (
                db.query(PromptTemplate)
                .filter(
                    PromptTemplate.user_id.is_(None),
                    PromptTemplate.scenario == scenario,
                    PromptTemplate.is_preset == True,
                )
                .first()
            )
            prompt_text = preset.content if preset else _get_builtin_default(scenario)

    except Exception:
        prompt_text = _get_builtin_default(scenario)
    finally:
        db.close()

    # Substitute variables
    for key, value in variables.items():
        placeholder = "{" + key + "}"
        prompt_text = prompt_text.replace(placeholder, value)

    return prompt_text


def _get_builtin_default(scenario: str) -> str:
    """Return the hardcoded default prompt for a scenario."""
    if scenario == "screening":
        return DEFAULT_SCREENING_PROMPT
    elif scenario == "evaluation":
        return DEFAULT_EVALUATION_PROMPT
    return ""


# ── Legacy functions (kept for reference, delegates to resolve_prompt) ──

def construct_screening_prompt(
    jd_content: str, resume_text: str, resume_filename: str
) -> str:
    return DEFAULT_SCREENING_PROMPT.format(
        jd_content=jd_content,
        resume_text=resume_text,
        resume_filename=resume_filename,
    )
