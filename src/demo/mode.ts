export const demoMode = !import.meta.env.VITE_API_BASE_URL;

export type DemoRole = "customer" | "administrator";
const roleKey = "voic-demo-role";

export function demoRole(): DemoRole {
  return sessionStorage.getItem(roleKey) === "administrator" ? "administrator" : "customer";
}

export function setDemoRole(role: DemoRole) {
  sessionStorage.setItem(roleKey, role);
}
