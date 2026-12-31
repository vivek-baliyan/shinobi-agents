# 0002: All timestamps are UTC

Date: 2025-11-20
Status: Accepted

Every stored timestamp is UTC: epoch milliseconds in code, ISO 8601
UTC strings in exported records. Local time zones are a display
concern and never enter storage or comparisons. Daylight saving
transitions therefore cannot reorder or duplicate entries.
