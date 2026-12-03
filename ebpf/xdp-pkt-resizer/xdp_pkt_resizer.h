/* SPDX-License-Identifier: GPL-2.0 */
#ifndef __XDP_PKT_RESIZER_H
#define __XDP_PKT_RESIZER_H

#include <linux/types.h>

#define PORT_STAMP_GROW   9000       /* Append 12-byte telemetry trailer */
#define PORT_SLICE_SHRINK 9001       /* Truncate UDP payload to SNAP_PAYLOAD_LEN */

#define SNAP_PAYLOAD_LEN  24         /* 14 Eth + 20 IP + 8 UDP + 24 = 66B (>= 60B ETH_ZLEN) */
#define MAX_LINEAR_PKT    4095       /* Single-page scalar bound for BPF verifier */
#define STAMP_MAGIC       0x58445021U /* "XDP!" */

struct xdp_tail_stamp {
	__be64 rx_ktime_ns;
	__be32 magic;
} __attribute__((packed));

#endif /* __XDP_PKT_RESIZER_H */
