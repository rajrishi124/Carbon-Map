/**
 * User-scoped offline activity queue (localStorage backed) with clientSyncId deduplication.
 * Syncs automatically when the browser fires the 'online' event.
 */

function getQueueKey(userId) {
  return `carbonmap_offline_queue_${userId || 'guest'}`;
}

export function getOfflineQueue(userId) {
  try {
    return JSON.parse(localStorage.getItem(getQueueKey(userId)) || '[]');
  } catch {
    return [];
  }
}

export function enqueueOfflineActivity(payload, userId) {
  const queue = getOfflineQueue(userId);
  const item = {
    ...payload,
    clientSyncId: payload.clientSyncId || `sync_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    source: 'offline_sync',
    queuedAt: new Date().toISOString(),
  };
  queue.push(item);
  try {
    localStorage.setItem(getQueueKey(userId), JSON.stringify(queue));
  } catch {
    // ignore quota errors
  }
  return item;
}

export async function flushOfflineQueue(createActivityFn, userId) {
  const queue = getOfflineQueue(userId);
  if (!queue.length) return { synced: 0, remaining: 0 };

  const remaining = [];
  let synced = 0;

  for (const item of queue) {
    try {
      await createActivityFn(item);
      synced += 1;
    } catch (err) {
      if (err?.status >= 400 && err?.status < 500) {
        // Invalid item shouldn't loop forever
        continue;
      }
      remaining.push(item);
    }
  }

  try {
    localStorage.setItem(getQueueKey(userId), JSON.stringify(remaining));
  } catch {
    // ignore
  }
  return { synced, remaining: remaining.length };
}

