// 서버(gagyebu-api) 호출. 앱과 같은 주소의 /api 로 부르면 Vercel이 서버로 넘긴다(같은 주소라 로그인 쿠키가 막히지 않는다).
// 네트워크가 끊기면 fetch가 예외를 던진다. 부르는 쪽에서 잡는다.
async function call(path: string, method = 'GET', body?: object) {
  const res = await fetch('/api' + path, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}

export const signIn = (email: string, password: string) => call('/auth/sign-in/email', 'POST', { email, password });
export const signUp = (email: string, password: string) => call('/auth/sign-up/email', 'POST', { email, password, name: email.split('@')[0] });
export const signOut = () => call('/auth/sign-out', 'POST', {});
export const session = () => call('/auth/get-session');
export const pull = () => call('/ledger');
export const push = (data: object, base: number) => call('/ledger', 'PUT', { base, data });
