/** API 오류: 화면에서 상태 코드로 구분할 수 있게 (409 = 같은 요청이 이미 처리됨) */
export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly body?: Record<string, unknown>) {
    super(message);
    this.name = "ApiError";
  }
}

/** 응답 본문을 읽고, 실패면 서버가 준 { error } 메시지로 ApiError를 던진다 */
export async function handle<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? "요청에 실패했습니다.", res.status, body);
  return body as T;
}

/** fetch + handle. 네트워크 자체가 끊겼을 때도 알아볼 수 있는 메시지로 바꾼다 */
export async function request<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      ...(json !== undefined && {
        body: JSON.stringify(json),
        headers: { "Content-Type": "application/json", ...rest.headers },
      }),
    });
  } catch {
    throw new ApiError("서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.", 0);
  }
  return handle<T>(res);
}
