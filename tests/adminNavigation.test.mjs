import test from "node:test";
import assert from "node:assert/strict";
import { adminNavigationByPath, validateAdminNavigationRegistry } from "../src/admin/adminNavigation.js";

test("Admin navigation registry is complete and resolves nested routes to their hub", () => {
  assert.equal(validateAdminNavigationRegistry(), true);
  assert.equal(adminNavigationByPath("/admin/users/123").id, "accounts");
  assert.equal(adminNavigationByPath("/admin/reports/123").id, "reports");
});
