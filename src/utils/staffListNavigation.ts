export function isStaffList(path: string) {
  return path === "/staff/inquiries" || path === "/staff/products";
}

export function isSameStaffList(current: string, next: string) {
  return current === next && isStaffList(current);
}

export const staffListRestore = "voic:restore-staff-list";
