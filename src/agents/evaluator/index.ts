import type { GeneratedCode } from '../../interfaces/types.js';

export interface EvaluationScores {
  functionality: number;      // 0-100: Code structure completeness
  userExperience: number;     // 0-100: API usability and DX
  codeQuality: number;        // 0-100: Type safety, error handling, readability
  performance: number;         // 0-100: Code complexity analysis
  security: number;           // 0-100: Sensitive information handling
}

export interface EvaluationDetails {
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}

export interface EvaluationResult {
  instanceId: string;
  scores: EvaluationScores;
  overall: number;              // Weighted average
  details: EvaluationDetails;
}

interface CodeAnalysis {
  hasTypeDefinitions: boolean;
  hasErrorHandling: boolean;
  hasJSDoc: boolean;
  lineCount: number;
  hasExports: boolean;
  hasImports: boolean;
  hasAsyncAwait: boolean;
  hasTryCatch: boolean;
  hasInterface: boolean;
  hasTests: boolean;
}

/**
 * Analyze generated code for various quality metrics
 */
function analyzeCode(code: string): CodeAnalysis {
  const lines = code.split('\n');
  const lineCount = lines.length;

  // Check for TypeScript best practices
  const hasTypeDefinitions = /\b(interface|type|enum)\s+\w+/.test(code);
  const hasErrorHandling = /\b(try|catch|throw|error)\b/.test(code);
  const hasJSDoc = /\/\*\*[\s\S]*?\*\//.test(code) || /\/\/\s*@/.test(code);
  const hasExports = /\bexport\b/.test(code);
  const hasImports = /\bimport\b/.test(code);
  const hasAsyncAwait = /\b(async|await)\b/.test(code);
  const hasTryCatch = /\btry\s*\{/.test(code);
  const hasInterface = /\binterface\s+\w+/.test(code);

  // Check if test file exists (tests would be alongside code)
  const hasTests = code.includes('describe') || code.includes('test(') || code.includes('it(');

  return {
    hasTypeDefinitions,
    hasErrorHandling,
    hasJSDoc,
    lineCount,
    hasExports,
    hasImports,
    hasAsyncAwait,
    hasTryCatch,
    hasInterface,
    hasTests,
  };
}

/**
 * Score functionality (0-100)
 * Checks code structure completeness
 */
function scoreFunctionality(analysis: CodeAnalysis, fileCount: number): number {
  let score = 50; // Base score

  if (analysis.hasExports) score += 10;
  if (analysis.hasTypeDefinitions) score += 10;
  if (analysis.hasErrorHandling) score += 10;
  if (fileCount > 0) score += 10;
  if (analysis.lineCount > 20) score += 10;

  return Math.min(100, score);
}

/**
 * Score user experience (0-100)
 * API usability and developer experience
 */
function scoreUserExperience(analysis: CodeAnalysis, code: string): number {
  let score = 50;

  if (analysis.hasJSDoc) score += 15;
  if (analysis.hasInterface) score += 15;
  if (analysis.hasImports) score += 10;
  if (!code.includes('any')) score += 10; // No 'any' type usage

  return Math.min(100, score);
}

/**
 * Score code quality (0-100)
 * Type safety, error handling, readability
 */
function scoreCodeQuality(analysis: CodeAnalysis, code: string): number {
  let score = 50;

  if (analysis.hasTypeDefinitions) score += 10;
  if (analysis.hasErrorHandling) score += 10;
  if (analysis.hasTryCatch) score += 10;
  if (analysis.hasAsyncAwait) score += 10;
  if (analysis.lineCount < 200) score += 10; // Not overly verbose

  // Penalize for bad patterns
  if (/\bany\b/.test(code)) score -= 10;
  if (/\bvar\b/.test(code)) score -= 5; // Using old var keyword
  if (/catch\s*\(\s*\w*\s*\)/.test(code) && !code.includes('error')) score -= 5; // Empty catch

  return Math.min(100, Math.max(0, score));
}

/**
 * Score performance (0-100)
 * Code complexity analysis
 */
function scorePerformance(analysis: CodeAnalysis, code: string): number {
  let score = 60;

  // Cyclomatic complexity proxies
  const nestedIfCount = (code.match(/if\s*\([^)]+\)\s*\{[\s\S]*?if\s*\(/g) || []).length;
  if (nestedIfCount === 0) score += 10;
  else if (nestedIfCount < 3) score += 5;

  // Check for unnecessary complexity
  if (analysis.lineCount < 100) score += 15;
  else if (analysis.lineCount < 200) score += 10;
  else if (analysis.lineCount > 500) score -= 10;

  // Prefer async/await for non-blocking
  if (analysis.hasAsyncAwait) score += 10;

  // Check for TODO/FIXME (technical debt)
  if (!code.includes('TODO') && !code.includes('FIXME')) score += 5;

  return Math.min(100, Math.max(0, score));
}

/**
 * Score security (0-100)
 * Sensitive information handling
 */
function scoreSecurity(code: string): number {
  let score = 80;

  // Check for potentially sensitive patterns that should be parameterized
  if (/password\s*[:=]/.test(code) && !/process\.env|process\.env/.test(code)) {
    score -= 20;
  }
  if (/api[_-]?key\s*[:=]/.test(code) && !/process\.env/.test(code)) {
    score -= 20;
  }
  if (/secret\s*[:=]/.test(code) && !/process\.env/.test(code)) {
    score -= 15;
  }
  if (/token\s*[:=]/.test(code) && !/process\.env|Bearer/.test(code)) {
    score -= 10;
  }

  // Check for SQL injection vulnerabilities
  if (/`.*\$\{/.test(code) && !/parameterized|prepared/i.test(code)) {
    score -= 15;
  }

  // Check for innerHTML usage (XSS)
  if (/innerHTML\s*=/.test(code)) {
    score -= 10;
  }

  // Positive security patterns
  if (/process\.env/.test(code)) score += 10;
  if (/sanitize|escape|encodeURI/.test(code)) score += 5;

  return Math.min(100, Math.max(0, score));
}

/**
 * Generate strengths list based on analysis
 */
function getStrengths(analysis: CodeAnalysis): string[] {
  const strengths: string[] = [];

  if (analysis.hasTypeDefinitions) strengths.push('Uses TypeScript type definitions');
  if (analysis.hasErrorHandling) strengths.push('Implements proper error handling');
  if (analysis.hasJSDoc) strengths.push('Includes documentation comments');
  if (analysis.hasExports) strengths.push('Exports public API properly');
  if (analysis.hasAsyncAwait) strengths.push('Uses modern async/await patterns');
  if (analysis.hasInterface) strengths.push('Defines clear interfaces');
  if (analysis.hasTests) strengths.push('Includes test coverage');

  return strengths.length > 0 ? strengths : ['Basic code structure present'];
}

/**
 * Generate weaknesses list based on analysis
 */
function getWeaknesses(analysis: CodeAnalysis, code: string): string[] {
  const weaknesses: string[] = [];

  if (!analysis.hasErrorHandling) weaknesses.push('Missing error handling');
  if (!analysis.hasJSDoc) weaknesses.push('No documentation comments');
  if (!analysis.hasTypeDefinitions) weaknesses.push('Lacks type definitions');
  if (/\bany\b/.test(code)) weaknesses.push('Uses "any" type - reduces type safety');
  if (/\bvar\b/.test(code)) weaknesses.push('Uses deprecated "var" keyword');
  if (/innerHTML\s*=/.test(code)) weaknesses.push('Potential XSS vulnerability with innerHTML');
  if (analysis.lineCount > 500) weaknesses.push('Code may be too long - consider splitting');
  if (/password\s*[:=]\s*['"`]/i.test(code) && !/process\.env/.test(code)) {
    weaknesses.push('Hardcoded password detected - use environment variables');
  }
  if (/api[_-]?key\s*[:=]\s*['"`]/i.test(code) && !/process\.env/.test(code)) {
    weaknesses.push('Hardcoded API key detected - use environment variables');
  }
  if (/secret\s*[:=]\s*['"`]/i.test(code) && !/process\.env/.test(code)) {
    weaknesses.push('Hardcoded secret detected - use environment variables');
  }
  if (/token\s*[:=]\s*['"`]/i.test(code) && !/process\.env|Bearer/.test(code)) {
    weaknesses.push('Hardcoded token detected - use environment variables');
  }

  return weaknesses;
}

/**
 * Generate recommendations based on analysis
 */
function getRecommendations(analysis: CodeAnalysis, code: GeneratedCode): string[] {
  const recommendations: string[] = [];

  if (!analysis.hasErrorHandling) {
    recommendations.push('Add try-catch blocks for error handling');
  }
  if (!analysis.hasJSDoc) {
    recommendations.push('Add JSDoc comments for better documentation');
  }
  if (/\bany\b/.test(code.files[Object.keys(code.files)[0]] || '')) {
    recommendations.push('Replace "any" types with specific type definitions');
  }
  if (!analysis.hasTests) {
    recommendations.push('Add unit tests for better coverage');
  }
  if (analysis.lineCount > 300) {
    recommendations.push('Consider extracting helper functions to reduce complexity');
  }

  recommendations.push('Review security best practices for production use');

  return recommendations;
}

/**
 * Evaluate a single GeneratedCode result
 *
 * Phase 2 MVP: Rule-based evaluation
 * Phase 3: Can be extended with Playwright for runtime testing
 */
export async function evaluateCode(code: GeneratedCode): Promise<EvaluationResult> {
  // Aggregate all code files for analysis
  const allCode = Object.values(code.files).join('\n\n');
  const analysis = analyzeCode(allCode);

  // Calculate individual scores
  const scores: EvaluationScores = {
    functionality: scoreFunctionality(analysis, Object.keys(code.files).length),
    userExperience: scoreUserExperience(analysis, allCode),
    codeQuality: scoreCodeQuality(analysis, allCode),
    performance: scorePerformance(analysis, allCode),
    security: scoreSecurity(allCode),
  };

  // Calculate weighted overall score
  const overall = Math.round(
    scores.functionality * 0.25 +
    scores.userExperience * 0.20 +
    scores.codeQuality * 0.25 +
    scores.performance * 0.15 +
    scores.security * 0.15
  );

  const details: EvaluationDetails = {
    strengths: getStrengths(analysis),
    weaknesses: getWeaknesses(analysis, allCode),
    recommendations: getRecommendations(analysis, code),
  };

  return {
    instanceId: code.instanceId,
    scores,
    overall,
    details,
  };
}

/**
 * Evaluate and rank multiple GeneratedCode results
 *
 * @param results - Array of GeneratedCode to evaluate
 * @returns Promise<EvaluationResult[]> sorted by overall score (descending)
 */
export async function rankResults(results: GeneratedCode[]): Promise<EvaluationResult[]> {
  const evaluated = await Promise.all(results.map(r => evaluateCode(r)));

  // Sort by overall score descending
  return evaluated.sort((a, b) => b.overall - a.overall);
}