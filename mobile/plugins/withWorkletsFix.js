const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

/**
 * Config plugin temporal para corregir un bug de compatibilidad entre
 * expo-modules-core 58.2.x y react-native-worklets 0.15.x en Android:
 * StableApi.h exige definir WORKLETS_STABLE_API_TARGET en el target CMake
 * expo-modules-worklets.
 */
module.exports = function withWorkletsFix(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const workletsCmakePath = path.join(
        modConfig.modRequest.projectRoot,
        'node_modules',
        'expo-modules-core',
        'android',
        'cmake',
        'worklets.cmake'
      );

      if (fs.existsSync(workletsCmakePath)) {
        const content = fs.readFileSync(workletsCmakePath, 'utf8');
        if (!content.includes('WORKLETS_STABLE_API_TARGET')) {
          const patch = `
target_compile_definitions(
  expo-modules-worklets
  PRIVATE
  "WORKLETS_STABLE_API_TARGET=\\"0.14.0\\""
)
`;
          fs.writeFileSync(workletsCmakePath, content + patch, 'utf8');
        }
      }

      return modConfig;
    },
  ]);
};
