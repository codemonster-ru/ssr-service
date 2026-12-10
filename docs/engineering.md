# SSR Service engineering

## HTTP, CLI and rendering

Preserve `POST /render` and the CLI `server` and `render` commands. For changes to these contracts, verify the `component` and `props` JSON payload, HTML response, CLI stdin/stdout and exit status using the local Vue playground. Check development rendering through Vite and production rendering through built entries and assets. Use synthetic data and a local test endpoint.

For changes affecting Annabel SSR Bridge, verify both HTTP and local CLI transports against the selected consumer revision. Check the packaged CLI path or explicit script override, argument and working-directory handling, stdout HTML and failure propagation. Record the bridge and SSR Service revisions. The SSR Service tests alone cover the service side of this contract.

## Required checks

Run the checks in [CONTRIBUTING.md](../CONTRIBUTING.md) and install the Vue playground dependencies as in the [hosted Test workflow](../.github/workflows/tests.yml). Keep the hosted unit job on Node.js 22 and the applicable E2E jobs on Node.js 20 and 22 active. For changes to runtime compatibility, record the Node and Vite versions actually tested and exercise the affected peer-version range declared in `package.json`.

Obtain the applicable [commit subject check](../.github/workflows/commit-subjects.yml) and Test jobs on the actual pull request candidate before integration.

## Release authority

Follow [CONTRIBUTING.md](../CONTRIBUTING.md) and [SECURITY.md](../SECURITY.md). The [release workflow](../.github/workflows/release.yml) starts when a tag matching `v*.*.*` is pushed. It verifies that the tag is `v` followed by the package version and points to a commit reachable from `main` before publishing with npm provenance. Configuration pull requests leave package versions, release workflows and release tags untouched.
