import {
  LayoutDashboard,
  Cpu,
  CalendarCheck,
  Sparkles,
  Wrench,
  BarChart3,
  Building2,
} from 'lucide-react';

/**
 * Returns the primary dashboard path for the given user role.
 */
export const getDashboardPathForRole = (role) => {
  switch (role) {
    case 'admin':
      return '/dashboard/admin';
    case 'faculty':
      return '/dashboard/faculty';
    case 'technician':
      return '/dashboard/technician';
    case 'student':
    default:
      return '/dashboard/student';
  }
};

/**
 * Returns a human-readable label for each role.
 */
export const getRoleDisplayName = (role) => {
  switch (role) {
    case 'admin':
      return 'Super Admin';
    case 'faculty':
      return 'Faculty / Lab Manager';
    case 'technician':
      return 'Technician';
    case 'student':
      return 'Student / Researcher';
    default:
      return 'Academic User';
  }
};

/**
 * Computes the authorized top-level navigation items for a logged-in user role.
 * Preserves all existing routes and role permissions in App.jsx.
 */
export const getNavItemsForRole = (role) => {
  const dashboardPath = getDashboardPathForRole(role);

  const items = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      fullLabel: 'Dashboard',
      path: dashboardPath,
      icon: LayoutDashboard,
      roles: ['admin', 'faculty', 'student', 'technician'],
      matchPaths: [
        '/dashboard/admin',
        '/dashboard/faculty',
        '/dashboard/student',
        '/dashboard/technician',
      ],
    },
    {
      id: 'equipment',
      label: 'Equipment',
      fullLabel: 'Equipment Catalog',
      path: '/equipment',
      icon: Cpu,
      roles: ['admin', 'faculty', 'student', 'technician'],
      matchPrefixes: ['/equipment'],
    },
    {
      id: 'bookings',
      label: 'Bookings',
      fullLabel: 'Reservations & Bookings',
      path: '/bookings',
      icon: CalendarCheck,
      roles: ['admin', 'faculty', 'student'],
    },
    {
      id: 'recommendations',
      label: 'Intelligence',
      fullLabel: 'Intelligence Engine',
      path: '/recommendations',
      icon: Sparkles,
      roles: ['admin', 'faculty', 'student', 'technician'],
      accent: true,
    },
    {
      id: 'maintenance',
      label: 'Maintenance',
      fullLabel: 'Maintenance & Repairs',
      path: '/maintenance',
      icon: Wrench,
      roles: ['admin', 'faculty', 'technician', 'student'],
    },
    {
      id: 'analytics',
      label: 'Analytics',
      fullLabel: 'Utilization Analytics',
      path: '/analytics',
      icon: BarChart3,
      roles: ['admin', 'faculty'],
    },
    {
      id: 'departments',
      label: 'Departments',
      fullLabel: 'Departments & Labs',
      path: '/departments',
      icon: Building2,
      roles: ['admin', 'faculty'],
    },
  ];

  return items.filter((item) => !item.roles || item.roles.includes(role));
};

/**
 * Checks whether a navigation item matches the current pathname.
 */
export const isNavItemActive = (item, pathname) => {
  if (item.matchPaths && item.matchPaths.includes(pathname)) {
    return true;
  }
  if (item.matchPrefixes) {
    return item.matchPrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  }
  return pathname === item.path;
};
