// Learn more: https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

/**
 * Load the Anthropic SDK's CommonJS build instead of its ESM (.mjs) build.
 *
 * The SDK has an internal import cycle (beta/messages -> BetaMessageThread ->
 * BetaToolRunner -> beta/messages). In the ESM build, Metro's Fast Refresh reads
 * the module's re-exports while the cycle is still loading, which crashes the app
 * in development with "Cannot read property 'BetaToolRunner' of undefined".
 * The CommonJS build uses lazy getters for those re-exports, so it loads safely.
 */
const upstreamResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = upstreamResolveRequest ?? context.resolveRequest;

  if (moduleName === '@anthropic-ai/sdk' || moduleName.startsWith('@anthropic-ai/sdk/')) {
    return resolve(
      { ...context, unstable_conditionNames: ['require', 'react-native', 'default'] },
      moduleName,
      platform
    );
  }

  return resolve(context, moduleName, platform);
};

module.exports = config;
