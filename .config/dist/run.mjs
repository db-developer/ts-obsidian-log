/**
 *  .config/dist/run.mjs: ts-obsidian-log
 *
 *  Command line entry of the extraction step ("npm run dist"): extracts the
 *  package from build/ into dist/ for the project in the current directory.
 *  All logic lives in extract.mjs, which is tested.
 *
 *//*
 *  Issues:
 *  - #29 Build into build/ and extract the package into dist/
 *  - #71 Add file and function documentation headers as defined in the knowledge base
 *
 *  © 2025, db-developer.
 *  Licensed under the MIT license.
 *
 *  Contributors: db-developer
 *
 *  Distributed  WITHOUT  ANY WARRANTY;  without  even the  implied
 *  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */
import { extract } from "./extract.mjs";

extract( process.cwd());
