export interface Requirement {
  raw: string;
  projectPath: string;
  createdAt: Date;
}

export interface ComponentSpec {
  name: string;
  type: 'component' | 'hook' | 'util' | 'api';
  filePath: string;
  description: string;
  props?: Record<string, string>;
  dependencies?: string[];
}

export interface DataModel {
  name: string;
  fields: { name: string; type: string; optional: boolean }[];
}

export interface ApiContract {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  requestSchema?: Record<string, string>;
  responseSchema?: Record<string, string>;
}

export interface AICodingAssistance {
  suggestedSDKs: string[];
  promptOptimization: string[];
  modelRecommendations: string;
}

export interface AITestPlan {
  testCases: string[];
  mockDataSuggestions: string[];
  boundaryConditions: string[];
}

export interface SPEC {
  requirement: string;
  summary: string;
  components: ComponentSpec[];
  dataModels: DataModel[];
  apiContracts: ApiContract[];
  aiCodingAssistance: AICodingAssistance;
  aiTestPlan: AITestPlan;
  integrationInstructions: string[];
}

export interface GeneratedCode {
  instanceId: string;
  files: Record<string, string>;
  tests: Record<string, string>;
  integrationNotes: string;
}
