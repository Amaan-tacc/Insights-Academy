export async function bootstrapAdmin(User, env = process.env) {
  const password = env.BOOTSTRAP_ADMIN_PASSWORD;
  const email = env.BOOTSTRAP_ADMIN_EMAIL;
  if (!password || !email || await User.exists({})) return false;
  if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Bootstrap administrator password must be 12–72 bytes.");
  }
  const passwordHash = await User.hashPassword(password);
  await User.create({ username: "admin", email, passwordHash, role: "admin", status: "active" });
  return true;
}

