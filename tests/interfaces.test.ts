import { describe, expect, test } from 'bun:test';
import type {
  Requirement,
  ComponentSpec,
  DataModel,
  ApiContract,
  SPEC,
  GeneratedCode,
} from '../src/interfaces/types';

describe('interfaces/types', () => {
  test('Requirement should have correct structure', () => {
    const requirement: Requirement = {
      raw: 'Test requirement',
      projectPath: '/test/path',
      createdAt: new Date(),
    };

    expect(requirement.raw).toBe('Test requirement');
    expect(requirement.projectPath).toBe('/test/path');
    expect(requirement.createdAt).toBeInstanceOf(Date);
  });

  test('ComponentSpec should have correct structure', () => {
    const component: ComponentSpec = {
      name: 'TestComponent',
      type: 'component',
      filePath: 'components/TestComponent.tsx',
      description: 'A test component',
      props: { name: 'string' },
      dependencies: ['react'],
    };

    expect(component.name).toBe('TestComponent');
    expect(component.type).toBe('component');
    expect(component.filePath).toBe('components/TestComponent.tsx');
    expect(component.props).toEqual({ name: 'string' });
    expect(component.dependencies).toEqual(['react']);
  });

  test('ComponentSpec type should accept all valid types', () => {
    const types: ComponentSpec['type'][] = ['component', 'hook', 'util', 'api'];

    for (const type of types) {
      const component: ComponentSpec = {
        name: 'Test',
        type,
        filePath: 'test.ts',
        description: 'Test',
      };
      expect(component.type).toBe(type);
    }
  });

  test('DataModel should have correct structure', () => {
    const model: DataModel = {
      name: 'User',
      fields: [
        { name: 'id', type: 'string', optional: false },
        { name: 'email', type: 'string', optional: false },
        { name: 'name', type: 'string', optional: true },
      ],
    };

    expect(model.name).toBe('User');
    expect(model.fields.length).toBe(3);
    expect(model.fields[0]).toEqual({ name: 'id', type: 'string', optional: false });
  });

  test('ApiContract should have correct structure', () => {
    const contract: ApiContract = {
      method: 'GET',
      path: '/api/users',
      requestSchema: { page: 'number' },
      responseSchema: { users: 'array' },
    };

    expect(contract.method).toBe('GET');
    expect(contract.path).toBe('/api/users');
    expect(contract.requestSchema).toEqual({ page: 'number' });
    expect(contract.responseSchema).toEqual({ users: 'array' });
  });

  test('ApiContract method should accept all valid methods', () => {
    const methods: ApiContract['method'][] = ['GET', 'POST', 'PUT', 'DELETE'];

    for (const method of methods) {
      const contract: ApiContract = { method, path: '/test' };
      expect(contract.method).toBe(method);
    }
  });

  test('SPEC should have correct structure', () => {
    const spec: SPEC = {
      requirement: 'Test requirement',
      summary: 'Test summary',
      components: [],
      dataModels: [],
      apiContracts: [],
      aiCodingAssistance: {
        suggestedSDKs: [],
        promptOptimization: [],
        modelRecommendations: '',
      },
      aiTestPlan: {
        testCases: [],
        mockDataSuggestions: [],
        boundaryConditions: [],
      },
      integrationInstructions: [],
    };

    expect(spec.requirement).toBe('Test requirement');
    expect(spec.summary).toBe('Test summary');
    expect(spec.components).toEqual([]);
  });

  test('GeneratedCode should have correct structure', () => {
    const generated: GeneratedCode = {
      instanceId: 'gen_123_abc',
      files: { 'test.ts': 'console.log("test")' },
      tests: { 'test.test.ts': 'test("example", () => {})' },
      integrationNotes: 'Integration step 1',
    };

    expect(generated.instanceId).toBe('gen_123_abc');
    expect(generated.files['test.ts']).toBe('console.log("test")');
    expect(generated.tests['test.test.ts']).toBe('test("example", () => {})');
    expect(generated.integrationNotes).toBe('Integration step 1');
  });
});
