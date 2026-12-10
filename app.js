/* ============================================================
   CONFIGURAÇÃO SUPABASE (Opcional: adicione sua URL do projeto)
   ============================================================ */
const SUPABASE_CONFIG = {
  url: "", // Ex: "https://seu-projeto.supabase.co"
  publishableKey: "sb_publishable_8C4LsYYffCoyIumMJ-UbMA_PK-epOVB"
};

const STORAGE_KEY = "planeeduc_state_v1";

const todayStr = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
};

const escapeHtml = (str) =>
  String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[m]));

const defaultState = () => ({
  theme: "light",
  currentUser: null,
  users: [],
  tasks: [],
  reminders: [],
  studyLogs: [],
  moodToday: null,
  linkedClass: null,
  activeTab: "tarefas"
});

let state = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? { ...defaultState(), ...saved } : defaultState();
  } catch {
    return defaultState();
  }
})();

const saveState = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

const showToast = (msg) => {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.add("hidden"), 2800);
};

/* ================= THEME ================= */
const applyTheme = () => {
  document.documentElement.setAttribute("data-theme", state.theme);
};

document.getElementById("theme-toggle").addEventListener("click", () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  applyTheme();
  saveState();
});

/* ================= PASSWORD EYE TOGGLE ================= */
document.querySelectorAll("[data-toggle-pass]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const inp = document.getElementById(btn.dataset.togglePass);
    inp.type = inp.type === "password" ? "text" : "password";
  });
});

/* ================= AUTH VIEWS ================= */
const showAuthView = (view) => {
  document.getElementById("view-login").classList.toggle("hidden", view !== "login");
  document.getElementById("view-register").classList.toggle("hidden", view !== "register");
  document.getElementById("app-shell").classList.toggle("hidden", view !== "app");
};

document.getElementById("go-register-btn").addEventListener("click", () => showAuthView("register"));
document.getElementById("go-login-btn").addEventListener("click", () => showAuthView("login"));
document.getElementById("back-to-login-btn").addEventListener("click", () => showAuthView("login"));

let selectedYear = "1º ano";
document.querySelectorAll("#reg-year-grid .year-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll("#reg-year-grid .year-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    selectedYear = pill.dataset.year;
  });
});

document.getElementById("open-terms-btn").addEventListener("click", () => {
  alert("Termos de Uso do PlaneEduc: Plataforma gratuita de organização escolar para estudantes. Seus dados ficam salvos localmente no seu navegador (ou na sua conta quando conectada). Contato: planeeduc@gmail.com.");
});

document.getElementById("forgot-pass-btn").addEventListener("click", () => {
  showToast("Recuperação disponível quando o backend estiver conectado. Use a conta de teste se precisar!");
});

document.getElementById("register-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("reg-name").value.trim();
  const email = document.getElementById("reg-email").value.trim().toLowerCase();
  const pass = document.getElementById("reg-password").value;
  const confirm = document.getElementById("reg-confirm").value;
  const stage = document.getElementById("reg-stage").value;

  if (pass !== confirm) {
    showToast("As senhas não coincidem.");
    return;
  }

  if (state.users.some((u) => u.email === email)) {
    showToast("Este e-mail já está cadastrado.");
    return;
  }

  const newUser = {
    name,
    email,
    password: pass,
    year: selectedYear,
    stage,
    turn: "Tempo Integral",
    goal: "Organizar meus estudos e rotina"
  };

  state.users.push(newUser);
  state.currentUser = newUser;
  saveState();
  enterApp();
  document.getElementById("modal-onboarding").classList.remove("hidden");
});

document.getElementById("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim().toLowerCase();
  const pass = document.getElementById("login-password").value;

  const user = state.users.find((u) => u.email === email && u.password === pass);
  if (!user) {
    showToast("E-mail ou senha incorretos.");
    return;
  }

  state.currentUser = user;
  saveState();
  enterApp();
});

document.getElementById("demo-login-btn").addEventListener("click", () => {
  const demoEmail = "estudante@planeeduc.com";
  let user = state.users.find((u) => u.email === demoEmail);
  if (!user) {
    user = {
      name: "Estudante PlaneEduc",
      email: demoEmail,
      password: "123456",
      year: "1º ano",
      stage: "Ensino Médio",
      turn: "Tempo Integral",
      goal: "Manter atividades e descanso em equilíbrio"
    };
    state.users.push(user);
  }
  state.currentUser = user;
  saveState();
  enterApp();
  showToast("Bem-vindo ao modo de demonstração!");
});

document.getElementById("logout-btn").addEventListener("click", () => {
  state.currentUser = null;
  saveState();
  showAuthView("login");
});

