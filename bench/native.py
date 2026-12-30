"""Emit independent native tick durations (microseconds) and digests."""
import ctypes as c
import json
from time import perf_counter_ns

core = c.CDLL("./dist/native.so")
core.stress_size.restype = c.c_uint32
prepare, step, digest = core.stress_prepare, core.stress_step, core.stress_digest
prepare.argtypes = [c.c_uint64, c.c_int32]
step.argtypes = digest.argtypes = [c.c_uint64]
prepare.restype = step.restype = None
digest.restype = c.c_int32
buffer = c.create_string_buffer(core.stress_size() + 15)
base = c.c_uint64((c.addressof(buffer) + 15) & ~15)
times, checks = [], []
for sample in range(1000):
    prepare(base, sample)
    start = perf_counter_ns()
    step(base)
    elapsed = perf_counter_ns() - start
    times.append(elapsed / 1000)
    checks.append(digest(base))
print(json.dumps(dict(times=times, checks=checks)))
