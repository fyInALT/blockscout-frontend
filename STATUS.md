# ETH2030 public-01 explorer

The transaction list, transaction details and block details use the optional
[Core API extension](https://github.com/fyInALT/blockscout/pull/1) on chain 8288002.
Set NEXT_PUBLIC_HAS_BEACON_CHAIN=true and NEXT_PUBLIC_ETH2030_DORA_URL to a
public Dora base URL to enable links for byte-matched blocks.

Local checks cover the TypeScript project, changed-file lint, 35 focused unit
tests and nine Playwright component cases across desktop, mobile and dark mode.
The replay fixture for execution block 17469 has 16 claims and a 167,664-byte
proof. Compared with 90,336 bytes of individual signatures, this adds 77,328
bytes. This comparison excludes other transaction and block overhead.

The public gateway provided metadata only. Matched-byte links and reorg states
use simulated responses. Live indexing, canonical proof retrieval and Dora
navigation still need deployment checks. Matching bytes does not establish
cryptographic validity.
