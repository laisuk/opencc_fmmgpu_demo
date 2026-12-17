# Public Demo Deployment Workflow

## Two repositories, separate responsibilities

- **Private source checkout**: `opencc_fmmgpu` contains the engine source code, development tools, tests, build scripts,
  and a generated `docs/` tree.
- **Public demo checkout**: `opencc_fmmgpu_demo` contains the static `docs/` tree, applicable license notices, and a
  synchronization script.

Nothing in this repository compiles Rust. It copies **prebuilt** assets from the source checkout and stages no Git
changes automatically.

## First-time setup (PowerShell 7)

```powershell
# In the private source repository:
.\opencc_webgpu\build.ps1 -DeployDocs

# In the public demo repository:
.\scripts\sync-demo.ps1 -SourceRepo '..\opencc_fmmgpu'

git status --short
git diff --stat
git add .
git commit -m 'feat: publish OpenCC FMMGPU browser demo'
git push -u origin master
```

The example assumes that both repositories are located under the same parent directory. Use the appropriate local
checkout path if different.

Do not initialize the public repository from the private repository's `.git` directory or push its private history.
Maintain a fresh, independent public Git repository.

Configure GitHub Pages using:

- **Source**: Deploy from a branch
- **Branch**: `master`
- **Directory**: `/docs`

All relative module and WASM paths remain unchanged because the deployment directory structure is preserved.

The published demo is available at:

https://laisuk.github.io/opencc_fmmgpu_demo/

## Updating the public demo

After preparing a new engine build, repeat the synchronization process:

```powershell
# In the private source repository:
.\opencc_webgpu\build.ps1 -DeployDocs

# In the public demo repository:
.\scripts\sync-demo.ps1 -SourceRepo '..\opencc_fmmgpu'

git status --short
git diff --stat
```

Review the changes, then commit and push manually. GitHub Pages will automatically deploy the updated assets.

## Synchronization behavior

`scripts/sync-demo.ps1`:

- Verifies that the source contains required runtime files *before* changing the destination.
- Synchronizes only the known static deployment files and the `pkg/` and `pdf-helper/` directories.
- Replaces obsolete files inside those two runtime directories to prevent stale binary assets.
- Preserves root repository metadata, `README.md`, `.git`, and deployment scripts.
- Does **not** perform `git add`, `git commit`, or `git push`.

Avoid placing hand-edited files in `docs/pkg/` or `docs/pdf-helper/`, because these are generated deployment
directories.

## Deployment assets

The static deployment tree includes:

```text
docs/
├── .nojekyll
├── index.html
├── backend.js
├── cjkEncodingDetector.js
├── cpu-profile.html
├── cpu-profile.js
├── pkg/
├── pdf-helper/
├── README.md
├── RESULTS.md
└── LICENSE
```

These assets are served directly by GitHub Pages. No server-side conversion service or additional compilation is
required.

## Source and distribution policy

WASM artifacts, JavaScript bindings, dictionary data, and PDFium/extractor assets are publicly accessible and
inspectable.

The underlying engine is currently under active development. Its source code may be published separately in the future.

Review applicable dependency licenses before public distribution. Preserve upstream notices and license directories,
especially:

- `docs/LICENSE`
- `docs/pkg/licenses/`
- `docs/pdf-helper/`
- `docs/pdf-helper/pdfium/licenses/`

The distribution of compiled engine binaries and demonstration assets does not constitute an open-source release of the
complete engine. Applicable licenses and copyright notices continue to govern their respective components.