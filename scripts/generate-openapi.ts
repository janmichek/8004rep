import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import {
  agentDetailResponseSchema,
  agentPageSchema,
  agentQueryFields,
  agentReputationResponseSchema,
  feedbackPageSchema,
  feedbackQueryFields,
  fetchJsonQueryFields,
  networkSchema,
  networkStatsSchema,
  ownerDirectoryQueryFields,
  ownerDirectorySchema,
  ownerQueryFields,
  probeResultSchema,
  reputationSpecSchema,
  reviewerPageSchema,
  reviewerQueryFields,
} from '../shared/schemas';

const root = fileURLToPath(new URL('..', import.meta.url));

function responseSchema(schema: z.ZodType) {
  const generated = z.toJSONSchema(schema);
  delete generated['$schema'];

  return generated;
}

function ok(description: string, schema: z.ZodType) {
  return {
    description,
    content: { 'application/json': { schema: responseSchema(schema) } },
  };
}

/** Turns a list query's Zod fields into OpenAPI parameters; the contract stays one file. */
function queryParameters(fields: Record<string, z.ZodType>) {
  return Object.entries(fields).map(([name, schema]) => ({
    name,
    in: 'query',
    required: false,
    schema: responseSchema(schema),
  }));
}

function path(name: string) {
  return { name, in: 'path', required: true, schema: { type: 'string' } };
}

const document = {
  openapi: '3.1.0',
  info: { title: 'repuscan', version: '0.1.0' },
  paths: {
    '/api/agents': {
      get: {
        operationId: 'listAgents',
        parameters: queryParameters(agentQueryFields),
        responses: { 200: ok('Agents', agentPageSchema) },
      },
    },
    '/api/feedbacks': {
      get: {
        operationId: 'listFeedbacks',
        parameters: queryParameters(feedbackQueryFields),
        responses: { 200: ok('Newest feedback', feedbackPageSchema) },
      },
    },
    '/api/owners': {
      get: {
        operationId: 'listOwners',
        parameters: queryParameters(ownerQueryFields),
        responses: { 200: ok('Owner directory', ownerDirectorySchema) },
      },
    },
    '/api/reviewers': {
      get: {
        operationId: 'listReviewers',
        parameters: queryParameters(reviewerQueryFields),
        responses: { 200: ok('Reviewer directory', reviewerPageSchema) },
      },
    },
    '/api/owners/directory': {
      get: {
        operationId: 'listOwnerDirectory',
        parameters: queryParameters(ownerDirectoryQueryFields),
        responses: { 200: ok('Owner directory across every indexed agent', ownerDirectorySchema) },
      },
    },
    '/api/agents/{chainId}/{tokenId}': {
      get: {
        operationId: 'getAgent',
        parameters: [path('chainId'), path('tokenId')],
        responses: { 200: ok('Indexed agent', agentDetailResponseSchema) },
      },
    },
    '/api/agents/{chainId}/{tokenId}/reputation': {
      get: {
        operationId: 'getAgentReputation',
        parameters: [path('chainId'), path('tokenId')],
        responses: { 200: ok('rep-1.0 report', agentReputationResponseSchema) },
      },
    },
    '/api/networks': {
      get: {
        operationId: 'listNetworks',
        responses: { 200: ok('Networks', z.array(networkSchema)) },
      },
    },
    '/api/networks/{chainId}/stats': {
      get: {
        operationId: 'getNetworkStats',
        parameters: [path('chainId')],
        responses: { 200: ok('Network totals', networkStatsSchema) },
      },
    },
    '/api/reputation/spec': {
      get: {
        operationId: 'getReputationSpec',
        responses: { 200: ok('Published rep-1.0 specification', reputationSpecSchema) },
      },
    },
    '/api/probe': {
      get: {
        operationId: 'probeUrl',
        parameters: queryParameters({ url: z.string() }),
        responses: { 200: ok('Endpoint probe', probeResultSchema) },
      },
    },
    '/api/fetch-json': {
      get: {
        operationId: 'fetchJson',
        parameters: queryParameters(fetchJsonQueryFields),
        responses: {
          200: {
            description: 'The JSON document at the requested public URL',
            content: { 'application/json': { schema: { type: 'object' } } },
          },
        },
      },
    },
  },
};

const openapiPath = fileURLToPath(new URL('../shared/openapi.json', import.meta.url));
const schemaPath = fileURLToPath(new URL('../src/shared/api/schema.d.ts', import.meta.url));

writeFileSync(openapiPath, `${JSON.stringify(document, null, 2)}\n`);

execFileSync(
  fileURLToPath(new URL('../node_modules/.bin/openapi-typescript', import.meta.url)),
  [openapiPath, '-o', schemaPath],
  {
    cwd: root,
    stdio: 'inherit',
  }
);
