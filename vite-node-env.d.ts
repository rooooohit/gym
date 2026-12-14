declare module './server/db.mjs' {
  export function getDb(): unknown;
}

declare module './server/apiHandler.mjs' {
  import type { IncomingMessage, ServerResponse } from 'node:http';
  export function handleApiRequest(req: IncomingMessage, res: ServerResponse): Promise<boolean | void>;
}