document.getElementById("onboarding-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (state.currentUser) {
    state.currentUser.turn = document.getElementById("onb-turn").value;
    state.currentUser.goal = document.getElementById("onb-goal").value.trim() || state.currentUser.goal;
    saveState();
    renderProfile();
  }
  document.getElementById("modal-onboarding").classList.add("hidden");
  showToast("Perfil configurado!");
});

/* ================= NAVIGATION ================= */
const switchTab = (tab) => {
  state.activeTab = tab;
  saveState();

  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
  document.getElementById(`tab-${tab}`).classList.remove("hidden");

  document.querySelectorAll(".bottom-nav .nav-item").forEach((n) => {
    n.classList.toggle("active", n.dataset.tab === tab);
  });

  document.getElementById("nav-dashboard-btn").classList.toggle("active", tab === "dashboard");
  renderAll();
};

document.querySelectorAll(".bottom-nav .nav-item").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

document.getElementById("nav-dashboard-btn").addEventListener("click", () => switchTab("dashboard"));
document.getElementById("brand-home").addEventListener("click", () => switchTab("tarefas"));
document.getElementById("go-link-school-btn").addEventListener("click", () => switchTab("turma"));
document.getElementById("dash-go-tasks").addEventListener("click", () => switchTab("tarefas"));

/* ================= MODALS ================= */
document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", () => document.getElementById(btn.dataset.closeModal).classList.add("hidden"));
});

document.getElementById("open-add-task").addEventListener("click", () => {
  document.getElementById("task-date").value = todayStr(0);
  document.getElementById("modal-task").classList.remove("hidden");
});

document.getElementById("open-add-rem").addEventListener("click", () => {
  document.getElementById("modal-rem").classList.remove("hidden");
});

/* ================= TASKS ================= */
let taskViewMode = "list";
let selectedCalDate = todayStr(0);

document.querySelectorAll("[data-task-view]").forEach((btn) => {
  btn.addEventListener("click", () => {
    taskViewMode = btn.dataset.taskView;
    document.querySelectorAll("[data-task-view]").forEach((b) => b.classList.toggle("active", b === btn));
    document.getElementById("tasks-list-view").classList.toggle("hidden", taskViewMode !== "list");
    document.getElementById("tasks-calendar-view").classList.toggle("hidden", taskViewMode !== "calendar");
    renderTasks();
  });
});

document.getElementById("task-form").addEventListener("submit", (e) => {
  e.preventDefault();
  state.tasks.push({
    id: Date.now().toString(),
    title: document.getElementById("task-title").value.trim(),
    subject: document.getElementById("task-subject").value.trim(),
    date: document.getElementById("task-date").value,
    priority: document.getElementById("task-priority").value,
    done: false
  });
  saveState();
  e.target.reset();
  document.getElementById("modal-task").classList.add("hidden");
  renderAll();
  showToast("Tarefa adicionada!");
});

const toggleTaskDone = (id) => {
  const t = state.tasks.find((x) => x.id === id);
  if (t) {
    t.done = !t.done;
    saveState();
    renderAll();
  }
};

const deleteTask = (id) => {
  state.tasks = state.tasks.filter((x) => x.id !== id);
  saveState();
  renderAll();
};

const buildTaskCard = (t) => `
  <div class="task-card">
    <div class="task-left">
      <button type="button" class="check-circle ${t.done ? "done" : ""}" onclick="window.__toggleTask('${t.id}')" aria-label="Concluir">
        ${t.done ? "✓" : ""}
      </button>
      <div>
        <div class="task-title ${t.done ? "done" : ""}">${escapeHtml(t.title)}</div>
        <div class="task-meta">
          <span class="badge">${escapeHtml(t.subject)}</span>
          ${t.priority === "Alta" ? '<span class="badge badge-orange">Prioridade Alta</span>' : ""}
          <span>${t.date.split("-").reverse().join("/")}</span>
        </div>
      </div>
    </div>
    <button type="button" class="icon-btn" onclick="window.__deleteTask('${t.id}')" title="Excluir">✕</button>
  </div>
`;

window.__toggleTask = toggleTaskDone;
window.__deleteTask = deleteTask;

