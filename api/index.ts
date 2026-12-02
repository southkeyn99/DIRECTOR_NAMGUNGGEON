import type { IncomingMessage, ServerResponse } from 'node:http';
import app from '../server.ts';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  try {
    app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
  } catch (err) {
    console.error('Vercel handler invocation error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: 'SERVERLESS_ERROR',
          message: '서버 요청 처리 중 예기치 않은 오류가 발생했습니다.'
        })
      );
    }
  }
}
