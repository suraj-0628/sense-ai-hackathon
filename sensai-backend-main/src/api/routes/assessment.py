from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Dict
from api.engine.assessment.orchestrator import generate_assessment
from api.llm import run_llm_with_openai
from api.config import openai_plan_to_model_name

router = APIRouter()


class AssessmentRequest(BaseModel):
    input: str
    source_type: Optional[str] = "JD"
    difficulty: Optional[str] = "medium"
    question_types: Optional[Dict[str, int]] = None  # 🔥 NEW


class AnswerEvaluationRequest(BaseModel):
    question: str
    correct_answer: str
    user_answer: str
    question_type: Optional[str] = "multiple_choice"


class EvaluationFeedback(BaseModel):
    model_config = ConfigDict(extra='allow')  # Allow extra fields from LLM
    
    is_correct: bool = Field(description="Whether the answer is correct")
    score: float = Field(description="Score from 0-100", ge=0, le=100)
    feedback: str = Field(description="Brief feedback on the answer")
    explanation: str = Field(description="Detailed explanation of why the answer is correct or incorrect")


@router.post("/generate")
async def generate(request: AssessmentRequest):
    try:
        result = await generate_assessment(
            input_text=request.input,
            source_type=request.source_type,
            difficulty=request.difficulty,
            question_types=request.question_types  # 🔥 PASS
        )
        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/evaluate-answer")
async def evaluate_answer(request: AnswerEvaluationRequest):
    """
    Evaluate a user's answer against the correct answer using LLM
    """
    try:
        prompt_message = f"""You are an expert educator evaluating student answers. Respond ONLY with valid JSON, no other text.

Question: {request.question}

Correct Answer: {request.correct_answer}

Student's Answer: {request.user_answer}

Evaluate this answer and provide exactly this JSON structure (no markdown, just raw JSON):
{{
  "is_correct": true or false,
  "score": number from 0 to 100,
  "feedback": "1-2 sentence summary",
  "explanation": "2-3 sentence detailed explanation"
}}"""

        messages = [{"role": "user", "content": prompt_message}]

        try:
            feedback = await run_llm_with_openai(
                model=openai_plan_to_model_name.get("text-mini", openai_plan_to_model_name["text"]),
                messages=messages,
                response_model=EvaluationFeedback,
                max_output_tokens=256,
            )
            return feedback
        except Exception as llm_error:
            print(f"LLM Error: {llm_error}")
            # Return a default response instead of failing
            return {
                "is_correct": False,
                "score": 0,
                "feedback": "Could not evaluate answer",
                "explanation": "The evaluation service encountered an error. Please try again."
            }

    except Exception as e:
        print(f"Evaluation Error: {e}")
        raise HTTPException(status_code=500, detail=f"Answer evaluation failed: {str(e)}")