/**
 * 브라우저에서 쓰는 API 호출 모음. 기능별 파일로 나눠 두고 여기서 한 번에 내보낸다.
 * - games: 게임 시작·제출·힌트·자동 저장·성적표
 * - leaderboard: 랭킹
 * - account: 내 계정·프로필
 * - inquiries: 문의
 * - admin: 관리자 (서버가 토큰으로 권한을 확인한다)
 */
export * from "./http";
export * from "./games";
export * from "./leaderboard";
export * from "./account";
export * from "./inquiries";
export * from "./admin";
export * from "./variants";
