# Three-Agent System

AI-powered code generation pipeline with parallel generation and evaluation.

## Overview

```
Requirement → [Planner] → SPEC → [Generator ×N] → Code → [Evaluator] → Rankings
```

- **Planner Agent**: Analyzes requirements and generates complete SPEC documents
- **Generator Agent**: Generates code implementations in parallel
- **Evaluator Agent**: Scores code quality across 5 dimensions

## Quick Start

```bash
cd /home/gaominggang/opc/three-agent-system

# Install dependencies
bun install

# Configure API keys
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY and OPENAI_API_KEY
```

## Usage

### CLI

```bash
# Basic usage
bun run src/cli.ts --requirement "Add user login form"

# Parallel generation with evaluation
bun run src/cli.ts --requirement "Add user login" --parallel 3 --evaluate

# Specify target project
bun run src/cli.ts --requirement "Add login" --project ./my-project

# Save SPEC to file
bun run src/cli.ts --requirement "Add login" --output-spec ./spec.json
```

### REST API

```bash
# Start API server
bun run src/api

# Make a request
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{"requirement": "Add user login", "parallel": 3, "evaluate": true}'
```

### Web UI

```bash
# Start server and open browser
bun run src/api
# Visit http://localhost:3000
```

## CLI Options

| Option | Description | Default |
|--------|-------------|---------|
| `--requirement, -r` | Requirement description | Required |
| `--project, -p` | Target project directory | `./` |
| `--parallel <N>` | Number of parallel generators | `1` |
| `--evaluate, -e` | Enable evaluation and ranking | `false` |
| `--output-spec, -o` | Save SPEC to file | - |
| `--planner-model` | Model for Planner | `claude-3-sonnet` |
| `--generator-model` | Model for Generator | `gpt-4-turbo` |
| `--help, -h` | Show help | - |

## Architecture

```
src/
├── cli.ts              # CLI entry point
├── api/
│   ├── index.ts       # API server entry
│   └── server.ts     # Fastify REST API
├── web/
│   └── index.html     # Web UI
├── agents/
│   ├── planner/       # SPEC generation
│   ├── generator/      # Code generation + parallel execution
│   └── evaluator/      # Scoring and ranking
├── interfaces/
│   └── types.ts       # TypeScript interfaces
└── utils/
    ├── ai-client.ts   # Claude + OpenAI client
    └── logger.ts      # Structured logging
```

## Evaluation Dimensions

The Evaluator scores code across 5 dimensions:

| Dimension | Description |
|-----------|-------------|
| **Functionality** | Code completeness, structure |
| **User Experience** | Loading states, error handling |
| **Code Quality** | Type safety, readability, best practices |
| **Performance** | Complexity, async patterns |
| **Security** | Input validation, credential handling |

## Environment Variables

```bash
ANTHROPIC_API_KEY=     # For Planner Agent (Claude)
OPENAI_API_KEY=        # For Generator Agent (GPT-4)
DEFAULT_PROJECT_PATH=../ai-saas  # Default target project
PORT=3000              # API server port
```

## Testing

```bash
bun test
```

## Tech Stack

- **Runtime**: Bun
- **Language**: TypeScript
- **AI**: Claude API, OpenAI API
- **API**: Fastify
- **Testing**: Bun test

## License

MIT
