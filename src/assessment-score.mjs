import { assessmentCategories, assessmentQuestions } from "./questions.mjs";
export function scoreAssessment(answers) {
  const scoredCategories = [
    "energy",
    "envelope",
    "materials",
    "indoor",
    "water",
    "circularity",
  ];
  const results = scoredCategories.map((categoryId) => {
    const category = assessmentCategories[categoryId];
    const selectedScores = assessmentQuestions
      .filter((question) => question.category === categoryId)
      .map((question) => question.options[answers[question.id]]?.[2])
      .filter(Number.isFinite);
    const score = selectedScores.reduce((sum, value) => sum + value, 0);
    const max = selectedScores.length * 2;
    return {
      section: category,
      score,
      max,
      percent: max ? Math.round((score / max) * 100) : 0,
    };
  });
  const total = results.reduce((sum, item) => sum + item.score, 0);
  const max = results.reduce((sum, item) => sum + item.max, 0);
  const ratio = total / max;
  return { results, ratio };
}
