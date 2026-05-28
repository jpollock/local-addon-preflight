import { RunnerContext, RunnerResult } from '../../common/types';

type HttpRequestAction = {
  type: 'http_request';
  url: string;
  method: 'GET' | 'POST';
  body?: string;
  headers?: Record<string, string>;
};

export async function runHttpRequest(action: HttpRequestAction, _ctx: RunnerContext): Promise<RunnerResult> {
  try {
    const res = await fetch(action.url, {
      method: action.method,
      headers: action.headers,
      body: action.body,
    });
    const text = await res.text();
    return {
      success: res.ok,
      output: `HTTP ${res.status}: ${text.slice(0, 200)}`,
    };
  } catch (e: any) {
    return { success: false, output: `Request failed: ${e.message}` };
  }
}
