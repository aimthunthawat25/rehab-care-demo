// Browser-only replacement for the Flask API, used by `npm run build:demo`.
// Every person below is fictional. Changes stay in the visitor's own tab.
import { DEMO_PASSWORD, DEMO_USERNAME } from "./demoMode";

const STATE_KEY = "rehabDemoState_v1";
const SESSION_KEY = "rehabDemoSession";
const DAY = 24 * 60 * 60 * 1000;

const CATALOG = {
  arm: [
    "ยกแขนขึ้นลง", "หมุนไหล่ไปด้านหน้า", "หมุนไหล่ไปด้านหลัง", "งอศอกเข้าออก", "เหยียดศอก",
    "กำมือและแบมือ", "หมุนข้อมือ", "ยกแขนด้านข้าง", "ดันกำแพงบริหารไหล่", "เหยียดแขนเหนือศีรษะ",
  ],
  leg: [
    "ยกเข่าสูง", "เหยียดเข่าตรง", "งอเข่า", "ยกขาตรง", "ยืนเขย่งปลายเท้า",
    "กางขาออกด้านข้าง", "เหยียดขาไปด้านหลัง", "นั่งลุกจากเก้าอี้", "ยืนทรงตัวขาเดียว",
  ],
};

const FOODS = [
  ["ข้าวต้มหมู", 220, "under,normal", true, null],
  ["ข้าวกล้องกับอกไก่", 360, "under,normal,high", false, null],
  ["ปลานึ่งกับผักลวก", 280, "normal,high", true, null],
  ["แกงจืดเต้าหู้", 180, "under,normal,high", true, null],
  ["สลัดอกไก่", 260, "normal,high", false, null],
  ["ข้าวกับไข่ตุ๋น", 300, "under,normal", true, null],
  ["โจ๊กปลา", 210, "under,normal,high", true, null],
  ["ต้มยำปลา", 240, "normal,high", false, "ความดัน"],
  ["ข้าวโอ๊ตกับนม", 250, "under,normal", true, "เบาหวาน"],
  ["ซุปผักกับเต้าหู้", 190, "normal,high", true, null],
  ["ข้าวกล้องกับปลาย่าง", 340, "under,normal,high", false, null],
  ["แกงเลียงกับข้าวกล้อง", 300, "normal,high", true, null],
].map(([name, calories, groups, soft, avoid], index) => ({
  id: index + 1,
  name,
  calories,
  groups: groups.split(","),
  soft,
  avoid: avoid ? [avoid] : [],
  targetDisease: null,
}));

const TIPS = [
  "อบอุ่นร่างกายก่อนเริ่มกายภาพอย่างน้อย 5–10 นาที",
  "เคลื่อนไหวช้า ๆ และควบคุมท่าทางให้ถูกต้อง ไม่ต้องรีบ",
  "หายใจตามปกติระหว่างออกกำลังกายและไม่กลั้นหายใจ",
  "หยุดพักทันทีหากรู้สึกเจ็บมาก เวียนศีรษะ หน้ามืด หรือหายใจไม่สะดวก",
];

const daysAgo = (days) => new Date(Date.now() - days * DAY).toISOString();
const bmiOf = (weight, height) => Number((weight / (height / 100) ** 2).toFixed(2));

function levelOf(total) {
  if (total >= 80) return "ฟื้นฟูได้ดี";
  if (total >= 60) return "ระดับปานกลาง";
  if (total >= 40) return "ควรติดตามใกล้ชิด";
  return "ต้องได้รับการดูแล";
}

