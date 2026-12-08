/**
 *  Licensed under the MIT license.
 *
 *  Command line entry of the extraction step ("npm run dist"): extracts the
 *  package from build/ into dist/ for the project in the current directory.
 *  All logic lives in extract.mjs, which is tested.
 *
 *  Issue: #29 (build into build/ and extract the package into dist/)
 */
import { extract } from "./extract.mjs";

extract( process.cwd());
