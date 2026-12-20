const ROLE_HOME = {
  supplier: "/supplier/dashboard",
  collector: "/collector/dashboard",
  recycler: "/recycler/dashboard",
  admin: "/admin",
};

/**
 * Landing route for a signed-in user. Users without a role (e.g. new Google
 * sign-ins) go to role selection first.
 */
export const getRoleDashboardPath = (role) => ROLE_HOME[role] || "/select-role";
