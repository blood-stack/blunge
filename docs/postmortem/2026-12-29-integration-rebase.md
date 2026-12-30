# Integration checks dropped during rebase

The first arena integration passed 37 tests, then the mandatory pre-push rerun exited 127 because scripts/regression disappeared. Publication stopped before push. Inspect the local merge tree and restore its lead-owned files. Keep merge commits intact during subsequent updates.

The lookup "git rebase merge dropped changes" found fetch-before-ancestry advice but no matching remedy. The reflog showed a plain rebase moved HEAD from the integration merge to its worker parent. The diff contained exactly the plan update and test runner. A fast-forward to the saved merge restored both. After fetch and rebase with --rebase-merges, git diff --exit-code against the saved tree exited 0. All 37 tests passed again and the remote tip matched e7b7060. Compare the tree before every push and repeat the checks.

Later the renderer-only push stopped because the next card already had unstaged package scripts. The working files were preserved. Include those scripts with the control integration and verify both commits as a series before publishing.

The unstaged-changes lookup found no relevant remedy. After integration, the fetch and merge-preserving rebase exited 0, the release tree was unchanged, and the playthrough passed. Both changes reached origin/main at 17326c0.
