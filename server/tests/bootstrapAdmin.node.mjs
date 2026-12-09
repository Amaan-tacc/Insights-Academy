import test from "node:test";
import assert from "node:assert/strict";
import { bootstrapAdmin } from "../utils/bootstrapAdmin.js";

test("bootstrap only creates an admin with explicit settings and an empty user collection", async () => {
  const created = [];
  const User = { exists: async () => null, hashPassword: async () => "hashed", create: async value => created.push(value) };
  assert.equal(await bootstrapAdmin(User, {}), false);
  assert.equal(await bootstrapAdmin(User, { BOOTSTRAP_ADMIN_EMAIL: "admin@example.com", BOOTSTRAP_ADMIN_PASSWORD: "short" }).catch(() => "invalid"), "invalid");
  assert.equal(await bootstrapAdmin(User, { BOOTSTRAP_ADMIN_EMAIL: "admin@example.com", BOOTSTRAP_ADMIN_PASSWORD: "example-long-password" }), true);
  assert.equal(created[0].role, "admin");
  assert.equal(created[0].passwordHash, "hashed");
  User.exists = async () => ({ _id: "existing" });
  assert.equal(await bootstrapAdmin(User, { BOOTSTRAP_ADMIN_EMAIL: "admin@example.com", BOOTSTRAP_ADMIN_PASSWORD: "example-long-password" }), false);
  assert.equal(created.length, 1);
});

