// ─── Tab Navigation ───
document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

// ─── Shared Helpers ───
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function uid() {
  return crypto.randomUUID();
}

function showModal(title, bodyHTML, onConfirm) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = bodyHTML;
  document.getElementById('modalOverlay').classList.remove('hidden');
  document.getElementById('modalConfirm').onclick = async () => {
    await onConfirm();
    document.getElementById('modalOverlay').classList.add('hidden');
  };
  document.getElementById('modalCancel').onclick = () => {
    document.getElementById('modalOverlay').classList.add('hidden');
  };
}

function hideModal() {
  document.getElementById('modalOverlay').classList.add('hidden');
}

// ─── Sync on load ───
document.getElementById('syncNowBtn').addEventListener('click', processSyncQueue);

// ───────────────────── ATTENDANCE ─────────────────────
async function renderAttendance() {
  const records = await dbGetByIndex('attendance', 'date', document.getElementById('attendanceDate').value || todayStr());
  const tbody = document.getElementById('attendanceBody');
  const empty = document.getElementById('attendanceEmpty');

  tbody.innerHTML = records
    .map(
      (r) => `<tr>
        <td>${esc(r.studentName)}</td>
        <td>
          <select class="att-status" data-id="${r.id}" data-date="${r.date}">
            <option value="present" ${r.status === 'present' ? 'selected' : ''}>Present</option>
            <option value="absent" ${r.status === 'absent' ? 'selected' : ''}>Absent</option>
            <option value="late" ${r.status === 'late' ? 'selected' : ''}>Late</option>
            <option value="excused" ${r.status === 'excused' ? 'selected' : ''}>Excused</option>
          </select>
        </td>
        <td><button class="btn btn-sm btn-danger" onclick="deleteAttendance('${r.id}')">Delete</button></td>
      </tr>`
    )
    .join('');
  empty.style.display = records.length ? 'none' : 'block';
}

async function deleteAttendance(id) {
  await dbDelete('attendance', id);
  renderAttendance();
}

document.getElementById('attendanceDate').addEventListener('change', renderAttendance);

document.getElementById('addStudentBtn').addEventListener('click', () => {
  const date = document.getElementById('attendanceDate').value || todayStr();
  showModal(
    'Add Student',
    `<label>Student name: <input type="text" id="newStudentName" class="input" /></label>`,
    async () => {
      const name = document.getElementById('newStudentName').value.trim();
      if (!name) return;
      const id = uid();
      const record = { id, studentName: name, status: 'present', date, synced: false };
      await dbPut('attendance', record);
      await enqueueSync('attendance', id, 'create', record);
      renderAttendance();
    }
  );
});

// ───────────────────── SCORES ─────────────────────
async function renderScores() {
  const records = await dbGetAll('scores');
  const search = (document.getElementById('scoreSearch').value || '').toLowerCase();
  const filtered = search ? records.filter((r) => r.studentName.toLowerCase().includes(search)) : records;
  const tbody = document.getElementById('scoresBody');
  const empty = document.getElementById('scoresEmpty');

  tbody.innerHTML = filtered
    .map(
      (r) => `<tr>
        <td>${esc(r.studentName)}</td>
        <td>${esc(r.subject)}</td>
        <td>${esc(r.score)}</td>
        <td>${esc(r.maxScore)}</td>
        <td>${r.date}</td>
        <td><button class="btn btn-sm btn-danger" onclick="deleteScore('${r.id}')">Delete</button></td>
      </tr>`
    )
    .join('');
  empty.style.display = filtered.length ? 'none' : 'block';
}

async function deleteScore(id) {
  await dbDelete('scores', id);
  renderScores();
}

document.getElementById('scoreSearch').addEventListener('input', renderScores);

document.getElementById('addScoreBtn').addEventListener('click', () => {
  showModal(
    'Add Score',
    `<label>Student: <input type="text" id="scoreStudent" class="input" /></label>
     <label>Subject: <input type="text" id="scoreSubject" class="input" value="Math" /></label>
     <label>Score: <input type="number" id="scoreValue" class="input" min="0" /></label>
     <label>Max Score: <input type="number" id="scoreMax" class="input" min="1" value="100" /></label>
     <label>Date: <input type="date" id="scoreDate" class="input" value="${todayStr()}" /></label>`,
    async () => {
      const id = uid();
      const record = {
        id,
        studentName: document.getElementById('scoreStudent').value.trim(),
        subject: document.getElementById('scoreSubject').value.trim(),
        score: Number(document.getElementById('scoreValue').value),
        maxScore: Number(document.getElementById('scoreMax').value),
        date: document.getElementById('scoreDate').value,
        synced: false,
      };
      if (!record.studentName || isNaN(record.score)) return;
      await dbPut('scores', record);
      await enqueueSync('score', id, 'create', record);
      renderScores();
    }
  );
});

// ───────────────────── NOTES ─────────────────────
async function renderNotes() {
  const notes = await dbGetAll('notes');
  const container = document.getElementById('notesContainer');
  const empty = document.getElementById('notesEmpty');
  notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  container.innerHTML = notes
    .map(
      (n) => `<div class="note-card">
        <div class="note-meta">${new Date(n.createdAt).toLocaleString()} ${n.synced ? '' : '<span class="badge">Pending</span>'}</div>
        <div class="note-content">${esc(n.content)}</div>
        <button class="btn btn-sm btn-danger" onclick="deleteNote('${n.id}')">Delete</button>
      </div>`
    )
    .join('');
  empty.style.display = notes.length ? 'none' : 'block';
}

async function deleteNote(id) {
  await dbDelete('notes', id);
  renderNotes();
}

document.getElementById('addNoteBtn').addEventListener('click', () => {
  showModal(
    'New Note',
    `<textarea id="noteContent" class="input" rows="6" placeholder="Write your note here..." style="width:100%"></textarea>`,
    async () => {
      const content = document.getElementById('noteContent').value.trim();
      if (!content) return;
      const id = uid();
      const record = { id, content, createdAt: new Date().toISOString(), synced: false };
      await dbPut('notes', record);
      await enqueueSync('note', id, 'create', record);
      renderNotes();
    }
  );
});

// ───────────────────── INIT ─────────────────────
function esc(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

(async function init() {
  if (!document.getElementById('attendanceDate').value) {
    document.getElementById('attendanceDate').value = todayStr();
  }
  await renderAttendance();
  await renderScores();
  await renderNotes();
  await renderSyncLog();
  await updatePendingUI();
  processSyncQueue();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js');
  }
})();
