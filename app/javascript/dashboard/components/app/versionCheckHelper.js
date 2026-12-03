import semver from 'semver';

// La versión de Kontrolya puede no ser semver estricta («4.20.00»): se normaliza antes de comparar
// (semver.lt lanza error con una versión inválida).
export const hasAnUpdateAvailable = (latestVersion, currentVersion) => {
  const current = semver.valid(
    String(currentVersion || '').replace(/(^|\.)0+(?=\d)/g, '$1')
  );
  if (!semver.valid(latestVersion) || !current) {
    return false;
  }
  return semver.lt(current, latestVersion);
};
