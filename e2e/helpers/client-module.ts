/**
 * Decides whether a source file is a Client Component module: its first
 * statement, after white space and comments, is the 'use client' directive.
 *
 * Two Jest files guard the client bundle with it (data/__tests__/trail-profiles.test.ts
 * and lib/__tests__/client-graph.test.ts). It lives here because Jest runs every
 * file under __tests__/ as a test, so a helper there would fail as an empty suite.
 */

/**
 * White space, line comments and block comments, then the directive. The block
 * comment part ends at the first closing mark and can match one comment in one
 * way only, so a long run of comments costs linear time (CodeQL js/redos).
 */
const CLIENT_DIRECTIVE =
  /^(?:\s|\/\/[^\n]*\n|\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\/)*['"]use client['"]/;

/** True when the first statement (after comments) is the client directive. */
export const isClientModule = (text: string): boolean => CLIENT_DIRECTIVE.test(text);
