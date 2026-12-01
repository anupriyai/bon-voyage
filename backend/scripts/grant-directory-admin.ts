import { parseArgs } from "node:util";
import { adminAuth } from "../firebase/admin.ts";

const { values } = parseArgs({ options: { uid: { type: "string" } } });
try {
  if (!values.uid) throw new Error("Pass --uid=<Firebase user UID>");
  const auth = adminAuth();
  const user = await auth.getUser(values.uid);
  await auth.setCustomUserClaims(user.uid, { ...user.customClaims, directoryAdmin: true });
  console.log("Directory administrator claim granted. Sign in again to refresh the user's ID token.");
} catch (error) {
  console.error(error instanceof Error ? error.message : "Could not grant administrator access");
  process.exitCode = 1;
}
