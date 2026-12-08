import { handleApiRequest } from '../../functions/api/[[route]]';
import type { WorkerEnv } from '../../functions/api/[[route]]';

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    return handleApiRequest(request, env);
  },
};
