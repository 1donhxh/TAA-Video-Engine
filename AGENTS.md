## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

### Development checkpoints

- Preserve the installed Graphify environment, project configuration, and hooks. In PowerShell, if the console command is unavailable, use the recorded interpreter: `$graphifyPython = (Get-Content graphify-out/.graphify_python -Raw).Trim()`, then run `& $graphifyPython -m graphify query "<question>"` or `& $graphifyPython -m graphify update .`.
- Before each phase or subphase, use the graph to locate affected files and trace dependencies across Studio, Remotion, Python production, and shared data models. Confirm behavior in the source and with relevant lint, compilation, and regression tests. Reuse existing contracts and components where they fit.
- Refresh the graph after implementation and record verified results, open issues, and the next checkpoint in DEVELOPMENT_ROADMAP.md. Use .graphifyignore to keep credentials, dependencies, generated media, build outputs, temporary files, and backup copies out of the index.
