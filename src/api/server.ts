import Fastify from 'fastify';
import cors from '@fastify/cors';
import { plannerAgent } from '../agents/planner';
import { runGenerator, runParallelGenerators } from '../agents/generator';
import { rankResults } from '../agents/evaluator';
import { logger } from '../utils/logger';
import type { Requirement, SPEC, GeneratedCode } from '../interfaces/types';
import { randomUUID } from 'crypto';

const server = Fastify({ logger: true });

interface GenerateBody {
  requirement: string;
  projectPath?: string;
  parallel?: number;
  evaluate?: boolean;
}

// POST /api/generate
server.post<{ Body: GenerateBody }>('/api/generate', async (request, reply) => {
  const { requirement, projectPath = './', parallel = 1, evaluate = false } = request.body;

  const correlationId = randomUUID();
  const apiLogger = {
    info: (msg: string, ctx?: Record<string, unknown>) => logger.info(`[API:${correlationId}] ${msg}`, ctx),
    debug: (msg: string, ctx?: Record<string, unknown>) => logger.debug(`[API:${correlationId}] ${msg}`, ctx),
    warn: (msg: string, ctx?: Record<string, unknown>) => logger.warn(`[API:${correlationId}] ${msg}`, ctx),
    error: (msg: string, ctx?: Record<string, unknown>) => logger.error(`[API:${correlationId}] ${msg}`, ctx),
  };

  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!anthropicKey && !openaiKey) {
    return reply.status(500).send({ error: 'No API key configured' });
  }

  apiLogger.info('Starting generation request', { requirement, parallel, evaluate });

  // 1. Planner
  const req: Requirement = {
    raw: requirement,
    projectPath,
    createdAt: new Date(),
  };

  let spec: SPEC;
  try {
    spec = await plannerAgent.plan(req);
    apiLogger.info('Planner completed', { componentCount: spec.components.length });
  } catch (error) {
    apiLogger.error('Planner failed', { error: String(error) });
    return reply.status(500).send({ error: `Planner failed: ${String(error)}` });
  }

  // 2. Generator
  let results: GeneratedCode[];
  try {
    if (parallel > 1) {
      apiLogger.info('Running parallel generators', { count: parallel });
      results = await runParallelGenerators(spec, { count: parallel });
    } else {
      apiLogger.info('Running single generator');
      const code = await runGenerator(spec, {
        instanceId: 'gen-1',
      });
      results = [code];
    }
    apiLogger.info('Generator completed', { resultCount: results.length });
  } catch (error) {
    apiLogger.error('Generator failed', { error: String(error) });
    return reply.status(500).send({ error: `Generator failed: ${String(error)}` });
  }

  // 3. Evaluator
  let rankings = null;
  if (evaluate && results.length > 1) {
    apiLogger.info('Running evaluator');
    rankings = await rankResults(results);
    apiLogger.info('Evaluator completed', { rankingCount: rankings.length });
  }

  return {
    correlationId,
    spec,
    results,
    rankings,
  };
});

// GET /api/generate/:jobId (reserved for future status polling)
server.get('/api/generate/:jobId', async () => {
  return { status: 'not_implemented' };
});

// Health check
server.get('/health', async () => {
  return { status: 'ok' };
});

export async function startServer(port = 3000) {
  await server.register(cors, { origin: true });
  await server.listen({ port });
  console.log(`Server running on http://localhost:${port}`);
}
