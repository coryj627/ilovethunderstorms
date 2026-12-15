import nextVitals from "eslint-config-next/core-web-vitals";

const config = [
  {
    ignores: [".next/**", ".netlify/**", "node_modules/**", ".claude/**"]
  },
  ...nextVitals
];

export default config;