function createState() {
  const patients = [
    ["ตัวอย่าง หนึ่ง", 68, "Male", 72, 168, "ความดัน", "arm", "ยกแขนขึ้นลง", 60],
    ["ตัวอย่าง สอง", 74, "Female", 54, 155, "เบาหวาน", "leg", "ยกขาตรง", 45],
    ["ตัวอย่าง สาม", 59, "Male", 81, 172, "ข้อเข่าเสื่อม", "leg", "นั่งลุกจากเก้าอี้", 30],
    ["ตัวอย่าง สี่", 63, "Female", 43, 158, "", "arm", "ยกแขนด้านข้าง", 14],
    ["ตัวอย่าง ห้า", 71, "Female", 66, 160, "ความดัน", "leg", "ยืนเขย่งปลายเท้า", 3],
  ].map(([name, age, gender, weight, height, disease, type, exercise, days], index) => ({
    id: index + 1,
    name,
    age,
    gender,
    weight,
    height,
    disease,
    phone: "000-000-0000",
    exercise_type: type,
    exercise,
    note: "ข้อมูลสมมติสำหรับสาธิต",
    created_at: daysAgo(days),
  }));

  const exercises = [];
  const results = [];
  const assessments = [];
  const bmi = [];
  patients.forEach((patient) => {
    const program = [
      ["ยกแขนขึ้นลง", "ยกแขนขึ้นลงช้า ๆ และหยุดเมื่อมีอาการเจ็บ", 10, 1, "arm"],
      ["ยกขาขึ้นลง", "จับพนักเก้าอี้เพื่อช่วยทรงตัวและยกขาทีละข้าง", 10, 1, "leg"],
      ["นั่งลุกจากเก้าอี้", "วางเท้าให้มั่นคง แล้วลุกและนั่งลงอย่างช้า ๆ", 8, 2, "leg"],
    ];
    program.forEach(([exercise, advice, reps, score, category]) => exercises.push({
      id: exercises.length + 1,
      patient_id: patient.id,
      exercise,
      advice,
      reps,
      score,
      category,
      duration_minutes: 10,
      image: null,
    }));

    const first = exercises.find((item) => item.patient_id === patient.id);
    [[6, 6, 240], [3, 8, 200], [1, 10, 170]].forEach(([days, reps, seconds]) => results.push({
      id: results.length + 1,
      patient_id: patient.id,
      patient_exercise_id: first.id,
      exercise_name: first.exercise,
      target_reps: 10,
      completed_reps: reps,
      target_duration_seconds: 600,
      elapsed_seconds: seconds,
      completion_reason: reps >= 10 ? "reps" : "time",
      completed_at: daysAgo(days),
    }));

    [[21, 2, 3], [10, 3, 3], [2, 4, 3 + (patient.id % 2)]].forEach(([days, base, other]) => {
      const total = (base * 3 + other * 2) * 4;
      assessments.push({
        id: assessments.length + 1,
        user_id: patient.id,
        pain: base,
        walk: base,
        balance: other,
        strength: base,
        daily: other,
        total,
        level: levelOf(total),
        date: daysAgo(days),
      });
    });

    [20, 2].forEach((days, index) => bmi.push({
      id: bmi.length + 1,
      patient_id: patient.id,
      bmi: bmiOf(patient.weight + (index ? 0 : 1), patient.height),
      calories: 1800,
      created_at: daysAgo(days),
    }));
  });

  return {
    nextId: 1000,
    patients,
    exercises,
    results,
    assessments,
    bmi,
    users: [
      { id: 1, username: DEMO_USERNAME, role: "admin", is_active: true, created_at: daysAgo(90), last_login_at: daysAgo(0) },
      { id: 2, username: "therapist-demo", role: "therapist", is_active: true, created_at: daysAgo(60), last_login_at: daysAgo(1) },
      { id: 3, username: "viewer-demo", role: "viewer", is_active: false, created_at: daysAgo(30), last_login_at: null },
    ],
    audit: [
      { id: 1, actor_username: DEMO_USERNAME, target_username: "therapist-demo", action: "user_created", details: "role=therapist", ip_address: "192.0.2.10", created_at: daysAgo(60) },
    ],
    logins: [
      { id: 1, username: "therapist-demo", success: true, suspicious: false, ip_address: "192.0.2.10", created_at: daysAgo(1) },
      { id: 2, username: "viewer-demo", success: false, suspicious: true, ip_address: "198.51.100.7", created_at: daysAgo(2) },
    ],
  };
}

