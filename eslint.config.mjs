import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url))
});

const eslintConfig = [
  { ignores: [".next/**", "out/**", "build/**", "coverage/**", "tmp/**", "next-env.d.ts"] },
  { files: ["**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"] },
  ...compat.extends("next/core-web-vitals", "next/typescript")
];

export default eslintConfig;
