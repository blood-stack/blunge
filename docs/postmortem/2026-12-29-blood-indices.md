# Fixed array indices in Blood 0.0.26

Two isolated cards encountered the same compiler diagnostic while implementing the arena and particle rings. Check index bounds before converting a runtime index to u64.

## Evidence and impact

The first arena compilation refused five tests at the i32 subscripts in arena.blood and arena_tests.blood. The particle card also reported invalid_index_type. This stopped local compilation before any player could run the affected code. The lookup for "blood invalid_index_type i32 u64 array" returned unrelated array guidance. No reusable repair applied.

## Resolution

Keep signed counters for geometry and collision arithmetic. Use guarded u64 indices for fixed arrays. The arena and particle workers converted checked indices before access. Their focused runners passed 10 arena, 10 particle and 4 audio cases. The integration runner covers both packages before publication.