function loadState() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STATE_KEY));
    if (saved) return saved;
  } catch {
    // Unreadable state: start again from the sample data.
  }
  return createState();
}

const saveState = (state) => sessionStorage.setItem(STATE_KEY, JSON.stringify(state));

const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json" },
});
const ok = (data) => reply({ status: "success", data });
const fail = (message, status) => reply({ status: "error", message, error: message }, status);

function readBody(body) {
  if (!body) return {};
  if (body instanceof FormData) {
    // Uploaded pictures are dropped: there is no server to store them.
    return Object.fromEntries([...body.entries()].filter(([, value]) => typeof value === "string"));
  }
  return JSON.parse(body);
}

function resultsWithTrend(state, patientId) {
  const previousRates = {};
  return state.results
    .filter((item) => item.patient_id === patientId)
    .sort((a, b) => new Date(a.completed_at) - new Date(b.completed_at))
    .map((item) => {
      const rate = item.completed_reps / (Math.max(1, item.elapsed_seconds) / 60);
      const previous = previousRates[item.exercise_name];
      previousRates[item.exercise_name] = rate;
      if (previous === undefined) return { ...item, trend: "first", reps_per_minute_change: 0 };
      const change = Number((rate - previous).toFixed(1));
      const trend = change > 0 ? "improved" : change < 0 ? "declined" : "stable";
      return { ...item, trend, reps_per_minute_change: change };
    })
    .reverse();
}

const assessmentsOf = (state, patientId) => state.assessments
  .filter((item) => item.user_id === patientId)
  .sort((a, b) => new Date(a.date) - new Date(b.date));

function analyse(state, patientId) {
  const results = state.results.filter((item) => item.patient_id === patientId);
  const scores = assessmentsOf(state, patientId).map((item) => item.total);
  if (!results.length && !scores.length) return null;
  const done = results.filter((item) => item.completed_reps >= item.target_reps).length;
  const rate = results.length ? Math.round((done / results.length) * 100) : 0;
  const change = scores.length > 1 ? scores.at(-1) - scores.at(-2) : 0;
  const trend = change > 0 ? "improved" : change < 0 ? "declined" : "stable";
  const headline = { improved: "แนวโน้มดีขึ้น", declined: "ควรติดตามใกล้ชิด", stable: "อาการคงที่" }[trend];
  return {
    trend,
    headline: `${headline} (ตัวอย่าง)`,
    summary: "ผลสรุปตัวอย่างจากข้อมูลสมมติในเว็บเดโม",
    evidence: [`ฝึกครบเป้าหมาย ${done} จาก ${results.length} ครั้ง`, `คะแนนประเมินล่าสุด ${scores.at(-1) ?? "-"}/100`],
    recommendations: ["ฝึกตามโปรแกรมอย่างสม่ำเสมอ", "หยุดพักและแจ้งผู้ดูแลเมื่อมีอาการเจ็บ"],
    metrics: { completion_rate: rate, latest_score: scores.at(-1) ?? null },
  };
}

function chatReply(message = "") {
  if (/เจ็บหน้าอก|หายใจไม่ออก|หมดสติ|หน้าเบี้ยว|แขนขาอ่อนแรง/.test(message)) {
    return "อาการนี้อาจเป็นภาวะฉุกเฉิน กรุณาหยุดออกกำลังกายและโทร 1669 หรือไปโรงพยาบาลทันที";
  }
  if (/เจ็บ|ปวด|เวียนหัว|หน้ามืด|หอบ/.test(message)) {
    return "กรุณาหยุดพักทันที อย่าฝืนทำต่อ หากอาการไม่ดีขึ้นให้ติดต่อผู้ดูแลหรือพบแพทย์";
  }
  return "นี่คือคำตอบตัวอย่าง เว็บเดโมไม่ได้เชื่อมต่อ AI และไม่ได้ส่งข้อความของคุณออกไป ระบบจริงใช้ Gemini ช่วยตอบคำถาม";
}

