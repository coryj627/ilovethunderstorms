import nextVitals from "eslint-config-next/core-web-vitals";

const config = [
  {
    ignores: [".next/**", ".netlify/**", "node_modules/**"]
  },
  ...nextVitals
];

export default config;
