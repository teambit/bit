import { expect } from 'chai';
import { ExtensionDataList } from '@teambit/legacy.extension-data';
import { getLaneConfigChanges, getReplacedEnvKeys } from './lane-config-changes';

const ENVS = 'teambit.envs/envs';
const notInWorkspace = () => false;
const inWorkspace = () => true;

const extensions = (config: Record<string, any>) => {
  ExtensionDataList.registerCoreExtensionName(ENVS);
  ExtensionDataList.registerCoreExtensionName('teambit.harmony/aspect');
  const list = ExtensionDataList.fromConfigObject(config);
  // this is how it's saved in the model after "bit env set"
  list.forEach((entry) => {
    entry.config.__specific = true;
  });
  return list;
};

describe('getLaneConfigChanges', () => {
  const laneWithEnv = () => extensions({ 'my-org.envs/my-env@1.0.0': {}, [ENVS]: { env: 'my-org.envs/my-env' } });

  it('should include the env aspect with its version for a component that is new on the lane', () => {
    expect(getLaneConfigChanges(laneWithEnv(), undefined, notInWorkspace)).to.deep.equal({
      'my-org.envs/my-env@1.0.0': {},
      [ENVS]: { env: 'my-org.envs/my-env' },
    });
  });
  it('should include the env aspect when the lane replaced the env of main', () => {
    const main = extensions({ 'my-org.envs/old-env@1.0.0': {}, [ENVS]: { env: 'my-org.envs/old-env' } });
    expect(getLaneConfigChanges(laneWithEnv(), main, notInWorkspace)).to.deep.equal({
      'my-org.envs/my-env@1.0.0': {},
      [ENVS]: { env: 'my-org.envs/my-env' },
    });
  });
  it('should omit the version when the env is a component of the workspace', () => {
    expect(getLaneConfigChanges(laneWithEnv(), undefined, inWorkspace)).to.deep.equal({
      'my-org.envs/my-env': {},
      [ENVS]: { env: 'my-org.envs/my-env' },
    });
  });
  it('should keep the config of the env aspect', () => {
    const lane = extensions({ 'my-org.envs/my-env@1.0.0': { a: 1 }, [ENVS]: { env: 'my-org.envs/my-env' } });
    expect(getLaneConfigChanges(lane, undefined, inWorkspace)['my-org.envs/my-env']).to.deep.equal({ a: 1 });
  });
  it('should return only the envs config for a core env', () => {
    const lane = extensions({ 'teambit.harmony/aspect': {}, [ENVS]: { env: 'teambit.harmony/aspect' } });
    expect(getLaneConfigChanges(lane, undefined, notInWorkspace)).to.deep.equal({
      [ENVS]: { env: 'teambit.harmony/aspect' },
    });
  });
  it('should return nothing when the lane and main have the same config', () => {
    expect(getLaneConfigChanges(laneWithEnv(), laneWithEnv(), notInWorkspace)).to.deep.equal({});
  });
});

describe('getReplacedEnvKeys', () => {
  const laneEnv = 'my-org.envs/my-env';

  it('should return the env configured in the .bitmap and keep the other aspects', () => {
    const bitmapConfig = {
      'my-org.envs/old-env@1.0.0': {},
      [ENVS]: { env: 'my-org.envs/old-env' },
      'my-org.aspects/other@1.0.0': {},
    };
    expect(getReplacedEnvKeys(bitmapConfig, undefined, laneEnv)).to.deep.equal(['my-org.envs/old-env@1.0.0']);
  });
  it('should return the env of main when the .bitmap has only the env aspect', () => {
    const main = extensions({ 'my-org.envs/old-env@1.0.0': {}, [ENVS]: { env: 'my-org.envs/old-env' } });
    expect(getReplacedEnvKeys({ 'my-org.envs/old-env@2.0.0': {} }, main, laneEnv)).to.deep.equal([
      'my-org.envs/old-env@2.0.0',
    ]);
  });
  it('should return another version of the lane env', () => {
    expect(getReplacedEnvKeys({ [`${laneEnv}@0.0.1`]: {} }, undefined, laneEnv)).to.deep.equal([`${laneEnv}@0.0.1`]);
  });
  it('should keep an env that is marked as removed', () => {
    const bitmapConfig = { 'my-org.envs/old-env@1.0.0': '-', [ENVS]: { env: 'my-org.envs/old-env' } };
    expect(getReplacedEnvKeys(bitmapConfig, undefined, laneEnv)).to.deep.equal([]);
  });
  it('should return nothing when the component has no config in the .bitmap', () => {
    expect(getReplacedEnvKeys(undefined, undefined, laneEnv)).to.deep.equal([]);
  });
});
