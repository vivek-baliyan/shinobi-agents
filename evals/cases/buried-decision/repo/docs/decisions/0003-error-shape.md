# 0003: Error shape

Date: 2025-12-08
Status: Accepted

Errors returned to clients are `{ error: { code, message } }`. Codes are
stable snake_case strings that clients can branch on; messages are free
text for humans and may change. Internal details such as stack traces
never leave the service.
