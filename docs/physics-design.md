# Motion and contact

Run `scripts/check core/types_tests.blood 8` for the shared constants and layout. Before implementation, `blood test core/types_tests.blood` exited 2 with unbound constants. The runner then exited 0 with `PASS core/types_tests.blood 8 tests`.

## G3 thin cover

Run `xvfb-run -a scripts/gates/run` for the isolated contact spike. Before implementation the native test exited 2 with unbound sweep. The completed run exited 0 with `executed=2 passed=2 failed=0 skipped=0 refused=0`.

The sphere starts at the origin with a radius of 0.10 m. A pillar spans x from 0.15 to 0.40 m. At 64 m/s a 120 Hz tick would move the centre to 0.5333 m, clear of the far face. Sweeping to the expanded near face instead stops the centre at 0.05 m within 0.001 m. An oblique approach at (63, 0, 11) m/s preserves all 11/120 m of tangential travel. This spike covers a single flat face. Full movement must resolve the earliest contact across all surfaces and project remaining displacement before repeating.

Cap frame time at 50 ms and consume at most six 120 Hz ticks. Retain input edges across zero-tick frames and consume once on the next tick. Cap chained velocity at 64 m/s.

## G4 initial workspace

Before initialization the lead recorded both `ls -la` and `ls -la prompts` exiting 0 with only the authorized prompt present. `git status --short` exited 128 outside Git and then 0 after initialization with only the prompt directory untracked. The scaffold worktree started clean.

## Production solver

The player sphere uses a conservative expansion of each box, with an extra clipping plane for a ramp. Box corners can stop a near miss slightly early. Sweep four times at most, sliding the unused displacement along contact planes. Side walls continue above the visible rims up to a 31.55 m center height cap. Jump pads accept a ground-level approach. Both ramp seams have regression coverage.

The combat pass compares a swept strike against the earliest world contact. A parry advances a bolt to contact before testing its new path. Hits and shatters change the Rush clock before expiry. The five-wave clock counts penalties upward. A hit through an exposed core always shatters it. Chains increase speed, score and fragment count. Tests cover repeated display rates, skipped render ticks and clamped catch-up.
