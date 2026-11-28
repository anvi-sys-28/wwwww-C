import { prisma } from '../src/db.js';
import { hashPassword, isBcryptHash } from '../src/auth/session.js';

/**
 * One-off migration: replaces every plaintext CasinoUser.password with a bcrypt hash.
 *
 * Safe to re-run (already-hashed rows are skipped). Login also upgrades plaintext rows lazily,
 * so running this is optional, but it removes the plaintext from the database in one pass.
 * Usage: npm run auth:hash-passwords
 */
async function main() {
  const users = await prisma.casinoUser.findMany({ select: { id: true, userId: true, password: true } });
  const plaintext = users.filter((u) => !isBcryptHash(u.password));
  console.log(`🔐 ${users.length} casino users, ${plaintext.length} with plaintext passwords.`);

  for (const u of plaintext) {
    // Guarded on the old value so a concurrent login-time upgrade is never overwritten.
    const { count } = await prisma.casinoUser.updateMany({
      where: { id: u.id, password: u.password },
      data: { password: await hashPassword(u.password) },
    });
    console.log(`   ${count ? 'hashed ' : 'skipped'} ${u.userId}`);
  }
  console.log('✅ Done.');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
