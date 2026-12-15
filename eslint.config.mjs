import nextVitals from "eslint-config-next/core-web-vitals";

const config = [
  {
    ignores: [".next/**", ".netlify/**", "node_modules/**", ".claude/**"]
  },
  ...nextVitals,
  {
    rules: {
      // eslint-plugin-react-hooks 7.1 (via eslint-config-next 16.5) flags hydrating
      // client state from browser storage / API on mount. Keep it visible as a warning
      // until those components are refactored (e.g. useSyncExternalStore).
      "react-hooks/set-state-in-effect": "warn"
    }
  }
];

export default config;
