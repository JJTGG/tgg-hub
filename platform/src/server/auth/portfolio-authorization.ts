import type { AdminRoleGrant } from "./organisation-authorization";
export function hasPortfolioPermission(grants: readonly AdminRoleGrant[], permission:"manage"|"publish"):boolean {
  return grants.some(g => (g.moduleKey==="platform"||g.moduleKey==="portfolio") &&
    (g.role==="owner"||g.role==="administrator"||(permission==="manage"&&g.role==="editor")));
}
