import type { ExperimentConfig } from '@vercel/agent-eval';

/**
 * OpenRouter experiment configuration.
 * Uses Claude Code with OpenRouter as the AI provider via AI SDK.
 *
 * ## How it works
 *
 * OpenRouter provides an Anthropic-compatible API endpoint at https://openrouter.ai/api
 * that works natively with Claude Code. This configuration:
 *
 * 1. Uses the 'claude-code' agent which passes ANTHROPIC_API_KEY to the sandbox
 * 2. Sets ANTHROPIC_API_KEY to the OpenRouter key (so agent-eval is happy)
 * 3. Uses setup to write Claude settings that configure:
 *    - ANTHROPIC_BASE_URL: https://openrouter.ai/api
 *    - ANTHROPIC_AUTH_TOKEN: OpenRouter API key
 *
 * Claude Code will use ANTHROPIC_AUTH_TOKEN when ANTHROPIC_BASE_URL is set to
 * a non-Anthropic endpoint, allowing OpenRouter authentication to work.
 *
 * ## Required environment variables
 * - ANTHROPIC_API_KEY: Your OpenRouter API key (sk-or-v1-...) - used by agent-eval
 * - OPENROUTER_API_KEY: Same key, read by setup function for settings file
 * - VERCEL_TOKEN or VERCEL_OIDC_TOKEN: For Vercel sandbox access
 *
 * ## Usage
 *
 *   # Set environment variables (use OpenRouter key for both)
 *   export OPENROUTER_API_KEY="sk-or-v1-your-key-here"
 *   export ANTHROPIC_API_KEY="$OPENROUTER_API_KEY"  # agent-eval requires this
 *   export VERCEL_TOKEN="your-vercel-token"
 *
 *   # Preview what will run
 *   npx agent-eval openrouter --dry
 *
 *   # Run the evals
 *   npx agent-eval openrouter
 *
 * ## Model Options
 *
 * OpenRouter supports various Anthropic models. Use model IDs directly:
 * - claude-sonnet-4-20250514 (Claude Sonnet 4 - recommended)
 * - claude-3-5-sonnet-20241022 (Claude 3.5 Sonnet)
 * - anthropic/claude-3.5-sonnet (with provider prefix)
 *
 * See: https://openrouter.ai/docs/guides/guides/claude-code-integration
 */

// OpenRouter endpoint
const OPENROUTER_BASE_URL = 'https://openrouter.ai/api';

const config: ExperimentConfig = {
  // Use claude-code agent (direct API mode)
  // We'll configure OpenRouter in the setup function
  agent: 'claude-code',

  // Model to use via OpenRouter
  model: 'claude-sonnet-4-20250514',

  // Run configuration
  scripts: ['build'],
  runs: 2,
  earlyExit: true,

  // Setup function to configure OpenRouter
  setup: async (sandbox) => {
    // Get OpenRouter API key from environment
    const openrouterKey = process.env.OPENROUTER_API_KEY;
    if (!openrouterKey) {
      console.warn(
        'Warning: OPENROUTER_API_KEY not set. The agent will fail to authenticate.'
      );
    }

    // Write Claude settings to configure OpenRouter
    // Claude Code reads environment variables from settings files
    // These should take effect when Claude Code starts
    await sandbox.writeFiles({
      '.claude/settings.local.json': JSON.stringify(
        {
          env: {
            ANTHROPIC_BASE_URL: OPENROUTER_BASE_URL,
            ANTHROPIC_AUTH_TOKEN: openrouterKey || '',
            // ANTHROPIC_API_KEY is passed by the agent, but setting it empty
            // in settings should help Claude prefer AUTH_TOKEN
          },
        },
        null,
        2
      ),
    });

    // Also write to the user-level settings as backup
    await sandbox.runCommand('mkdir', ['-p', '~/.claude']);
    await sandbox.writeFiles({
      '~/.claude/settings.local.json': JSON.stringify(
        {
          env: {
            ANTHROPIC_BASE_URL: OPENROUTER_BASE_URL,
            ANTHROPIC_AUTH_TOKEN: openrouterKey || '',
          },
        },
        null,
        2
      ),
    });
  },
};

export default config;
