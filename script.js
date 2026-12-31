const PARENT_TITLES = {
    "mom>brother>older": "គូ",
    "mom>brother>younger": "គូ",
    "mom>sister>older": "អ៊ី",
    "mom>sister>younger": "អ៊ី",
    "mom>brother>older>spouse": "គឹម",
    "mom>brother>younger>spouse": "គឹម",
    "mom>sister>older>spouse": "ទ្រា",
    "mom>sister>younger>spouse": "ទ្រា",

    "dad>brother>older": "បុិ",
    "dad>brother>younger": "ចិក",
    "dad>brother>older>spouse": "អ៊ីម",
    "dad>brother>younger>spouse": "ស៊ីម",
    "dad>sister>older": "កូវ",
    "dad>sister>younger": "កូវ",
    "dad>sister>older>spouse": "ទ្រា",
    "dad>sister>younger>spouse": "ទ្រា",
};

const GENERATION_TITLES = {
    "male>older": "ហ៊ា",
    "male>older>spouse": "សោ",
    "female>older": "ជែ",
    "female>older>spouse": "និង",
};

const LABELS = {
    generation: { self: "ជំនាន់របស់អ្នក", parent: "ជំនាន់ឪពុកម្តាយ" },
    age: { older: "ច្រើនជាងអ្នក", younger: "តិចជាងអ្នក" },
    gender: { male: "បុរស", female: "ស្ត្រី" },
    side: { mom: "ខាងម្តាយ", dad: "ខាងឪពុក" },
    siblingGender: { brother: "បងប្អូនប្រុស", sister: "បងប្អូនស្រី" },
    siblingAge: { older: "ច្រើនជាងឪពុកអ្នក", younger: "តិចជាងឪពុកអ្នក" },
};

let answers = emptyAnswers();
let history = [];
let currentStep = "step-1";

function emptyAnswers() {
    return {
        generation: null,
        age: null,
        gender: null,
        side: null,
        siblingGender: null,
        siblingAge: null,
    };
}

function showStep(stepId, focus) {
    currentStep = stepId;
    const stepEl = document.getElementById(stepId);
    document.querySelectorAll(".step").forEach(el => {
        el.classList.toggle("active", el === stepEl);
    });
    document.getElementById("result").hidden = true;
    document.getElementById("prevBtn").hidden = history.length === 0;
    updateCrumb();
    if (focus) {
        const firstOption = stepEl.querySelector(".option-btn");
        if (firstOption) firstOption.focus({ preventScroll: true });
    }
}

function navigate(stepId) {
    history.push(currentStep);
    showStep(stepId, true);
}

function updateCrumb() {
    const crumb = document.getElementById("crumb");
    const parts = pathLabels();
    if (currentStep === "step-1" || parts.length === 0) {
        crumb.hidden = true;
        crumb.textContent = "";
        return;
    }
    crumb.hidden = false;
    crumb.textContent = parts.join(" › ");
}

function pathLabels() {
    if (answers.generation === "self") {
        return [
            LABELS.generation.self,
            answers.age ? LABELS.age[answers.age] : null,
            answers.gender ? LABELS.gender[answers.gender] : null,
        ].filter(Boolean);
    }
    if (answers.generation === "parent") {
        return [
            LABELS.generation.parent,
            answers.side ? LABELS.side[answers.side] : null,
            answers.siblingGender ? LABELS.siblingGender[answers.siblingGender] : null,
            answers.siblingAge ? LABELS.siblingAge[answers.siblingAge] : null,
        ].filter(Boolean);
    }
    return [];
}

function selectGeneration(gen) {
    answers = emptyAnswers();
    answers.generation = gen;
    history = [];
    navigate(gen === "self" ? "step-2a" : "step-2b");
}

function selectAge(age) {
    answers.age = age;
    answers.gender = null;
    if (age === "older") {
        navigate("step-3a");
    } else {
        showResult();
    }
}

function selectGender(gender) {
    answers.gender = gender;
    showResult();
}

