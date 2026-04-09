from pydantic import BaseModel
from typing import List
from api.llm import run_llm_with_openai


# 🔹 OLD (kept for fallback)
class SkillResponse(BaseModel):
    skills: List[str]


# 🔥 NEW (weighted skills)
class SkillWeight(BaseModel):
    skill: str
    weight: int


class SkillWeightResponse(BaseModel):
    skills: List[SkillWeight]


# 🔹 OLD FUNCTION (keep it — useful fallback)
async def extract_skills(input_text: str):
    messages = [
    {
        "role": "user",
        "content": f"Extract key skills with weights (total = 100) from this text.\n\nText:\n{input_text}"
    }
]

    response = await run_llm_with_openai(
        model="gpt-4o-mini",
        messages=messages,
        response_model=SkillResponse,
        max_output_tokens=200,
    )

    return response.skills if response else []

def chunk_text(text, max_chars=2000):
    chunks = []
    for i in range(0, len(text), max_chars):
        chunks.append(text[i:i + max_chars])
    return chunks

# 🔥 NEW FUNCTION (MAIN ONE)
async def extract_weighted_skills(input_text: str):
    chunks = chunk_text(input_text)

    all_skills = {}

    for chunk in chunks:
        messages = [
            {
                "role": "user",
                "content": f"""
                Extract skills with weights from this text.

                Return:
                {{
                  "skills": [
                    {{ "skill": "SQL", "weight": 40 }}
                  ]
                }}

                Text:
                {chunk}
                """
            }
        ]

        response = await run_llm_with_openai(
            model="gpt-4o-mini",
            messages=messages,
            response_model=SkillWeightResponse,
            max_output_tokens=300,
            api_mode="chat_completions"
        )

        if response:
            for s in response.skills:
                if s.skill in all_skills:
                    all_skills[s.skill] += s.weight
                else:
                    all_skills[s.skill] = s.weight

    # normalize to 100
    total = sum(all_skills.values()) or 1

    normalized = [
        SkillWeight(skill=k, weight=int((v / total) * 100))
        for k, v in all_skills.items()
    ]

    return normalized