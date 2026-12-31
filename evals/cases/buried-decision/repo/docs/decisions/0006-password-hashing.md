# 0006: Password hashing

Date: 2026-06-18
Status: Accepted

Passwords are hashed with scrypt, one random 16-byte salt per password,
using node:crypto. Plaintext passwords are never stored, logged, or
emailed. Verification uses a constant-time comparison. Moving to a
different hash function needs a new decision record and a rehash-on-
login migration.
