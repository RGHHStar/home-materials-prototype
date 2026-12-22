import { state, qs, qsa, t } from "./session.mjs";
import { assessmentCategories, assessmentQuestions } from "./questions.mjs";
function renderAssessment() {
  if (state.assessmentComplete) {
    showAssessmentResults();
    return;
  }
  const question = assessmentQuestions[state.assessmentStep];
  const category = assessmentCategories[question.category];
  qs("#assessment-card").hidden = false;
  qs("#assessment-results").hidden = true;
  qs("#assessment-step-label").textContent = t("stepOf")(
    state.assessmentStep + 1,
    assessmentQuestions.length,
  );
  qs("#assessment-section-name").textContent = category[state.lang].name;
  updateAssessmentProgress();
  const answer = state.assessmentAnswers[question.id];
  const languageIndex = state.lang === "fr" ? 1 : 0;
  if (question.type === "scale") {
    const value =
      answer === undefined
        ? 50
        : Math.round((answer / (question.options.length - 1)) * 100);
    const chosenLabel =
      answer === undefined
        ? t("moveSlider")
        : question.options[answer][languageIndex];
    qs("#assessment-questions").innerHTML =
      `<fieldset class="assessment-question single-question"><legend><span>${state.assessmentStep + 1}</span>${question[state.lang]}</legend><div class="slider-answer"><div class="slider-value"><div><small>${answer === undefined ? "" : t("currentAnswer")}</small><strong id="slider-current-value">${chosenLabel}</strong></div></div><input type="range" min="0" max="100" step="1" value="${value}" style="--slider-progress:${value}%" data-assessment-slider="${question.id}" aria-label="${question[state.lang]}"><div class="slider-labels">${question.options.map((option, index) => `<button type="button" class="${answer === index ? "active" : ""}" data-slider-choice="${index}"><i></i><span>${option[languageIndex]}</span></button>`).join("")}</div></div></fieldset>`;
  } else {
    qs("#assessment-questions").innerHTML =
      `<fieldset class="assessment-question single-question"><legend><span>${state.assessmentStep + 1}</span>${question[state.lang]}</legend><div class="assessment-options choice-options">${question.options.map((option, index) => `<label><input type="radio" name="${question.id}" value="${index}" data-assessment-key="${question.id}" ${answer === index ? "checked" : ""}><span><i>${String.fromCharCode(65 + index)}</i>${option[languageIndex]}</span></label>`).join("")}</div></fieldset>`;
  }
  qs("#assessment-error").textContent = "";
  qs("#assessment-back").hidden = state.assessmentStep === 0;
  qs("#assessment-next").disabled = answer === undefined;
  qs("#assessment-next").innerHTML =
    `<span>${state.assessmentStep === assessmentQuestions.length - 1 ? t("seeResults") : t("nextButton")}</span> <span aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#icon-right"/></svg></span>`;
}

function updateAssessmentProgress() {
  const completed = Object.keys(state.assessmentAnswers).length;
  const percent = Math.round((completed / assessmentQuestions.length) * 100);
  qs("#assessment-percent").textContent = `${percent}%`;
  qs("#assessment-progress-bar").style.width = `${percent}%`;
}

function moveAssessment(direction) {
  if (direction < 0) {
    state.assessmentStep = Math.max(0, state.assessmentStep - 1);
    renderAssessment();
    return;
  }
  const question = assessmentQuestions[state.assessmentStep];
  if (state.assessmentAnswers[question.id] === undefined) {
    qs("#assessment-error").textContent = t("answerAll");
    return;
  }
  if (state.assessmentStep < assessmentQuestions.length - 1) {
    state.assessmentStep += 1;
    renderAssessment();
  } else {
    state.assessmentComplete = true;
    showAssessmentResults();
  }
}

