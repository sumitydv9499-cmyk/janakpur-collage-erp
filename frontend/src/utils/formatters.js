export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatRelativeTime(isoStr) {
  if (!isoStr) return '';
  const diffMs = Date.now() - new Date(isoStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(isoStr);
}

export function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function getStatusBadgeClass(status) {
  switch (status) {
    case 'Active':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20';
    case 'Inactive':
      return 'bg-slate-100 text-slate-700 ring-1 ring-slate-500/20';
    case 'On Leave':
      return 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20';
    case 'Graduated':
      return 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20';
    case 'Suspended':
      return 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20';
    default:
      return 'bg-slate-100 text-slate-700 ring-1 ring-slate-500/20';
  }
}

export function getDashboardPathForRole(role) {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'teacher':
      return '/teacher/dashboard';
    case 'student':
      return '/student/dashboard';
    default:
      return '/login';
  }
}
