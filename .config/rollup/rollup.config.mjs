// Rollup configuration with two entries:
// 1. the bundle build/lib/index.js (ES module) from src/lib/index.ts
// 2. the type declarations build/lib/index.d.ts (rollup-plugin-dts)
// obsidian is a peer dependency: both entries keep it external, it is never
// bundled.
import   typescript    from "@rollup/plugin-typescript";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import   commonjs      from "@rollup/plugin-commonjs";
import   terser        from "@rollup/plugin-terser";
import   dts           from "rollup-plugin-dts";
import { readFileSync } from "node:fs";
import { packageSourcePath } from "./sourcemap.mjs";

const isProd = ( process.env.BUILD === "production" );

const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));

// "/*!" marks the banner, so terser keeps it (see format.comments below)
const banner =
`/*! ${pkg.name} ${pkg.version} | ${pkg.license} | ${pkg.homepage.replace(/#.*$/, "")} */`;

export default [
  {
    input: "src/lib/index.ts",
    output: {
      file: "build/lib/index.js",
      format: "es",
      // inline sourcemap with the sources, and source paths inside the
      // package, so consumers' tools find no missing or outside sources
      // (see docs/design-decisions.md, #69)
      sourcemap: "inline",
      sourcemapExcludeSources: false,
      sourcemapPathTransform: packageSourcePath,
      banner,
    },
    external: [ "obsidian" ],
    plugins: [
      typescript({
        tsconfig: ".config/tsc/tsconfig.build.json",
        declaration: false,
        declarationMap: false,
        outDir: undefined      // Rollup writes output.file; an outDir from a tsconfig would conflict with it
      }),
      nodeResolve({browser: true}),
      commonjs(),
      // Terser only removes comments (production build), except the "/*!" banner
      isProd && terser({
        compress: false, // no compression and no mangling:
        mangle: false,   // the code stays as written
        format: {
          comments: /^!/,  // keep only the "/*!" banner
          beautify: true   // keep the code readable: multi-line and indented
        }
      })
    ]
  },
  {
    input: "src/lib/index.ts",
    output: { 
      file: "build/lib/index.d.ts", 
      format: "es" 
    },
    plugins: [dts()],
    external: ["obsidian"]
  }
];