const sessionPayload = (user) => ({
  status: "success",
  csrf_token: "demo",
  user: { id: user.id, username: user.username, role: user.role },
});

function patientFields(data) {
  const fields = { ...data };
  ["age", "weight", "height"].forEach((key) => { fields[key] = Number(fields[key]); });
  return fields;
}

function exerciseFields(data) {
  const fields = { ...data };
  ["reps", "score", "duration_minutes"].forEach((key) => { fields[key] = Number(fields[key]); });
  return fields;
}

function handleAuth(state, method, path, data) {
  const user = state.users.find((item) => item.id === 1);
  if (path === "/api/auth/login") {
    if (data.username !== DEMO_USERNAME || data.password !== DEMO_PASSWORD) {
      return fail(`เว็บเดโมใช้ได้เฉพาะบัญชี ${DEMO_USERNAME} / ${DEMO_PASSWORD}`, 401);
    }
    sessionStorage.setItem(SESSION_KEY, "true");
    return reply(sessionPayload(user));
  }
  if (path === "/api/auth/logout") {
    sessionStorage.removeItem(SESSION_KEY);
    return ok(null);
  }
  if (sessionStorage.getItem(SESSION_KEY) !== "true") return fail("Unauthorized", 401);
  if (path === "/api/auth/session") return reply(sessionPayload(user));
  if (path === "/api/auth/audit-logs") return ok([...state.audit].reverse());
  if (path === "/api/auth/login-events") {
    if (method === "DELETE") state.logins = [];
    return ok(state.logins);
  }

  const audit = (action, target, details = "") => state.audit.push({
    id: state.nextId++,
    actor_username: DEMO_USERNAME,
    target_username: target,
    action,
    details,
    ip_address: "192.0.2.10",
    created_at: daysAgo(0),
  });

  if (path === "/api/auth/users") {
    if (method === "POST") {
      if (state.users.some((item) => item.username === data.username)) return fail("ชื่อผู้ใช้นี้มีอยู่แล้ว", 409);
      // The password is deliberately not kept.
      state.users.push({
        id: state.nextId++, username: data.username, role: data.role, is_active: true, created_at: daysAgo(0), last_login_at: null,
      });
      audit("user_created", data.username, `role=${data.role}`);
    }
    return ok(state.users.map((item) => ({ ...item, is_current: item.id === 1 })));
  }

  const match = path.match(/^\/api\/auth\/users\/(\d+)(?:\/(password|revoke-sessions))?$/);
  const target = match && state.users.find((item) => item.id === Number(match[1]));
  if (!target) return fail("ไม่พบข้อมูล", 404);
  if (match[2] === "password") audit("password_reset", target.username);
  else if (match[2] === "revoke-sessions") audit("sessions_revoked", target.username);
  else if (method === "DELETE") {
    state.users = state.users.filter((item) => item !== target);
    audit("user_deleted", target.username);
  } else {
    Object.assign(target, { role: data.role, is_active: data.is_active });
    audit("user_updated", target.username, `role=${data.role};active=${data.is_active}`);
  }
  return ok(null);
}

