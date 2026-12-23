// Copies the films' fonts to where they are served from. Runs after every install.
import { copyFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const HERE = resolve(import.meta.dir, ".."), to = join(HERE, "public/fonts");
mkdirSync(to, { recursive: true });
for (const font of ["inter", "jetbrains-mono", "fredoka"]) for (const part of ["latin", "latin-ext"]) copyFileSync(join(HERE, `node_modules/@fontsource-variable/${font}/files/${font}-${part}-wght-normal.woff2`), join(to, `${font}-${part}.woff2`));
