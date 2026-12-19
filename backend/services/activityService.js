const { readJson, writeJson } = require('../utils/fileDb');

const ACTIVITY_FILE = 'activity.json';
const MAX_ACTIVITIES = 50;

/**
 * Logs an audit/activity entry for dashboard recent activity feeds.
 */
async function logActivity({ action, entityType, entityId, entityName, actor, details }) {
  const activities = await readJson(ACTIVITY_FILE);
  const entry = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    action, // 'CREATED' | 'UPDATED' | 'DELETED'
    entityType, // 'student' | 'teacher'
    entityId,
    entityName,
    actorName: actor?.fullName || 'System',
    actorRole: actor?.role || 'system',
    details: details || `${action.toLowerCase()} ${entityType} ${entityName}`,
    timestamp: new Date().toISOString(),
  };

  const updated = [entry, ...activities].slice(0, MAX_ACTIVITIES);
  await writeJson(ACTIVITY_FILE, updated);
  return entry;
}

async function getRecentActivities(limit = 10, entityType = null) {
  const activities = await readJson(ACTIVITY_FILE);
  const filtered = entityType
    ? activities.filter((item) => item.entityType === entityType)
    : activities;
  return filtered.slice(0, limit);
}

module.exports = {
  logActivity,
  getRecentActivities,
};
