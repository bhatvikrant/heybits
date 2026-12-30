// Makes the key pair notifications are signed with and sets it on a Convex deployment, without printing it.
//   npm run push:setup              the local deployment in .env.local
//   npm run push:setup -- --prod    the live one
// Never replaces a pair already there: browsers that agreed to the old one would stop getting anything.
import { execFileSync } from "node:child_process";
import { generateVAPIDKeys } from "web-push";
const prod = process.argv.includes("--prod");
const env = { ...process.env, ...(prod ? {} : { CONVEX_AGENT_MODE: "anonymous" }) };
const convex = (args, input) => execFileSync("npx", ["convex", "env", ...args, ...(prod ? ["--deployment", "patient-minnow-734"] : [])], { env, encoding: "utf8", input, stdio: ["pipe", "pipe", "inherit"] });
if (/^VAPID_PRIVATE_KEY\b/m.test(convex(["list"]))) { console.log("Notifications are already set up there."); process.exit(0); }
const { publicKey, privateKey } = generateVAPIDKeys();
convex(["set"], `VAPID_PUBLIC_KEY=${publicKey}\nVAPID_PRIVATE_KEY=${privateKey}\n`);
console.log("Notifications are set up.");
