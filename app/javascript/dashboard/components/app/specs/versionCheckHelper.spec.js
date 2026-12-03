import { hasAnUpdateAvailable } from '../versionCheckHelper';

describe('#hasAnUpdateAvailable', () => {
  it('return false if latest version is invalid', () => {
    expect(hasAnUpdateAvailable('invalid', '1.0.0')).toBe(false);
    expect(hasAnUpdateAvailable(null, '1.0.0')).toBe(false);
    expect(hasAnUpdateAvailable(undefined, '1.0.0')).toBe(false);
    expect(hasAnUpdateAvailable('', '1.0.0')).toBe(false);
  });

  it('return correct value if latest version is valid', () => {
    expect(hasAnUpdateAvailable('1.1.0', '1.0.0')).toBe(true);
    expect(hasAnUpdateAvailable('0.1.0', '1.0.0')).toBe(false);
  });

  it('acepta la versión de Kontrolya con ceros de más (4.20.00)', () => {
    expect(hasAnUpdateAvailable('4.21.0', '4.20.00')).toBe(true);
    expect(hasAnUpdateAvailable('4.12.0', '4.20.00')).toBe(false);
  });
});
