import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

export default [
  ...next,
  ...ts,
  {
    // Browser-local blob URLs and user-supplied covers must stay on the client.
    rules: { "@next/next/no-img-element": "off" },
  },
];
