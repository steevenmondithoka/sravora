export const ROLES = {
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  EMPLOYEE: "employee",
  STUDENT: "student",
};

export const ALL_ROLES = Object.values(ROLES);

export const ACCOUNT_STATUS = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  SUSPENDED: "suspended",
  PENDING: "pending",
};

export const ALL_ACCOUNT_STATUSES = Object.values(ACCOUNT_STATUS);

export const ADMIN_PERMISSIONS = {
  MANAGE_STUDENTS: "manage_students",
  MANAGE_EMPLOYEES: "manage_employees",
  MANAGE_APPLICATIONS: "manage_applications",
  MANAGE_INTERNSHIPS: "manage_internships",
  MANAGE_CERTIFICATES: "manage_certificates",
  MANAGE_TASKS: "manage_tasks",
  MANAGE_ANNOUNCEMENTS: "manage_announcements",
  MANAGE_ENQUIRIES: "manage_enquiries",
  VIEW_REPORTS: "view_reports",
};

export const ALL_ADMIN_PERMISSIONS = Object.values(ADMIN_PERMISSIONS);

export const ROLE_DASHBOARDS = {
  [ROLES.SUPER_ADMIN]: "/super-admin/dashboard",
  [ROLES.ADMIN]: "/admin/dashboard",
  [ROLES.EMPLOYEE]: "/employee/dashboard",
  [ROLES.STUDENT]: "/student/dashboard",
};
