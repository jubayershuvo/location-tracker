// One-off migration for databases created by the previous (password) version.
//
//   node --env-file=.env.local scripts/migrate-indexes.mjs
//
// Link names used to be unique across the whole site. They are now unique per
// user (/[user-code]/[name]), so the old global index must be dropped.
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("MONGODB_URI is not set. Run with: node --env-file=.env.local scripts/migrate-indexes.mjs");
  process.exit(1);
}

await mongoose.connect(uri);

try {
  await mongoose.connection.collection("shortlinks").dropIndex("code_1");
  console.log("✓ Dropped old global index shortlinks.code_1");
} catch (error) {
  console.log("• shortlinks.code_1 not found (nothing to do):", error.codeName ?? error.message);
}

await mongoose.disconnect();
console.log("Done.");
