# 0005: Pagination uses opaque cursors

Date: 2026-05-02
Status: Accepted

List endpoints paginate with opaque base64 cursors, not page numbers.
A cursor encodes the last seen sort key, so inserts between pages
cannot shift results. Cursors expire after 7 days; clients must re-list
from the start after that.
