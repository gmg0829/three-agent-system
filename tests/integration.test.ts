import { describe, expect, test } from 'bun:test';
import type { Requirement, SPEC, GeneratedCode } from '../src/interfaces/types';

describe('Integration Tests', () => {
  describe('End-to-End Flow', () => {
    test('should have all required type definitions', () => {
      const requirement: Requirement = {
        raw: 'Create a user authentication component',
        projectPath: '/test/project',
        createdAt: new Date(),
      };

      expect(requirement.raw).toBeDefined();
      expect(requirement.projectPath).toBeDefined();
      expect(requirement.createdAt).toBeInstanceOf(Date);
    });

    test('should support full spec structure', () => {
      const spec: SPEC = {
        requirement: 'Create a user authentication component',
        summary: 'Implement user auth with login/logout',
        components: [
          {
            name: 'AuthProvider',
            type: 'component',
            filePath: 'components/AuthProvider.tsx',
            description: 'React context provider for authentication',
            props: { children: 'ReactNode' },
            dependencies: ['react', 'react-context'],
          },
        ],
        dataModels: [
          {
            name: 'User',
            fields: [
              { name: 'id', type: 'string', optional: false },
              { name: 'email', type: 'string', optional: false },
              { name: 'name', type: 'string', optional: true },
            ],
          },
        ],
        apiContracts: [
          {
            method: 'POST',
            path: '/api/auth/login',
            requestSchema: { email: 'string', password: 'string' },
            responseSchema: { user: 'User', token: 'string' },
          },
        ],
        aiCodingAssistance: {
          suggestedSDKs: ['@clerk/clerk-react', 'next-auth'],
          promptOptimization: ['Use TypeScript strict mode', 'Include error handling'],
          modelRecommendations: 'claude-3-sonnet-20240229',
        },
        aiTestPlan: {
          testCases: ['login success', 'login failure', 'logout'],
          mockDataSuggestions: ['mockUser', 'mockCredentials'],
          boundaryConditions: ['empty email', 'wrong password'],
        },
        integrationInstructions: [
          'Wrap app with AuthProvider',
          'Use useAuth hook in components',
        ],
      };

      expect(spec.components.length).toBe(1);
      expect(spec.dataModels.length).toBe(1);
      expect(spec.apiContracts.length).toBe(1);
      expect(spec.integrationInstructions.length).toBe(2);
    });

    test('should support generated code structure', () => {
      const generated: GeneratedCode = {
        instanceId: 'gen_123_abc',
        files: {
          'components/AuthProvider.tsx': 'export const AuthProvider...',
          'hooks/useAuth.ts': 'export const useAuth...',
        },
        tests: {
          'components/AuthProvider.test.tsx': 'describe("AuthProvider"...',
          'hooks/useAuth.test.ts': 'describe("useAuth"...',
        },
        integrationNotes: 'Wrap app with AuthProvider\nUse useAuth hook in components',
      };

      expect(generated.instanceId).toMatch(/^gen_\d+_/);
      expect(Object.keys(generated.files).length).toBe(2);
      expect(Object.keys(generated.tests).length).toBe(2);
      expect(generated.integrationNotes).toBeDefined();
    });
  });

  describe('Agent Integration', () => {
    test('planner and generator should be importable', async () => {
      const { plannerAgent } = await import('../src/agents/planner/index');
      const { generatorAgent } = await import('../src/agents/generator/index');

      expect(plannerAgent).toBeDefined();
      expect(generatorAgent).toBeDefined();
    });

    test('planner should have plan function', async () => {
      const { plannerAgent } = await import('../src/agents/planner/index');
      expect(typeof plannerAgent.plan).toBe('function');
    });

    test('generator should have generate function', async () => {
      const { generatorAgent } = await import('../src/agents/generator/index');
      expect(typeof generatorAgent.generate).toBe('function');
    });

    test('logger should be importable', async () => {
      const { logger } = await import('../src/utils/logger');
      expect(logger).toBeDefined();
      expect(typeof logger.info).toBe('function');
    });
  });
});