function selectSide(side) {
    answers.side = side;
    answers.siblingGender = null;
    answers.siblingAge = null;
    navigate("step-3b");
}

function selectSiblingGender(siblingGender) {
    answers.siblingGender = siblingGender;
    answers.siblingAge = null;
    if (answers.side === "dad" && siblingGender === "brother") {
        navigate("step-4b");
    } else {
        showResult();
    }
}

function selectSiblingAge(siblingAge) {
    answers.siblingAge = siblingAge;
    showResult();
}

function prevStep() {
    if (currentStep === "step-1") return;
    const prev = history.pop() || "step-1";
    clearFrom(prev);
    showStep(prev, true);
}

// Clear the answers for the question being shown again and anything after it,
// so the breadcrumb only lists answers that are still chosen.
function clearFrom(stepId) {
    if (stepId === "step-1") {
        answers = emptyAnswers();
    } else if (stepId === "step-2a") {
        answers.age = null;
        answers.gender = null;
    } else if (stepId === "step-3a") {
        answers.gender = null;
    } else if (stepId === "step-2b") {
        answers.side = null;
        answers.siblingGender = null;
        answers.siblingAge = null;
    } else if (stepId === "step-3b") {
        answers.siblingGender = null;
        answers.siblingAge = null;
    } else if (stepId === "step-4b") {
        answers.siblingAge = null;
    }
}

function restart() {
    answers = emptyAnswers();
    history = [];
    showStep("step-1", true);
}

function lookup(generation) {
    if (generation === "self") {
        const path = [answers.gender, answers.age];
        return {
            path: pathLabels(),
            title: GENERATION_TITLES[path.join(">")],
            spouse: GENERATION_TITLES[path.concat("spouse").join(">")],
            missingNote: answers.age === "younger"
                ? "តារាងនេះមានតែពាក្យហៅសម្រាប់អ្នកដែលច្រើនជាងអ្នក"
                : "មិនទាន់មានពាក្យហៅសម្រាប់ករណីនេះនៅក្នុងតារាងទេ",
        };
    }

    // The older/younger answer only changes the title for dad's brother.
    // For mom's siblings and dad's sister both answers give the same title.
    const ageKey = answers.siblingAge || "older";
    const path = [answers.side, answers.siblingGender, ageKey];
    return {
        path: pathLabels(),
        title: PARENT_TITLES[path.join(">")],
        spouse: PARENT_TITLES[path.concat("spouse").join(">")],
        missingNote: "មិនទាន់មានពាក្យហៅសម្រាប់ករណីនេះនៅក្នុងតារាងទេ",
    };
}

function showResult() {
    history.push(currentStep);
    currentStep = "result";
    document.querySelectorAll(".step").forEach(el => el.classList.remove("active"));
    document.getElementById("prevBtn").hidden = history.length === 0;
    document.getElementById("crumb").hidden = true;

    const outcome = lookup(answers.generation);
    document.getElementById("resultPath").textContent = outcome.path.join(" › ");

    const pair = document.getElementById("resultPair");
    const spouseWrap = document.getElementById("resultSpouseWrap");
    const missing = document.getElementById("resultMissing");
    const restartBtn = document.querySelector("#result .btn-primary");

    if (outcome.title) {
        document.getElementById("resultTitle").textContent = outcome.title;
        if (outcome.spouse) {
            document.getElementById("resultSpouse").textContent = outcome.spouse;
            spouseWrap.hidden = false;
            pair.classList.add("two-up");
        } else {
            spouseWrap.hidden = true;
            pair.classList.remove("two-up");
        }
        pair.hidden = false;
        missing.hidden = true;
        restartBtn.hidden = false;
    } else {
        document.getElementById("resultMissingNote").textContent = outcome.missingNote;
        pair.hidden = true;
        missing.hidden = false;
        restartBtn.hidden = false;
    }

    document.getElementById("result").hidden = false;
    restartBtn.focus({ preventScroll: true });
}

function getTitle() {
    showResult();
}

showStep("step-1", false);
