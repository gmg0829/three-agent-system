import { describe, expect, test, vi } from 'bun:test';
import { PlannerAgent, plannerAgent } from '../src/agents/planner/index';
import { SpecGenerator, specGenerator } from '../src/agents/planner/spec-generator';
import { AIWeaver, aiWeaver } from '../src/agents/planner/ai-weaver';
import type { Requirement, SPEC, ComponentSpec } from '../src/interfaces/types';

describe('PlannerAgent', () => {
  test('should have plan method', () => {
    const planner = new PlannerAgent();
    expect(typeof planner.plan).toBe('function');
  });

  test('should have runPlanner method', () => {
    const planner = new PlannerAgent();
    expect(typeof planner.runPlanner).toBe('function');
  });

  test('runPlanner should return Promise<SPEC>', () => {
    const planner = new PlannerAgent();
    const requirement: Requirement = {
      raw: 'Test requirement',
      projectPath: '/test/path',
      createdAt: new Date(),
    };

    const mockSpec: SPEC = {
      requirement: requirement.raw,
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

    vi.spyOn(specGenerator, 'generate').mockResolvedValue(mockSpec);
    vi.spyOn(aiWeaver, 'weave').mockResolvedValue({
      optimizedPrompt: 'test',
      suggestedModel: 'claude-3-sonnet-20240229',
      estimatedTokens: 100,
    });

    const result = planner.runPlanner(requirement);
    expect(result).toBeInstanceOf(Promise);
  });

  test('plan should return Promise<SPEC>', () => {
    const planner = new PlannerAgent();
    const requirement: Requirement = {
      raw: 'Test requirement',
      projectPath: '/test/path',
      createdAt: new Date(),
    };

    const mockSpec: SPEC = {
      requirement: requirement.raw,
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

    vi.spyOn(specGenerator, 'generate').mockResolvedValue(mockSpec);
    vi.spyOn(aiWeaver, 'weave').mockResolvedValue({
      optimizedPrompt: 'test',
      suggestedModel: 'claude-3-sonnet-20240229',
      estimatedTokens: 100,
    });

    const result = planner.plan(requirement);
    expect(result).toBeInstanceOf(Promise);
  });
});

describe('SpecGenerator', () => {
  test('should have generate method', () => {
    expect(typeof specGenerator.generate).toBe('function');
  });

  test('should have buildSPECPrompt method', () => {
    expect(typeof specGenerator.buildSPECPrompt).toBe('function');
  });

  test('should have parseSPECResponse method', () => {
    expect(typeof specGenerator.parseSPECResponse).toBe('function');
  });

  test('buildSPECPrompt should return string', () => {
    const requirement: Requirement = {
      raw: 'Test requirement',
      projectPath: '/test/path',
      createdAt: new Date(),
    };
    const result = specGenerator.buildSPECPrompt(requirement);
    expect(typeof result).toBe('string');
    expect(result).toContain('SPEC document');
  });

  test('parseSPECResponse should return SPEC object', () => {
    const requirement: Requirement = {
      raw: 'Test requirement',
      projectPath: '/test/path',
      createdAt: new Date(),
    };
    const mockResponse = JSON.stringify({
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
    });
    const result = specGenerator.parseSPECResponse(mockResponse, requirement);
    expect(result).toBeDefined();
    expect(result.summary).toBe('Test summary');
    expect(result.requirement).toBe(requirement.raw);
  });

  test('parseSPECResponse should handle markdown code blocks', () => {
    const requirement: Requirement = {
      raw: 'Test requirement',
      projectPath: '/test/path',
      createdAt: new Date(),
    };
    const mockResponse = '```json\n{\n  "summary": "Test summary",\n  "components": [],\n  "dataModels": [],\n  "apiContracts": [],\n  "aiCodingAssistance": {\n    "suggestedSDKs": [],\n    "promptOptimization": [],\n    "modelRecommendations": ""\n  },\n  "aiTestPlan": {\n    "testCases": [],\n    "mockDataSuggestions": [],\n    "boundaryConditions": []\n  },\n  "integrationInstructions": []\n}\n```';
    const result = specGenerator.parseSPECResponse(mockResponse, requirement);
    expect(result).toBeDefined();
    expect(result.summary).toBe('Test summary');
  });
});

describe('AIWeaver', () => {
  test('should have weave method', () => {
    expect(typeof aiWeaver.weave).toBe('function');
  });

  test('should have buildAICodingAssistancePrompt method', () => {
    expect(typeof aiWeaver.buildAICodingAssistancePrompt).toBe('function');
  });

  test('should have buildAITestPlanPrompt method', () => {
    expect(typeof aiWeaver.buildAITestPlanPrompt).toBe('function');
  });

  test('buildAICodingAssistancePrompt should return string', () => {
    const component: ComponentSpec = {
      name: 'TestComponent',
      type: 'component',
      filePath: '/test/TestComponent.tsx',
      description: 'A test component',
    };
    const result = aiWeaver.buildAICodingAssistancePrompt(component, 'Test requirement');
    expect(typeof result).toBe('string');
    expect(result).toContain('optimized prompt');
    expect(result).toContain('TestComponent');
  });

  test('buildAITestPlanPrompt should return string', () => {
    const component: ComponentSpec = {
      name: 'TestComponent',
      type: 'component',
      filePath: '/test/TestComponent.tsx',
      description: 'A test component',
    };
    const result = aiWeaver.buildAITestPlanPrompt(component, 'Test requirement');
    expect(typeof result).toBe('string');
    expect(result).toContain('test plan');
    expect(result).toContain('testCases');
    expect(result).toContain('mockDataSuggestions');
    expect(result).toContain('boundaryConditions');
  });
});