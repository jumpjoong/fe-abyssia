const API_URL = process.env.NEXT_PUBLIC_API_URL;

/** 게임 API 에 JSON POST 를 보내고 Response 를 그대로 돌려준다 (인증 없음) */
export function apiPost(path: string, body: unknown): Promise<Response> {
  return fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
