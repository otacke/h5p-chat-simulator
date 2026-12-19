var H5PUpgrades = H5PUpgrades || {};

/**
 * Upgrades for the Game Map content type.
 */
H5PUpgrades['H5P.ChatSimulator'] = (() => {
  return {
    1: {
      /**
       * Asynchronous content upgrade hook.
       * @param {object} parameters Content parameters.
       * @param {function} finished Callback when finished.
       * @param {object} extras Extra parameters such as metadata, etc.
       */
      1: (parameters, finished, extras) => {
        if (parameters?.visuals) {
          // Ensure existing content uses previously set colors.
          parameters.visuals.useH5PTheme = false;
        }

        finished(null, parameters, extras);
      },
    },
  };
})();
