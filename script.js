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

const STORAGE_KEY = "havfam.relatives.v1";
let saved = loadSaved();
let lastDeleted = null;
let undoTimer = null;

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

function pathLabels(ans = answers) {
    if (ans.generation === "self") {
        return [
            LABELS.generation.self,
            ans.age ? LABELS.age[ans.age] : null,
            ans.gender ? LABELS.gender[ans.gender] : null,
        ].filter(Boolean);
    }
    if (ans.generation === "parent") {
        return [
            LABELS.generation.parent,
            ans.side ? LABELS.side[ans.side] : null,
            ans.siblingGender ? LABELS.siblingGender[ans.siblingGender] : null,
            ans.siblingAge ? LABELS.siblingAge[ans.siblingAge] : null,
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

function lookup(ans = answers) {
    if (ans.generation === "self") {
        const path = [ans.gender, ans.age];
        return {
            path: pathLabels(ans),
            title: GENERATION_TITLES[path.join(">")],
            spouse: GENERATION_TITLES[path.concat("spouse").join(">")],
            missingNote: ans.age === "younger"
                ? "តារាងនេះមានតែពាក្យហៅសម្រាប់អ្នកដែលច្រើនជាងអ្នក"
                : "មិនទាន់មានពាក្យហៅសម្រាប់ករណីនេះនៅក្នុងតារាងទេ",
        };
    }

    // The older/younger answer only changes the title for dad's brother.
    // For mom's siblings and dad's sister both answers give the same title.
    const ageKey = ans.siblingAge || "older";
    const path = [ans.side, ans.siblingGender, ageKey];
    return {
        path: pathLabels(ans),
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

    const outcome = lookup(answers);
    document.getElementById("resultPath").textContent = outcome.path.join(" › ");
    const saveForm = document.getElementById("saveForm");
    const saveInput = document.getElementById("relativeName");
    const saveStatus = document.getElementById("saveStatus");
    saveStatus.textContent = "";
    saveInput.value = "";
    saveForm.hidden = !outcome.title;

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

function loadSaved() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const list = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(list)) return [];
        return list.filter(entry => entry && typeof entry.name === "string" && entry.answers && typeof entry.answers === "object");
    } catch (error) {
        return [];
    }
}

function persistSaved() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
        return true;
    } catch (error) {
        return false;
    }
}

function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "r" + Date.now() + Math.floor(Math.random() * 10000);
}

function saveRelative(event) {
    event.preventDefault();
    const input = document.getElementById("relativeName");
    const status = document.getElementById("saveStatus");
    const name = input.value.trim();
    if (!name) {
        status.textContent = "សូមបញ្ចូលឈ្មោះជាមុនសិន";
        input.focus();
        return;
    }
    if (!lookup(answers).title) return;

    const existing = saved.find(entry => entry.name === name);
    if (existing) {
        existing.answers = { ...answers };
        status.textContent = "បានធ្វើបច្ចុប្បន្នភាព " + name;
    } else {
        saved.push({ id: newId(), name, answers: { ...answers } });
        status.textContent = "បានរក្សាទុក " + name;
    }
    if (!persistSaved()) {
        status.textContent = "មិនអាចរក្សាទុកក្នុងកម្មវិធីរុករកបានទេ";
    }
    input.value = "";
    document.getElementById("bookSearch").value = "";
    renderBook();
}

function renderBook() {
    const book = document.getElementById("book");
    const list = document.getElementById("bookList");
    const search = document.getElementById("bookSearch");
    const empty = document.getElementById("bookEmpty");
    const count = document.getElementById("bookCount");

    book.hidden = saved.length === 0;
    list.textContent = "";
    if (saved.length === 0) return;

    search.hidden = saved.length < 4;
    const query = search.value.trim().toLowerCase();
    const entries = saved.filter(entry => {
        if (!query) return true;
        const outcome = lookup(entry.answers);
        return entry.name.toLowerCase().includes(query) || (outcome.title || "").toLowerCase().includes(query);
    });
    count.textContent = saved.length >= 4 ? entries.length + " / " + saved.length : "";

    if (entries.length === 0) {
        empty.hidden = false;
        empty.textContent = "រកមិនឃើញឈ្មោះទេ";
        return;
    }
    empty.hidden = true;

    entries.forEach(entry => {
        const outcome = lookup(entry.answers);
        const card = document.createElement("li");
        card.className = "kin-card";

        const head = document.createElement("div");
        head.className = "kin-head";
        const nameEl = document.createElement("p");
        nameEl.className = "kin-name";
        nameEl.textContent = entry.name;
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "kin-delete";
        delBtn.textContent = "លុប";
        delBtn.setAttribute("aria-label", "លុប " + entry.name);
        delBtn.addEventListener("click", () => deleteSaved(entry.id));
        head.append(nameEl, delBtn);

        const rel = document.createElement("p");
        rel.className = "kin-rel";
        rel.textContent = outcome.path.join(" › ");

        const titles = document.createElement("div");
        titles.className = "kin-titles";
        titles.append(makeTitlePair("ហៅថា", outcome.title || "មិនទាន់មាន", false));
        if (outcome.spouse) titles.append(makeTitlePair("ដៃគូ", outcome.spouse, true));

        card.append(head, rel, titles);
        list.append(card);
    });
}

function makeTitlePair(label, word, isSpouse) {
    const pair = document.createElement("span");
    pair.className = "kin-pair";
    const labelEl = document.createElement("span");
    labelEl.className = "kin-label";
    labelEl.textContent = label;
    const wordEl = document.createElement("span");
    wordEl.className = "kin-word" + (isSpouse ? " kin-word-spouse" : "");
    wordEl.textContent = word;
    pair.append(labelEl, wordEl);
    return pair;
}

function deleteSaved(id) {
    const index = saved.findIndex(entry => entry.id === id);
    if (index === -1) return;
    lastDeleted = { entry: saved[index], index };
    saved.splice(index, 1);
    persistSaved();
    renderBook();
    document.getElementById("undoName").textContent = lastDeleted.entry.name;
    document.getElementById("undo").hidden = false;
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => {
        document.getElementById("undo").hidden = true;
        lastDeleted = null;
    }, 8000);
}

function undoDelete() {
    if (!lastDeleted) return;
    saved.splice(Math.min(lastDeleted.index, saved.length), 0, lastDeleted.entry);
    lastDeleted = null;
    persistSaved();
    renderBook();
    document.getElementById("undo").hidden = true;
    clearTimeout(undoTimer);
}

document.getElementById("saveForm").addEventListener("submit", saveRelative);
document.getElementById("bookSearch").addEventListener("input", renderBook);
renderBook();
showStep("step-1", false);
