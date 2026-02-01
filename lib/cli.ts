#!/usr/bin/env npx tsx
/**
 * CLI for running base model evals with OpenRouter.
 *
 * Usage:
 *   npm run eval                    # Run all evals with all models
 *   npm run eval -- --model gpt-4o  # Run with specific model
 *   npm run eval -- --dry           # Preview without running
 *   npm run eval -- --verbose       # Show detailed output
 *
 * Environment:
 *   OPENROUTER_API_KEY - Required for API access
 */

import path from 'path';
import {
  discoverFixtures,
  runAllEvals,
  saveResults,
  printSummaryTable,
} from './eval-runner.js';
import { getModelNames } from './models.js';

interface CliOptions {
  dry: boolean;
  verbose: boolean;
  models: string[];
  evals: string[];
}

function parseArgs(args: string[]): CliOptions {
  const options: CliOptions = {
    dry: false,
    verbose: false,
    models: [],
    evals: [],
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--dry' || arg === '-d') {
      options.dry = true;
    } else if (arg === '--verbose' || arg === '-v') {
      options.verbose = true;
    } else if (arg === '--model' || arg === '-m') {
      const model = args[++i];
      if (model) options.models.push(model);
    } else if (arg === '--eval' || arg === '-e') {
      const evalName = args[++i];
      if (evalName) options.evals.push(evalName);
    } else if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    }
  }

  return options;
}

function printHelp(): void {
  console.log(`
Base Model Eval Runner (OpenRouter)

Usage:
  npm run eval [options]

Options:
  --dry, -d           Preview what would run without executing
  --verbose, -v       Show detailed output during execution
  --model, -m <name>  Run with specific model(s) (can be repeated)
  --eval, -e <name>   Run specific eval(s) (can be repeated)
  --help, -h          Show this help message

Available Models:
${getModelNames().map((m) => `  - ${m}`).join('\n')}

Environment Variables:
  OPENROUTER_API_KEY  Required - Your OpenRouter API key

Examples:
  npm run eval                           # Run all evals with all models
  npm run eval -- --dry                  # Preview without running
  npm run eval -- --model gpt-4o         # Run with GPT-4o only
  npm run eval -- --eval agent-036       # Run specific eval
  npm run eval -- -m claude-3.5-sonnet -v # Run with Claude, verbose
`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const options = parseArgs(args);

  // Check for API key
  if (!process.env.OPENROUTER_API_KEY) {
    console.error('Error: OPENROUTER_API_KEY environment variable is required');
    console.error('Get your API key at: https://openrouter.ai/keys');
    process.exit(1);
  }

  // Discover fixtures
  const evalsDir = path.join(process.cwd(), 'evals');
  let fixtures = await discoverFixtures(evalsDir);

  // Filter fixtures if specific evals requested
  if (options.evals.length > 0) {
    fixtures = fixtures.filter((f) =>
      options.evals.some((e) =>
        f.name.toLowerCase().includes(e.toLowerCase())
      )
    );
  }

  if (fixtures.length === 0) {
    console.error('No eval fixtures found');
    process.exit(1);
  }

  console.log(`Found ${fixtures.length} eval fixture(s):`);
  fixtures.forEach((f) => console.log(`  - ${f.name}`));

  // Show models
  const modelNames = options.models.length > 0 ? options.models : getModelNames();
  console.log(`\nModels to run:`);
  modelNames.forEach((m) => console.log(`  - ${m}`));

  // Dry run check
  if (options.dry) {
    console.log('\n[DRY RUN] Would execute evals here');
    console.log(`Total runs: ${fixtures.length} evals × ${modelNames.length} models = ${fixtures.length * modelNames.length}`);
    return;
  }

  // Run evals
  const summaries = await runAllEvals(
    fixtures,
    options.models.length > 0 ? options.models : undefined,
    options.verbose
  );

  // Print summary
  printSummaryTable(summaries);

  // Save results
  const resultsDir = path.join(process.cwd(), 'results');
  const resultsPath = await saveResults(summaries, resultsDir);
  console.log(`\nResults saved to: ${resultsPath}`);
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
