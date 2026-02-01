import type { ExperimentConfig } from '@vercel/agent-eval';

/**
 * OpenRouter smoke test - runs a single eval for quick validation.
 *
 * This is a quick test configuration to verify OpenRouter integration works.
 * Uses the same setup as openrouter.ts but runs only one eval.
 *
 * Required environment variables:
 * - ANTHROPIC_API_KEY: Your OpenRouter API key (sk-or-v1-...) - used by agent-eval
 * - OPENROUTER_API_KEY: Same key, read by setup function for settings file
 * - VERCEL_TOKEN or VERCEL_OIDC_TOKEN: For sandbox access
 *
 * Usage:
 *   export OPENROUTER_API_KEY="sk-or-v1-your-key-here"
 *   export ANTHROPIC_API_KEY="$OPENROUTER_API_KEY"
 *   export VERCEL_TOKEN="your-vercel-token"
 *
 *   npx agent-eval openrouter-smoke --dry  # Preview
 *   npx agent-eval openrouter-smoke        # Run
 */

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api';

const config: ExperimentConfig = {
  agent: 'claude-code',

  // Use Claude Sonnet 4 via OpenRouter
  model: 'claude-sonnet-4-20250514',

  // Smoke test: run only the after-response eval
  evals: ['agent-036-after-response'],

  // Single run for quick validation
  scripts: ['build'],
  runs: 1,
  earlyExit: true,

  setup: async (sandbox) => {
    const openrouterKey = process.env.OPENROUTER_API_KEY;
    if (!openrouterKey) {
      throw new Error(
        'OPENROUTER_API_KEY environment variable is required for OpenRouter smoke test'
      );
    }

    // Configure OpenRouter endpoint
    await sandbox.writeFiles({
      '.claude/settings.local.json': JSON.stringify(
        {
          env: {
            ANTHROPIC_BASE_URL: OPENROUTER_BASE_URL,
            ANTHROPIC_AUTH_TOKEN: openrouterKey,
          },
        },
        null,
        2
      ),
    });

    await sandbox.runCommand('mkdir', ['-p', '~/.claude']);
    await sandbox.writeFiles({
      '~/.claude/settings.local.json': JSON.stringify(
        {
          env: {
            ANTHROPIC_BASE_URL: OPENROUTER_BASE_URL,
            ANTHROPIC_AUTH_TOKEN: openrouterKey,
          },
        },
        null,
        2
      ),
    });
  },
};

export default config;
