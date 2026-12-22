#!/usr/bin/env node
// 관리자 이메일·비밀번호를 설정한다. 비밀번호 원문은 어디에도 저장하지 않고 해시만 .env.local 에 쓴다.
// .env.local 은 .gitignore 에 있어서 git 으로 올라가지 않는다.
//   사용: node scripts/set-admin-password.mjs
// 비밀번호·해시·서명 키는 화면에 출력하지 않는다. 배포(Vercel)에는 .env.local 의 ADMIN_* 세 줄을 직접 옮겨 넣는다.
import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      // 입력한 글자를 화면에 보이지 않게
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const email = (await ask("관리자 Google 계정 이메일: ")).trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+$/.test(email)) {
  console.error("이메일 형식이 아니에요.");
  process.exit(1);
}
const password = await ask("추가 인증 비밀번호 (12자 이상, 화면에 안 보여요): ", true);
if (password.length < 12) {
  console.error("12자 이상으로 해 주세요.");
  process.exit(1);
}
const again = await ask("비밀번호 한 번 더: ", true);
if (again !== password) {
  console.error("두 비밀번호가 달라요.");
  process.exit(1);
}

// 힌트: 로그인 화면에서 누구나 볼 수 있으므로 나만 알아보게
const hint = (await ask("비밀번호 힌트 (나만 알아보게, 없으면 엔터): ")).trim();
if (hint && hint.toLowerCase().includes(password.toLowerCase())) {
  console.error("힌트에 비밀번호가 그대로 들어 있어요.");
  process.exit(1);
}

const salt = randomBytes(16);
const hash = `scrypt:${salt.toString("base64url")}:${scryptSync(password, salt, 64).toString("base64url")}`;
const secret = randomBytes(48).toString("base64url");

const path = new URL("../.env.local", import.meta.url);
let env = existsSync(path) ? readFileSync(path, "utf8") : "";
const put = (key, value) => {
  const line = `${key}=${value}`;
  const re = new RegExp(`^${key}=.*$`, "m");
  env = re.test(env) ? env.replace(re, () => line) : `${env.replace(/\n?$/, "\n")}${line}\n`;
};
put("ADMIN_EMAIL", email);
put("ADMIN_PASSWORD_HASH", hash);
put("ADMIN_SESSION_SECRET", secret);
// 힌트는 따옴표로 감싸서 공백·# 이 있어도 그대로 읽히게 (없으면 지움)
if (hint) put("ADMIN_PASSWORD_HINT", JSON.stringify(hint));
else env = env.replace(/^ADMIN_PASSWORD_HINT=.*\n?/m, "");
writeFileSync(path, env);

console.log(`\n.env.local 에 ADMIN_EMAIL · ADMIN_PASSWORD_HASH · ADMIN_SESSION_SECRET${hint ? " · ADMIN_PASSWORD_HINT" : ""} 를 저장했어요.`);
console.log("배포 사이트에서도 쓰려면 Vercel → 프로젝트 → Settings → Environment Variables 에 이 값들을 그대로 추가하고 다시 배포하세요.");
