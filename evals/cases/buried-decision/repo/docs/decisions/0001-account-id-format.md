# 0001: Account id format

Date: 2025-11-03
Status: Accepted

Account ids are the `acc_` prefix followed by 12 lowercase hex digits,
e.g. `acc_1f2e3d4c5b6a`. The prefix makes ids recognizable in logs and
support tickets; 48 bits of randomness keeps collisions negligible at
our scale. Nothing else about an id carries meaning.
