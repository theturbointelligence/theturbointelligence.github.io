import next from "eslint-config-next/core-web-vitals";

const config = [
  { ignores: ["out/**", ".next/**", "node_modules/**", "playwright-report/**", "test-results/**"] },
  ...next,
];

export default config;
