/**
 * Base model eval runner using AI SDK with OpenRouter.
 *
 * This runner executes evals against base models (non-agent) using
 * OpenRouter as the AI provider.
 */

import fs from 'fs/promises';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { generateText } from 'ai';
import { MODELS, getModel, createModel, type Model } from './models.js';

const execAsync = promisify(exec);

export interface EvalFixture {
  name: string;
  path: string;
  prompt: string;
}

export interface EvalResult {
  fixture: string;
  model: string;
  success: boolean;
  response?: string;
  error?: string;
  duration: number;
  testOutput?: string;
}

export interface EvalSummary {
  model: string;
  total: number;
  passed: number;
  failed: number;
  passRate: string;
  results: EvalResult[];
}

/**
 * Discover all eval fixtures in the evals directory.
 * Each eval must have a PROMPT.md file.
 */
export async function discoverFixtures(evalsDir: string): Promise<EvalFixture[]> {
  const fixtures: EvalFixture[] = [];
  const entries = await fs.readdir(evalsDir, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const fixturePath = path.join(evalsDir, entry.name);
    const promptPath = path.join(fixturePath, 'PROMPT.md');

    try {
      const prompt = await fs.readFile(promptPath, 'utf-8');
      fixtures.push({
        name: entry.name,
        path: fixturePath,
        prompt: prompt.trim(),
      });
    } catch {
      // Skip directories without PROMPT.md
    }
  }

  return fixtures.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Run a single eval with a specific model.
 */
export async function runEval(
  fixture: EvalFixture,
  model: Model,
  verbose: boolean = false
): Promise<EvalResult> {
  const startTime = Date.now();

  if (verbose) {
    console.log(`  Running ${fixture.name} with ${model.name}...`);
  }

  try {
    // Generate response from the model
    const { text } = await generateText({
      model: model.model,
      prompt: fixture.prompt,
      maxTokens: 4096,
    });

    const duration = Date.now() - startTime;

    if (verbose) {
      console.log(`  ✓ Generated response (${formatDuration(duration)})`);
    }

    return {
      fixture: fixture.name,
      model: model.name,
      success: true,
      response: text,
      duration,
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : String(error);

    if (verbose) {
      console.log(`  ✗ Failed: ${errorMessage}`);
    }

    return {
      fixture: fixture.name,
      model: model.name,
      success: false,
      error: errorMessage,
      duration,
    };
  }
}

/**
 * Run all evals for a specific model.
 */
export async function runEvalsForModel(
  fixtures: EvalFixture[],
  model: Model,
  verbose: boolean = false
): Promise<EvalSummary> {
  const results: EvalResult[] = [];

  console.log(`\nRunning evals with ${model.name}...`);

  for (const fixture of fixtures) {
    const result = await runEval(fixture, model, verbose);
    results.push(result);
  }

  const passed = results.filter((r) => r.success).length;
  const failed = results.length - passed;

  return {
    model: model.name,
    total: results.length,
    passed,
    failed,
    passRate: `${((passed / results.length) * 100).toFixed(1)}%`,
    results,
  };
}

/**
 * Run evals across all configured models.
 */
export async function runAllEvals(
  fixtures: EvalFixture[],
  modelNames?: string[],
  verbose: boolean = false
): Promise<EvalSummary[]> {
  const summaries: EvalSummary[] = [];

  // Determine which models to run
  let models: Model[];
  if (modelNames && modelNames.length > 0) {
    models = modelNames.map((name) => {
      const model = getModel(name);
      if (!model) {
        // Try to create a custom model
        return createModel(name);
      }
      return model;
    });
  } else {
    models = MODELS;
  }

  console.log(`\nRunning ${fixtures.length} evals across ${models.length} model(s)...\n`);

  for (const model of models) {
    const summary = await runEvalsForModel(fixtures, model, verbose);
    summaries.push(summary);

    console.log(`\n${model.name}: ${summary.passed}/${summary.total} passed (${summary.passRate})`);
  }

  return summaries;
}

/**
 * Save eval results to a JSON file.
 */
export async function saveResults(
  summaries: EvalSummary[],
  outputDir: string
): Promise<string> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const resultsDir = path.join(outputDir, `base-model-${timestamp}`);
  await fs.mkdir(resultsDir, { recursive: true });

  const resultsPath = path.join(resultsDir, 'results.json');
  await fs.writeFile(
    resultsPath,
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        summaries,
      },
      null,
      2
    )
  );

  return resultsPath;
}

/**
 * Format duration in human-readable form.
 */
function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${Math.round(ms)}ms`;
  }
  return `${(ms / 1000).toFixed(1)}s`;
}

/**
 * Print a summary table of results.
 */
export function printSummaryTable(summaries: EvalSummary[]): void {
  console.log('\n' + '═'.repeat(60));
  console.log('EVAL RESULTS SUMMARY');
  console.log('═'.repeat(60));

  for (const summary of summaries) {
    console.log(`\n${summary.model}:`);
    console.log(`  Total: ${summary.total}`);
    console.log(`  Passed: ${summary.passed}`);
    console.log(`  Failed: ${summary.failed}`);
    console.log(`  Pass Rate: ${summary.passRate}`);
  }

  console.log('\n' + '═'.repeat(60));
}
