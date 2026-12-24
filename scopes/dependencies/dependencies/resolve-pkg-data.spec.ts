import { expect } from 'chai';
import fs from 'fs-extra';
import os from 'os';
import path from 'path';
import { resolvePackageData } from './resolve-pkg-data';

describe('resolvePackageData()', () => {
  let root: string;
  const packageName = '@example/pkg';

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'resolve-pkg-data-'));
    fs.outputJsonSync(path.join(root, 'package.json'), {
      dependencies: { [packageName]: '^1.2.0' },
    });
    fs.outputJsonSync(path.join(root, 'node_modules', packageName, 'package.json'), {
      name: packageName,
      version: '1.2.3',
    });
  });

  afterEach(() => fs.removeSync(root));

  it('should read the dependent package version by its package name', () => {
    const result = resolvePackageData(root, path.join(root, 'node_modules', packageName, 'index.js'));

    expect(result?.name).to.equal(packageName);
    expect(result?.versionUsedByDependent).to.equal('^1.2.0');
  });

  it('should leave the dependent version unset when package is not declared', () => {
    fs.outputJsonSync(path.join(root, 'package.json'), { dependencies: {} });

    const result = resolvePackageData(root, path.join(root, 'node_modules', packageName, 'index.js'));

    expect(result?.versionUsedByDependent).to.be.undefined;
    expect(result?.concreteVersion).to.equal('1.2.3');
  });
});
