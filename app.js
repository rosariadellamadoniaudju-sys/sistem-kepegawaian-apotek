const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const $ = (id) => document.getElementById(id);
let currentUser = null;

function showMessage(id, message, isError = false) {
  const el = $(id);
  el.textContent = message;
  el.classList.toggle("error", isError);
}
function todayISO() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
function formatDate(value) {
  return new Date(value + "T00:00:00").toLocaleDateString("id-ID", {
    day: "2-digit", month: "long", year: "numeric"
  });
}
function setLoggedIn(user) {
  currentUser = user;
  $("loginView").hidden = !!user;
  $("appView").hidden = !user;
  if (user) {
    $("employeeEmail").textContent = user.email || "Pegawai";
    $("todayLabel").textContent = new Date().toLocaleDateString("id-ID", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
    loadDashboard();
  }
}

async function loadDashboard() {
  await Promise.all([loadAttendance(), loadTasks()]);
}
async function loadAttendance() {
  const { data, error } = await db.from("attendance")
    .select("id, attendance_date, check_in")
    .eq("user_id", currentUser.id)
    .order("attendance_date", { ascending: false })
    .limit(10);
  if (error) {
    showMessage("attendanceMessage", "Gagal memuat absensi: " + error.message, true);
    return;
  }
  const todayRecord = data.find(row => row.attendance_date === todayISO());
  $("attendanceStatus").textContent = todayRecord
    ? "Sudah absen · " + new Date(todayRecord.check_in).toLocaleTimeString("id-ID", {hour:"2-digit",minute:"2-digit"})
    : "Belum absen";
  $("checkInBtn").disabled = !!todayRecord;
  $("checkInBtn").textContent = todayRecord ? "Sudah Absen Hari Ini" : "Absen Masuk";
  $("attendanceRows").innerHTML = data.length ? data.map(row =>
    `<tr><td>${formatDate(row.attendance_date)}</td><td>${new Date(row.check_in).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"})}</td></tr>`
  ).join("") : '<tr><td colspan="2">Belum ada data.</td></tr>';
}
async function loadTasks() {
  const { data, error } = await db.from("work_tasks")
    .select("id, title, file_path, created_at")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) {
    showMessage("taskMessage", "Gagal memuat tugas: " + error.message, true);
    return;
  }
  $("taskRows").innerHTML = data.length ? data.map(task =>
    `<li><strong>${escapeHtml(task.title)}</strong> — ${new Date(task.created_at).toLocaleString("id-ID")}<br><a href="#" data-path="${encodeURIComponent(task.file_path)}">Lihat file</a></li>`
  ).join("") : "<li>Belum ada tugas.</li>";
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage("loginMessage", "Sedang masuk...");
  const { data, error } = await db.auth.signInWithPassword({
    email: $("email").value.trim(),
    password: $("password").value
  });
  if (error) return showMessage("loginMessage", error.message, true);
  setLoggedIn(data.user);
});
$("logoutBtn").addEventListener("click", async () => {
  const { error } = await db.auth.signOut();
  if (error) return alert(error.message);
  setLoggedIn(null);
});
$("checkInBtn").addEventListener("click", async () => {
  showMessage("attendanceMessage", "Menyimpan absensi...");
  const { error } = await db.from("attendance").insert({
    user_id: currentUser.id,
    attendance_date: todayISO()
  });
  if (error) {
    showMessage("attendanceMessage",
      error.code === "23505" ? "Anda sudah melakukan absensi hari ini." : error.message, true);
  } else {
    showMessage("attendanceMessage", "Absensi berhasil disimpan.");
    await loadAttendance();
  }
});
$("taskForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = $("taskFile").files[0];
  const title = $("taskTitle").value.trim();
  if (!file) return;
  const allowed = ["application/pdf","application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/jpeg","image/png"];
  if (!allowed.includes(file.type)) return showMessage("taskMessage", "Jenis file tidak didukung.", true);
  if (file.size > 10 * 1024 * 1024) return showMessage("taskMessage", "Ukuran file maksimal 10 MB.", true);

  showMessage("taskMessage", "Mengunggah file...");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${currentUser.id}/${Date.now()}-${safeName}`;
  const { error: uploadError } = await db.storage.from("work-tasks").upload(path, file, {
    upsert: false, contentType: file.type
  });
  if (uploadError) return showMessage("taskMessage", uploadError.message, true);

  const { error: insertError } = await db.from("work_tasks").insert({
    user_id: currentUser.id, title, file_path: path
  });
  if (insertError) {
    await db.storage.from("work-tasks").remove([path]);
    return showMessage("taskMessage", insertError.message, true);
  }
  showMessage("taskMessage", "Tugas berhasil diunggah.");
  $("taskForm").reset();
  await loadTasks();
});
$("taskRows").addEventListener("click", async (event) => {
  const link = event.target.closest("a[data-path]");
  if (!link) return;
  event.preventDefault();
  const path = decodeURIComponent(link.dataset.path);
  const { data, error } = await db.storage.from("work-tasks").createSignedUrl(path, 60);
  if (error) return showMessage("taskMessage", error.message, true);
  window.open(data.signedUrl, "_blank", "noopener");
});

$("yearLabel").textContent = new Date().getFullYear();
(async function init() {
  if (SUPABASE_URL.includes("PROJECT-ID") || SUPABASE_ANON_KEY.includes("PASTE_")) {
    showMessage("loginMessage", "Atur URL dan anon key Supabase terlebih dahulu di config.js.", true);
  }
  const { data: { session } } = await db.auth.getSession();
  setLoggedIn(session?.user || null);
  db.auth.onAuthStateChange((_event, session) => setLoggedIn(session?.user || null));
})();
