import { isEqual } from 'lodash';
import type { ComponentID } from '@teambit/component-id';
import { EnvsAspect } from '@teambit/envs';
import type { ExtensionDataList } from '@teambit/legacy.extension-data';
import { REMOVE_EXTENSION_SPECIAL_SIGN } from '@teambit/legacy.extension-data';

/**
 * the aspects config a component has on the lane and that main doesn't have (or has differently), keyed by aspect-id.
 *
 * an env is saved as two entries: `teambit.envs/envs: { env }` (without a version) and the env aspect itself, which
 * normally has an empty config. `toConfigObject()` omits empty configs, so the second entry is added here explicitly.
 * without it, the env can't be resolved and the component silently falls back to the default env.
 */
export function getLaneConfigChanges(
  laneExtensions: ExtensionDataList,
  mainExtensions: ExtensionDataList | undefined,
  isInWorkspace: (id: ComponentID) => boolean
): Record<string, any> {
  const laneConfig: Record<string, any> = laneExtensions.toConfigObject();
  const mainConfig: Record<string, any> = mainExtensions?.toConfigObject() ?? {};
  const changes = Object.fromEntries(
    Object.entries(laneConfig).filter(([aspectId, config]) => !isEqual(config, mainConfig[aspectId]))
  );

  const env: string | undefined = changes[EnvsAspect.id]?.env;
  const envEntry = env ? laneExtensions.findExtension(env, true) : undefined;
  if (!envEntry?.extensionId) return changes; // a core env is resolved by its id alone

  // same as "bit env set": an env of this workspace is configured without a version
  const envKey = isInWorkspace(envEntry.extensionId)
    ? envEntry.extensionId.toStringWithoutVersion()
    : envEntry.stringId;
  delete changes[envEntry.stringId];
  changes[envKey] = laneConfig[envEntry.stringId] ?? {};
  return changes;
}

/**
 * the env entries in the .bitmap config of a component that the env of the lane replaces: the env configured in the
 * .bitmap, the env of main, and another version of the lane env. if they stay, the component gets two envs.
 */
export function getReplacedEnvKeys(
  bitmapConfig: Record<string, any> | undefined,
  mainExtensions: ExtensionDataList | undefined,
  laneEnv: string
): string[] {
  const envs = [bitmapConfig?.[EnvsAspect.id]?.env, mainExtensions?.toConfigObject()[EnvsAspect.id]?.env, laneEnv];
  return Object.keys(bitmapConfig ?? {}).filter(
    (aspectId) => envs.includes(aspectId.split('@')[0]) && bitmapConfig?.[aspectId] !== REMOVE_EXTENSION_SPECIAL_SIGN
  );
}
