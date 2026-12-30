# Integration checks dropped during rebase

The first arena integration passed 37 tests, then the mandatory pre-push rerun exited 127 because scripts/regression disappeared. Publication stopped before push. Inspect the local merge tree and restore its lead-owned files. Keep merge commits intact during subsequent updates.

The lookup "git rebase merge dropped changes" found fetch-before-ancestry advice but no matching remedy. The reflog showed a plain rebase moved HEAD from the integration merge to its worker parent. The diff contained exactly the plan update and test runner. A fast-forward to the saved merge restored both. After fetch and rebase with --rebase-merges, git diff --exit-code against the saved tree exited 0. All 37 tests passed again and the remote tip matched e7b7060. Compare the tree before every push and repeat the checks.
