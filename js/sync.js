const SYNC_ENDPOINT = '/api/sync';

function getSyncQueue() {
  return dbGetByIndex('syncQueue', 'status', 'pending');
}

async function enqueueSync(entityType, entityId, action, payload) {
  const entry = {
    id: crypto.randomUUID(),
    entityType,
    entityId,
    action,
    payload,
    status: 'pending',
    createdAt: new Date().toISOString(),
    retries: 0,
  };
  await dbPut('syncQueue', entry);
  logSync(`Queued ${action} for ${entityType}`);
  updatePendingUI();
}

async function processSyncQueue() {
  const items = await getSyncQueue();
  if (!items.length) return;

  const online = navigator.onLine;
  if (!online) {
    logSync('Offline – sync deferred');
    return;
  }

  document.getElementById('syncNowBtn').disabled = true;
  showSyncBadge(true);

  for (const item of items) {
    try {
      const resp = await fetch(SYNC_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

      item.status = 'synced';
      await dbPut('syncQueue', item);

      const storeName = item.entityType + 's';
      const data = await dbGetByIndex(storeName, 'synced', false);
      const match = data.find((d) => d.id === item.entityId);
      if (match) {
        match.synced = true;
        await dbPut(storeName, match);
      }

      logSync(`Synced ${item.action} ${item.entityType} (${item.entityId})`);
    } catch (err) {
      item.retries = (item.retries || 0) + 1;
      if (item.retries >= 5) {
        item.status = 'failed';
        logSync(`Failed ${item.action} ${item.entityType} – max retries`);
      }
      await dbPut('syncQueue', item);
    }
  }

  document.getElementById('syncNowBtn').disabled = false;
  showSyncBadge(false);
  updatePendingUI();
  renderSyncLog();
}

async function updatePendingUI() {
  const all = await dbGetAll('syncQueue');
  const pending = all.filter((i) => i.status === 'pending');
  const el = document.getElementById('attendancePending');
  if (pending.length) {
    el.textContent = `${pending.length} change${pending.length > 1 ? 's' : ''} pending sync`;
    el.style.display = 'block';
  } else {
    el.style.display = 'none';
  }
}

function logSync(msg) {
  const entry = {
    id: crypto.randomUUID(),
    message: msg,
    timestamp: new Date().toISOString(),
  };
  dbPut('syncLog', entry);
}

async function renderSyncLog() {
  const logs = await dbGetAll('syncLog');
  const container = document.getElementById('syncLogContainer');
  const empty = document.getElementById('syncLogEmpty');
  logs.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  container.innerHTML = logs
    .slice(0, 50)
    .map(
      (l) =>
        `<div class="log-entry"><span class="log-time">${new Date(l.timestamp).toLocaleTimeString()}</span><span class="log-msg">${l.message}</span></div>`
    )
    .join('');
  empty.style.display = logs.length ? 'none' : 'block';
}

function showSyncBadge(show) {
  const el = document.querySelector('.sync-badge');
  el.classList.toggle('hidden', !show);
}

window.addEventListener('online', () => {
  document.getElementById('syncStatus').textContent = 'Online';
  document.querySelector('.offline-badge').classList.add('hidden');
  processSyncQueue();
});

window.addEventListener('offline', () => {
  document.getElementById('syncStatus').textContent = 'Offline';
  document.querySelector('.offline-badge').classList.remove('hidden');
});