const renderTasks = () => {
  document.getElementById("unlinked-banner").classList.toggle("hidden", Boolean(state.linkedClass));

  const today = todayStr(0);
  const tomorrow = todayStr(1);

  const tToday = state.tasks.filter((t) => t.date <= today);
  const tTomorrow = state.tasks.filter((t) => t.date === tomorrow);
  const tLater = state.tasks.filter((t) => t.date > tomorrow);

  document.getElementById("tasks-today").innerHTML = tToday.length
    ? `<div class="item-list">${tToday.map(buildTaskCard).join("")}</div>`
    : `<div class="empty-box">Nenhuma tarefa para hoje</div>`;

  document.getElementById("tasks-tomorrow").innerHTML = tTomorrow.length
    ? `<div class="item-list">${tTomorrow.map(buildTaskCard).join("")}</div>`
    : `<div class="empty-box">Nenhuma tarefa para amanhã</div>`;

  document.getElementById("tasks-later").innerHTML = tLater.length
    ? `<div class="item-list">${tLater.map(buildTaskCard).join("")}</div>`
    : `<div class="empty-box">Nenhuma tarefa futura</div>`;

  // Calendar view
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthName = now.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  document.getElementById("tasks-cal-month").textContent = monthName.charAt(0).toUpperCase() + monthName.slice(1);

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const heads = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => `<div class="cal-day-head">${d}</div>`).join("");

  let cells = "";
  for (let i = 0; i < firstDay; i++) cells += `<div></div>`;
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const hasTasks = state.tasks.some((t) => t.date === iso);
    const isToday = iso === today;
    cells += `
      <button type="button" class="cal-cell ${isToday ? "today" : ""}" onclick="window.__selectCalDay('${iso}')">
        <span>${day}</span>
        ${hasTasks ? '<span class="cal-dot"></span>' : ""}
      </button>
    `;
  }
  document.getElementById("tasks-cal-grid").innerHTML = heads + cells;

  const dayTasks = state.tasks.filter((t) => t.date === selectedCalDate);
  document.getElementById("tasks-cal-selected").innerHTML = `
    <div class="section-heading">Tarefas de ${selectedCalDate.split("-").reverse().join("/")}</div>
    ${dayTasks.length ? `<div class="item-list">${dayTasks.map(buildTaskCard).join("")}</div>` : `<div class="empty-box">Nenhuma tarefa neste dia</div>`}
  `;
};

window.__selectCalDay = (iso) => {
  selectedCalDate = iso;
  renderTasks();
};

/* ================= REMINDERS & POMODORO ================= */
document.querySelectorAll("[data-rem-view]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.remView;
    document.querySelectorAll("[data-rem-view]").forEach((b) => b.classList.toggle("active", b === btn));
    document.getElementById("rem-list-view").classList.toggle("hidden", mode !== "list");
    document.getElementById("rem-routine-view").classList.toggle("hidden", mode !== "calendar");
  });
});

document.getElementById("rem-form").addEventListener("submit", (e) => {
  e.preventDefault();
  state.reminders.push({
    id: Date.now().toString(),
    title: document.getElementById("rem-title").value.trim(),
    period: document.getElementById("rem-period").value,
    time: document.getElementById("rem-time").value
  });
  saveState();
  e.target.reset();
  document.getElementById("modal-rem").classList.add("hidden");
  renderAll();
  showToast("Lembrete criado!");
});

window.__deleteRem = (id) => {
  state.reminders = state.reminders.filter((r) => r.id !== id);
  saveState();
  renderAll();
};

const renderReminders = () => {
  const periods = [
    { key: "manha", el: "rem-manha", empty: "Nenhum lembrete para a manhã" },
    { key: "tarde", el: "rem-tarde", empty: "Nenhum lembrete para a tarde" },
    { key: "noite", el: "rem-noite", empty: "Nenhum lembrete para a noite" }
  ];
  periods.forEach((p) => {
    const list = state.reminders.filter((r) => r.period === p.key);
    document.getElementById(p.el).innerHTML = list.length
      ? `<div class="item-list">${list.map((r) => `
          <div class="task-card">
            <div>
              <div class="task-title">${escapeHtml(r.title)}</div>
              ${r.time ? `<div class="task-meta"><span>Horário: ${r.time}</span></div>` : ""}
            </div>
            <button type="button" class="icon-btn" onclick="window.__deleteRem('${r.id}')">✕</button>
          </div>
        `).join("")}</div>`
      : `<div class="empty-box">${p.empty}</div>`;
  });
};

// Timer Pomodoro
let timerSeconds = 25 * 60;
let timerRunning = false;
let timerInterval = null;
let isBreak = false;

const updateTimerUI = () => {
  const m = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
  const s = String(timerSeconds % 60).padStart(2, "0");
  document.getElementById("timer-display").textContent = `${m}:${s}`;
  document.getElementById("timer-mode-label").textContent = isBreak ? "Pausa para Descanso" : "Sessão de Estudo";
  document.getElementById("timer-start-btn").textContent = timerRunning ? "Pausar" : "Iniciar";
};

