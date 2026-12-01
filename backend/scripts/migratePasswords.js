const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

/**
 * Idempotent Password Migration Script
 * Inspects all User documents in MongoDB:
 * - Skips accounts already storing valid bcrypt hashes ($2a$/$2b$/$2y$).
 * - Hashes any legacy plaintext password via the User model pre-save hook (cost 12).
 * - Never prints plaintext passwords or bcrypt hashes to logs.
 */
const migrateUserPasswords = async () => {
  let shouldDisconnect = false;

  try {
    if (mongoose.connection.readyState === 0) {
      await connectDB();
      shouldDisconnect = true;
    }

    const users = await User.find({}).select('+password');
    let alreadyHashedCount = 0;
    let migratedCount = 0;
    let skippedEmptyCount = 0;

    for (const user of users) {
      if (!user.password) {
        skippedEmptyCount++;
        continue;
      }

      if (User.isBcryptHash(user.password)) {
        alreadyHashedCount++;
        continue;
      }

      // Mark password modified so pre-save hook hashes it with bcrypt work factor 12
      user.markModified('password');
      await user.save();
      migratedCount++;
      console.log(`[Migration] Migrated plaintext password to bcrypt hash for user: ${user.email} (${user.role})`);
    }

    console.log('\n============================================================');
    console.log('   LABLOOP PASSWORD HASH AUDIT & MIGRATION SUMMARY          ');
    console.log('============================================================');
    console.log(`Total Users Inspected : ${users.length}`);
    console.log(`Already Bcrypt Hashed : ${alreadyHashedCount}`);
    console.log(`Migrated to Bcrypt    : ${migratedCount}`);
    console.log(`Missing Password Field: ${skippedEmptyCount}`);
    console.log('============================================================\n');

    return {
      total: users.length,
      alreadyHashed: alreadyHashedCount,
      migrated: migratedCount,
      skippedEmpty: skippedEmptyCount,
    };
  } catch (error) {
    console.error('[Migration Error] Password migration failed:', error.message);
    throw error;
  } finally {
    if (shouldDisconnect) {
      await mongoose.disconnect();
    }
  }
};

if (require.main === module) {
  migrateUserPasswords()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = migrateUserPasswords;
