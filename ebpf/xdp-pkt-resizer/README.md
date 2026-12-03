# XDP Packet Resizer (`xdp_pkt_resizer`)

eBPF/XDP program and `BPF_PROG_TEST_RUN` harness demonstrating `bpf_xdp_adjust_tail` packet resizing on IPv4 UDP traffic:

- **Port `9000` (`PORT_STAMP_GROW`)**: appends a 12-byte `struct xdp_tail_stamp` (`rx_ktime_ns` + `"XDP!"` magic) and updates IPv4/UDP lengths + incremental RFC 1624 IPv4 header checksum.
- **Port `9001` (`PORT_SLICE_SHRINK`)**: trims UDP payload to `24` bytes (`66 B` total Ethernet frame) and updates IPv4/UDP lengths + incremental checksum.

## Build & Run

Requires `clang`, a C compiler, `libbpf-dev`, and Linux BPF headers (`sudo` or `CAP_BPF` + `CAP_NET_ADMIN`):

```bash
make
sudo ./test_xdp_pkt_resizer
```

### Expected Output

```text
[PASS] grow_telemetry_stamp: 66 B -> 78 B (rx_ktime_ns=14829304112984)
[PASS] shrink_payload_slice: 170 B -> 66 B
[PASS] passthrough_unmatched_port: 90 B unchanged
[PASS] grow_tailroom_limit: 3516 B + 12 B rejected with XDP_DROP (max_linear=3520 B)
```