document.getElementById("timer-start-btn").addEventListener("click", () => {
  if (timerRunning) {
    clearInterval(timerInterval);
    timerRunning = false;
  } else {
    timerRunning = true;
    timerInterval = setInterval(() => {
      timerSeconds--;
      if (timerSeconds <= 0) {
        isBreak = !isBreak;
        timerSeconds = (isBreak ? 5 : 25) * 60;
        showToast(isBreak ? "Hora da pausa de 5 minutos!" : "De volta aos estudos!");
      }
      updateTimerUI();
    }, 1000);
  }
  updateTimerUI();
});

document.getElementById("timer-reset-btn").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerRunning = false;
  isBreak = false;
  timerSeconds = 25 * 60;
  updateTimerUI();
});

/* ================= PORTAL DA TURMA ================= */
document.getElementById("autofill-portal-btn").addEventListener("click", () => {
  document.getElementById("school-code").value = "CETI2026";
  document.getElementById("class-pass").value = "1A2026";
});

document.getElementById("portal-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const code = document.getElementById("school-code").value.trim().toUpperCase();
  const pass = document.getElementById("class-pass").value.trim().toUpperCase();

  if (code === "CETI2026" && pass === "1A2026") {
    state.linkedClass = {
      code: "CETI2026",
      name: "CETI Modelo — 1º Ano A",
      info: "Ensino Médio • Tempo Integral",
      notices: [
        { title: "Simulado de Ciências da Natureza", detail: "Sexta-feira às 08h00 • Trazer caneta preta." },
        { title: "Entrega do trabalho de História", detail: "Prazo prorrogado para segunda-feira." }
      ],
      schedule: [
        { day: "Segunda", subjects: "Matemática, Português, Biologia, Projeto de Vida" },
        { day: "Terça", subjects: "Física, História, Inglês, Estudo Orientado" },
        { day: "Quarta", subjects: "Química, Geografia, Redação, Educação Física" }
      ]
    };
    saveState();
    renderAll();
    showToast("Conta vinculada à turma CETI2026!");
  } else {
    showToast("Código ou senha inválidos. Use CETI2026 / 1A2026 para testar.");
  }
});

document.getElementById("unlink-school-btn").addEventListener("click", () => {
  state.linkedClass = null;
  saveState();
  renderAll();
  showToast("Turma desvinculada.");
});

const renderPortal = () => {
  const linked = Boolean(state.linkedClass);
  document.getElementById("portal-unlinked-view").classList.toggle("hidden", linked);
  document.getElementById("portal-linked-view").classList.toggle("hidden", !linked);

  if (linked) {
    document.getElementById("linked-school-title").textContent = state.linkedClass.name;
    document.getElementById("linked-school-sub").textContent = state.linkedClass.info;
    document.getElementById("class-notices").innerHTML = state.linkedClass.notices.map((n) => `
      <div class="task-card">
        <div>
          <div class="task-title">${escapeHtml(n.title)}</div>
          <div class="task-meta"><span>${escapeHtml(n.detail)}</span></div>
        </div>
      </div>
    `).join("");
    document.getElementById("class-schedule").innerHTML = state.linkedClass.schedule.map((s) => `
      <div class="task-card">
        <div>
          <div class="task-title">${escapeHtml(s.day)}</div>
          <div class="task-meta"><span>${escapeHtml(s.subjects)}</span></div>
        </div>
      </div>
    `).join("");
  }
};

/* ================= PROGRESS & MOOD ================= */
const moodMessages = {
  "Muito triste": "Tudo bem ter dias difíceis. Respire fundo, faça uma coisa de cada vez e reserve um tempo para descansar.",
  "Triste": "Que tal fazer uma pausa leve hoje e priorizar apenas o essencial?",
  "Neutro": "Um passo de cada vez! Manter a constância é o segredo para avançar sem pressão.",
  "Feliz": "Ótimo! Aproveite esse bom momento para adiantar uma atividade importante.",
  "Muito feliz": "Energia lá em cima! Continue mantendo o equilíbrio entre estudos e lazer."
};

document.querySelectorAll("#mood-grid .mood-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.moodToday = btn.dataset.mood;
    saveState();
    renderProgress();
    showToast("Humor registrado!");
  });
});

