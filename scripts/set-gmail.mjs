#!/usr/bin/env node
// 문의 답변 메일을 보낼 Gmail 계정 설정. 앱 비밀번호는 화면에 보이지 않고, 출력하지도 않는다.
//   사용: node scripts/set-gmail.mjs
// .env.local 에 GMAIL_USER · GMAIL_APP_PASSWORD 를 저장하고, Vercel(Production·Preview)에도 넣는다.
// 앱 비밀번호 만들기: Google 계정 → 보안 → 2단계 인증 켜기 → https://myaccount.google.com/apppasswords
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { spawnSync } from "node:child_process";

function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) rl._writeToOutput = (s) => s.includes(question) && rl.output.write(s);
    rl.question(question, (a) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(a);
    });
  });
}

const user = (await ask("보낼 Gmail 주소: ")).trim();
if (!/^[^@\s]+@(gmail|googlemail)\.com$/i.test(user)) {
  console.error("Gmail 주소(…@gmail.com)를 적어 주세요.");
  process.exit(1);
}
const pass = (await ask("앱 비밀번호 16자리 (화면에 안 보여요): ", true)).replace(/\s+/g, "");
if (pass.length !== 16) {
  console.error("앱 비밀번호는 16자예요. 일반 Google 비밀번호가 아니라 앱 비밀번호를 만들어 넣어 주세요.");
  process.exit(1);
}

const path = new URL("../.env.local", import.meta.url);
let env = existsSync(path) ? readFileSync(path, "utf8") : "";
const put = (k, v) => {
  const re = new RegExp(`^${k}=.*$`, "m");
  env = re.test(env) ? env.replace(re, () => `${k}=${v}`) : `${env.replace(/\n?$/, "\n")}${k}=${v}\n`;
};
put("GMAIL_USER", user);
put("GMAIL_APP_PASSWORD", pass);
writeFileSync(path, env);
console.log(".env.local 에 저장했어요.");

const push = (k, v) => {
  for (const target of [["production"], ["preview", ""]]) {
    const r = spawnSync("npx", ["-y", "vercel@latest", "env", "add", k, ...target, "--force"], { input: v, encoding: "utf8" });
    console.log(`Vercel ${k} (${target[0]}): ${r.status === 0 ? "저장" : "실패 — Vercel 대시보드에서 직접 넣어 주세요"}`);
  }
};
push("GMAIL_USER", user);
push("GMAIL_APP_PASSWORD", pass);
console.log("끝. 다시 배포되면 답변 메일이 나가요.");
