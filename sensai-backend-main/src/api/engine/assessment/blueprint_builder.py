def build_blueprint(weighted_skills, difficulty, question_types=None):

    total_questions = 20

    # 🔥 USER CONTROLLED TYPES
    if question_types:
        types = question_types
        total_questions = sum(question_types.values())
    else:
        types = {
            "mcq": int(total_questions * 0.6),
            "saq": int(total_questions * 0.3),
            "caselet": int(total_questions * 0.1),
        }

    if not weighted_skills:
        weighted_skills = [{"skill": "General", "weight": 100}]

    skill_map = []
    question_plan = {}

    for skill_obj in weighted_skills:
        skill = skill_obj.skill
        weight = skill_obj.weight

        num_questions = max(1, int((weight / 100) * total_questions))

        skill_map.append({
            "skill": skill,
            "weight": weight,
            "questions": num_questions
        })

        question_plan[skill] = num_questions

    blueprint = {
        "total_questions": total_questions,
        "difficulty": difficulty,
        "types": types,
        "skill_map": skill_map,
        "question_plan": question_plan
    }

    return blueprint