const renderProgress = () => {
  const total = state.tasks.length;
  const done = state.tasks.filter((t) => t.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  document.getElementById("prog-count").textContent = `${done} de ${total}`;
  document.getElementById("prog-bar").style.width = `${pct}%`;
  document.getElementById("prog-pct").textContent = `${pct}%`;

  const pendingMap = {};
  state.tasks.filter((t) => !t.done).forEach((t) => {
    pendingMap[t.subject] = (pendingMap[t.subject] || 0) + 1;
  });
  const sortedSubjects = Object.entries(pendingMap).sort((a, b) => b[1] - a[1]);

  document.getElementById("pending-subjects").innerHTML = sortedSubjects.length
    ? `<div class="item-list">${sortedSubjects.map(([subj, count]) => `
        <div class="task-card">
          <span class="task-title">${escapeHtml(subj)}</span>
          <span class="badge badge-orange">${count} pendente(s)</span>
        </div>
      `).join("")}</div>`
    : `<div class="empty-box">Nenhuma tarefa pendente</div>`;

  document.querySelectorAll("#mood-grid .mood-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mood === state.moodToday);
  });
  document.getElementById("mood-feedback-text").textContent = state.moodToday ? moodMessages[state.moodToday] : "";
};

/* ================= PROFILE & FEEDBACK ================= */
document.getElementById("profile-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (state.currentUser) {
    state.currentUser.turn = document.getElementById("prof-turn").value;
    state.currentUser.goal = document.getElementById("prof-goal").value.trim();
    saveState();
    showToast("Preferências atualizadas!");
  }
});

document.getElementById("feedback-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const msg = document.getElementById("feedback-msg").value.trim();
  const subject = encodeURIComponent("Sugestão / Feedback - PlaneEduc");
  const body = encodeURIComponent(msg);
  window.open(`mailto:planeeduc@gmail.com?subject=${subject}&body=${body}`, "_blank");
  e.target.reset();
  showToast("Feedback preparado para planeeduc@gmail.com!");
});

document.getElementById("reset-demo-btn").addEventListener("click", () => {
  if (confirm("Deseja limpar todas as tarefas, lembretes e vínculos locais?")) {
    state.tasks = [];
    state.reminders = [];
    state.studyLogs = [];
    state.linkedClass = null;
    state.moodToday = null;
    saveState();
    renderAll();
    showToast("Dados locais limpos!");
  }
});

const renderProfile = () => {
  if (!state.currentUser) return;
  document.getElementById("profile-avatar").textContent = state.currentUser.name.charAt(0).toUpperCase();
  document.getElementById("profile-name").textContent = state.currentUser.name;
  document.getElementById("profile-email").textContent = state.currentUser.email;
  document.getElementById("profile-year-badge").textContent = `${state.currentUser.year} • ${state.currentUser.stage || "Ensino Médio"}`;
  document.getElementById("prof-turn").value = state.currentUser.turn || "Tempo Integral";
  document.getElementById("prof-goal").value = state.currentUser.goal || "";
};

/* ================= DASHBOARD & STUDY LOGS ================= */
document.getElementById("study-log-form").addEventListener("submit", (e) => {
  e.preventDefault();
  state.studyLogs.unshift({
    id: Date.now().toString(),
    subject: document.getElementById("study-subject").value.trim(),
    topic: document.getElementById("study-topic").value.trim(),
    date: new Date().toLocaleDateString("pt-BR")
  });
  saveState();
  e.target.reset();
  renderDashboard();
  showToast("Estudo registrado!");
});

const renderDashboard = () => {
  const firstName = state.currentUser ? state.currentUser.name.split(" ")[0] : "Estudante";
  document.getElementById("dash-greeting").textContent = `Olá, ${firstName}!`;
  document.getElementById("dash-pending").textContent = state.tasks.filter((t) => !t.done).length;
  document.getElementById("dash-done").textContent = state.tasks.filter((t) => t.done).length;
  document.getElementById("dash-rem").textContent = state.reminders.length;

  document.getElementById("study-logs-list").innerHTML = state.studyLogs.length
    ? `<div class="item-list">${state.studyLogs.map((l) => `
        <div class="task-card">
          <div>
            <div class="task-title">${escapeHtml(l.subject)}</div>
            <div class="task-meta"><span>${escapeHtml(l.topic)}</span> • <span>${l.date}</span></div>
          </div>
        </div>
      `).join("")}</div>`
    : `<div class="empty-box">Nenhum estudo registrado ainda</div>`;
};

const renderAll = () => {
  renderTasks();
  renderReminders();
  renderPortal();
  renderProgress();
  renderProfile();
  renderDashboard();
};

const enterApp = () => {
  showAuthView("app");
  switchTab(state.activeTab || "tarefas");
};

/* ================= INIT ================= */
applyTheme();
if (state.currentUser) {
  enterApp();
} else {
  showAuthView("login");
}
