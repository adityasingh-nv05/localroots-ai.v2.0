import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError, type ZodTypeAny, type z } from 'zod';
import { isProd } from '../config.js';

export class AppError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
export const badRequest = (m: string, code = 'bad_request') => new AppError(400, code, m);
export const unauthorized = (m = 'Authentication required') => new AppError(401, 'unauthorized', m);
export const forbidden = (m = 'You do not have permission to do that') => new AppError(403, 'forbidden', m);
export const notFound = (m = 'Not found') => new AppError(404, 'not_found', m);
export const conflict = (m: string) => new AppError(409, 'conflict', m);

export function parse<S extends ZodTypeAny>(schema: S, data: unknown): z.infer<S> {
  return schema.parse(data);
}

export function installErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((err: any, req: FastifyRequest, reply: FastifyReply) => {
    if (err instanceof AppError) return reply.status(err.status).send({ error: err.code, message: err.message });
    if (err instanceof ZodError) {
      return reply.status(400).send({
        error: 'validation_error', message: 'Invalid input',
        details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    // Postgres constraint errors -> friendly client errors
    if (err?.code === '23505') return reply.status(409).send({ error: 'conflict', message: 'That record already exists' });
    if (err?.code === '23503') return reply.status(400).send({ error: 'invalid_reference', message: 'A referenced record does not exist or does not match its parent (e.g. city not inside the chosen district)' });
    if (err?.code === '23514') return reply.status(400).send({ error: 'constraint_failed', message: err.message?.includes('own business') ? 'Business team members cannot review their own business' : 'A value failed a data rule' });
    if (err?.code === '22P02') return reply.status(400).send({ error: 'bad_request', message: 'Malformed identifier or value' });
    if (err?.statusCode && err.statusCode < 500) return reply.status(err.statusCode).send({ error: err.code ?? 'bad_request', message: err.message });
    req.log.error(err);
    return reply.status(500).send({ error: 'internal_error', message: isProd ? 'Something went wrong' : String(err?.message ?? err) });
  });
  app.setNotFoundHandler((_req, reply) => reply.status(404).send({ error: 'not_found', message: 'Route not found' }));
}