function handlePublic(state, path, data) {
  if (path === "/api/public/patients") return reply({ data: state.patients.map(({ id, name }) => ({ id, name })) });
  if (path === "/api/public/foods") return ok(FOODS);
  if (path === "/api/public/chat") return reply({ reply: chatReply(data.message) });
  if (path === "/api/public/exercise-results") {
    state.results.push({ ...data, id: state.nextId++, completed_at: daysAgo(0) });
    return ok(null);
  }
  const id = Number(path.match(/^\/api\/public\/patients\/(\d+)\/program$/)?.[1]);
  const patient = state.patients.find((item) => item.id === id);
  if (!patient) return fail("ไม่พบข้อมูลผู้ป่วย", 404);
  const results = resultsWithTrend(state, id);
  return reply({
    patient: { id, name: patient.name },
    exercises: state.exercises.filter((item) => item.patient_id === id).map((item) => ({
      ...item,
      last_result: results.find((result) => result.patient_exercise_id === item.id) || null,
    })),
    tips: TIPS,
  });
}

function handleClinical(state, method, path, data) {
  if (path === "/api/exercises") {
    return ok(Object.entries(CATALOG).flatMap(([category, names]) => names.map((name) => ({ name, category }))));
  }
  if (path === "/api/patients") return ok([...state.patients]);
  if (path === "/api/admin/add") {
    state.patients.push({ ...patientFields(data), id: state.nextId++, created_at: daysAgo(0) });
    return ok(null);
  }
  if (path === "/api/bmi") {
    state.bmi.push({
      id: state.nextId++, patient_id: Number(data.patient_id), bmi: data.bmi, calories: data.calories, created_at: daysAgo(0),
    });
    return ok(null);
  }
  if (path === "/api/assessment") {
    state.assessments.push({ ...data, id: state.nextId++, level: levelOf(data.total), date: daysAgo(0) });
    return ok(null);
  }

  const match = path.match(/^\/api\/(admin\/edit|patients|bmi|assessment|assessment-analysis|exercise-results|patient_exercises)\/(\d+)$/);
  if (!match) return fail("เว็บเดโมไม่รองรับคำสั่งนี้", 404);
  const [, resource, rawId] = match;
  const id = Number(rawId);

  if (resource === "patients" || resource === "admin/edit") {
    const patient = state.patients.find((item) => item.id === id);
    if (!patient) return fail("ไม่พบข้อมูลผู้ป่วย", 404);
    if (method === "DELETE") state.patients = state.patients.filter((item) => item !== patient);
    if (resource === "admin/edit") Object.assign(patient, patientFields(data));
    return ok(patient);
  }
  if (resource === "bmi") {
    return ok(state.bmi.filter((item) => item.patient_id === id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
  }
  if (resource === "exercise-results") return ok(resultsWithTrend(state, id));
  if (resource === "assessment-analysis") return ok(analyse(state, id));
  if (resource === "assessment") {
    if (method === "DELETE") {
      state.assessments = state.assessments.filter((item) => item.id !== id);
      return ok(null);
    }
    return ok(assessmentsOf(state, id));
  }

  // patient_exercises: GET and POST take a patient id, PUT and DELETE take a record id.
  if (method === "POST") {
    state.exercises.push({ ...exerciseFields(data), id: state.nextId++, patient_id: id, category: "", image: null });
  } else if (method === "PUT") {
    const record = state.exercises.find((item) => item.id === id);
    if (!record) return fail("ไม่พบท่าฝึก", 404);
    Object.assign(record, exerciseFields(data));
  } else if (method === "DELETE") {
    state.exercises = state.exercises.filter((item) => item.id !== id);
  } else {
    return ok(state.exercises.filter((item) => item.patient_id === id));
  }
  return ok(null);
}

export async function demoFetch(path, init = {}) {
  if (init.signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const method = (init.method || "GET").toUpperCase();
  const data = readBody(init.body);
  const state = loadState();

  let response;
  if (path.startsWith("/api/auth/")) response = handleAuth(state, method, path, data);
  else if (path.startsWith("/api/public/")) response = handlePublic(state, path, data);
  else if (sessionStorage.getItem(SESSION_KEY) !== "true") response = fail("Unauthorized", 401);
  else response = handleClinical(state, method, path, data);

  saveState(state);
  return response;
}
