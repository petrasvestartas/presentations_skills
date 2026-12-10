"""Print the SHA-256 hash to put in course/data.js as gate: { hash: '…' }.

    python tools/gate_hash.py "the password"

The gate compares in lower case with surrounding spaces removed, so the hash is made the same way.
"""
import hashlib
import sys

if len(sys.argv) != 2:
    sys.exit(__doc__)
print(hashlib.sha256(sys.argv[1].strip().lower().encode()).hexdigest())
