from pydantic import BaseModel
from typing import List
from api.llm import run_llm_with_openai


class Question(BaseModel):
    question: str
    options: List[str] = []
    answer: str
    difficulty: str
    skill: str
    topic: str
    type: str


async def generate_questions(blueprint, input_text):
    questions = []
    used_topics = set()

    types = blueprint["types"]

    for q_type, count in types.items():

        for skill_data in blueprint["skill_map"]:
            skill = skill_data["skill"]

            for _ in range(count):

                prompt = f"""
Generate ONE {q_type} question for skill {skill}

Rules:
- Avoid repeating topics: {list(used_topics)}
- Difficulty: {blueprint['difficulty']}

Format:
{{
  "question": "...",
  "options": ["A","B","C","D"],   # only for mcq
  "answer": "...",
  "difficulty": "{blueprint['difficulty']}",
  "skill": "{skill}",
  "topic": "...",
  "type": "{q_type}"
}}
"""

                messages = [
                    {
                        "role": "user",
                        "content": prompt.strip()
                    }
                ]

                response = await run_llm_with_openai(
                    model="gpt-4o-mini",
                    messages=messages,
                    response_model=Question,
                    max_output_tokens=300,
                    api_mode="chat_completions"
                )

                if response:
                    q = response.dict()
                    topic = q.get("topic")

                    if topic not in used_topics:
                        used_topics.add(topic)
                        questions.append(q)

    return questions