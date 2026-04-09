def validate_assessment(blueprint, questions):
    total = len(questions)

    if total == 0:
        return {
            "coverage_score": 0,
            "message": "No questions generated"
        }

    skill_counts = {}
    topic_set = set()

    for q in questions:
        skill = q["skill"]
        topic = q.get("topic", "")

        skill_counts[skill] = skill_counts.get(skill, 0) + 1
        topic_set.add(topic)

    coverage_score = len(skill_counts) / len(blueprint["skill_map"])
    redundancy_score = 1 - (len(topic_set) / total)

    return {
        "coverage_score": round(coverage_score, 2),
        "redundancy_score": round(redundancy_score, 2),
        "total_questions": total
    }