function showAssessmentResults() {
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
      .map(
        (question) =>
          question.options[state.assessmentAnswers[question.id]]?.[2],
      )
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
  const level = ratio <= 0.33 ? "Low" : ratio <= 0.66 ? "Moderate" : "High";
  const top = [...results].sort((a, b) => b.percent - a.percent).slice(0, 3);
  qs("#assessment-card").hidden = true;
  const container = qs("#assessment-results");
  container.hidden = false;
  container.innerHTML = `<div class="results-hero impact-${level.toLowerCase()}"><div><div class="step-tag">${t("assessmentResultTag")}</div><h2>${t(`impact${level}`)}</h2><p>${t(`impact${level}Intro`)}</p></div><div class="impact-gauge"><strong>${Math.round(ratio * 100)}</strong><span>/ 100</span><small>${t("impactTitle")}</small></div></div><div class="assessment-result-grid"><section><h3>${t("categoryBreakdown")}</h3><div class="category-bars">${results.map((item) => `<div class="category-bar"><div><span>${item.section[state.lang].name}</span><b>${item.score}/${item.max} ${t("pointsLabel")}</b></div><i><em style="width:${item.percent}%"></em></i></div>`).join("")}</div></section><aside><h3>${t("highestDrivers")}</h3>${top.map((item, index) => `<div class="review-item"><span>${index + 1}</span><div><b>${item.section[state.lang].name}</b><p>${item.section[state.lang].review}</p></div></div>`).join("")}</aside></div><button type="button" class="secondary-btn" id="assessment-restart">${t("restartAssessment")}</button>`;
}

function updateAssessmentSlider(slider, value) {
  const question = assessmentQuestions[state.assessmentStep];
  if (!question || question.type !== "scale") return;
  const numericValue = Math.max(0, Math.min(100, Number(value)));
  const index = Math.round(
    (numericValue / 100) * (question.options.length - 1),
  );
  slider.value = String(numericValue);
  slider.style.setProperty("--slider-progress", `${numericValue}%`);
  state.assessmentAnswers[slider.dataset.assessmentSlider] = index;
  const current = qs("#slider-current-value");
  if (current)
    current.textContent = question.options[index][state.lang === "fr" ? 1 : 0];
  const label = qs(".slider-value small");
  if (label) label.textContent = t("currentAnswer");
  qsa("[data-slider-choice]").forEach((button) =>
    button.classList.toggle(
      "active",
      Number(button.dataset.sliderChoice) === index,
    ),
  );
  qs("#assessment-next").disabled = false;
  qs("#assessment-error").textContent = "";
  updateAssessmentProgress();
}
function snapAssessmentSlider(slider) {
  const question = assessmentQuestions[state.assessmentStep];
  if (!question || question.type !== "scale") return;
  const start = Number(slider.value);
  const index = Math.round((start / 100) * (question.options.length - 1));
  const target = Math.round((index / (question.options.length - 1)) * 100);
  if (slider._snapFrame) cancelAnimationFrame(slider._snapFrame);
  const started = performance.now();
  const duration = 190;
  slider.classList.add("snapping");
  const animate = (now) => {
    const progress = Math.min(1, (now - started) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    updateAssessmentSlider(slider, start + (target - start) * eased);
    if (progress < 1) slider._snapFrame = requestAnimationFrame(animate);
    else {
      slider._snapFrame = null;
      slider.classList.remove("snapping");
      updateAssessmentSlider(slider, target);
    }
  };
  slider._snapFrame = requestAnimationFrame(animate);
}

document.addEventListener("click", (event) => {
  const sliderChoice = event.target.closest("[data-slider-choice]");
  if (sliderChoice) {
    const question = assessmentQuestions[state.assessmentStep];
    state.assessmentAnswers[question.id] = Number(
      sliderChoice.dataset.sliderChoice,
    );
    renderAssessment();
  }
  if (event.target.closest("#assessment-next")) moveAssessment(1);
  if (event.target.closest("#assessment-back")) moveAssessment(-1);
  if (event.target.closest("#assessment-restart")) {
    state.assessmentStep = 0;
    state.assessmentAnswers = {};
    state.assessmentComplete = false;
    renderAssessment();
  }
});
document.addEventListener("change", (event) => {
  const slider = event.target.closest("[data-assessment-slider]");
  if (slider) {
    snapAssessmentSlider(slider);
    return;
  }
  const assessment = event.target.closest("[data-assessment-key]");
  if (assessment) {
    state.assessmentAnswers[assessment.dataset.assessmentKey] = Number(
      assessment.value,
    );
    qs("#assessment-error").textContent = "";
    qs("#assessment-next").disabled = false;
    updateAssessmentProgress();
    return;
  }
});
document.addEventListener("input", (event) => {
  const slider = event.target.closest("[data-assessment-slider]");
  if (!slider) return;
  if (slider._snapFrame) {
    cancelAnimationFrame(slider._snapFrame);
    slider._snapFrame = null;
  }
  updateAssessmentSlider(slider, slider.value);
});
document.addEventListener("pointerdown", (event) => {
  const slider = event.target.closest("[data-assessment-slider]");
  if (slider?._snapFrame) {
    cancelAnimationFrame(slider._snapFrame);
    slider._snapFrame = null;
    slider.classList.remove("snapping");
  }
});

export { renderAssessment };
