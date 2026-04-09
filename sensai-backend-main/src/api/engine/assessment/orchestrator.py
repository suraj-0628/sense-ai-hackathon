from typing import Optional, Dict

from .skill_normalizer import extract_weighted_skills
from .blueprint_builder import build_blueprint
from .generator import generate_questions
from .validator import validate_assessment


async def generate_assessment(
    input_text: str,
    source_type: str,
    difficulty: str,
    question_types: Optional[Dict[str, int]] = None
):

    # 1. Extract skills
    weighted_skills = await extract_weighted_skills(input_text)

    if not weighted_skills:
        weighted_skills = []

    # 🔥 2. Build blueprint with custom types
    blueprint = build_blueprint(
        weighted_skills,
        difficulty,
        question_types
    )

    # 3. Generate questions
    questions = await generate_questions(blueprint, input_text)

    # 4. Validate
    validation = validate_assessment(blueprint, questions)

    # 5. Safe response
    safe_items = []
    answer_key = []

    for i, q in enumerate(questions):
        q_id = f"q{i+1}"

        safe_items.append({
            "id": q_id,
            "question": q.get("question"),
            "options": q.get("options", []),
            "skill": q.get("skill"),
            "difficulty": q.get("difficulty"),
            "type": q.get("type", "mcq")  # 🔥 IMPORTANT
        })

        answer_key.append({
            "id": q_id,
            "answer": q.get("answer")
        })

    return {
        "meta": {
            "source_type": source_type,
            "difficulty": difficulty,
        },
        "skills": [s.skill for s in weighted_skills],
        "blueprint": blueprint,
        "items": safe_items,
        "answer_key": answer_key,
        "validation": validation
    }