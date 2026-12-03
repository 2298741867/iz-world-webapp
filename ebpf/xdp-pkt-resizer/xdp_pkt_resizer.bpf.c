// SPDX-License-Identifier: GPL-2.0
#include <linux/bpf.h>
#include <linux/if_ether.h>
#include <linux/in.h>
#include <linux/ip.h>
#include <linux/udp.h>
#include <bpf/bpf_helpers.h>
#include <bpf/bpf_endian.h>

#include "xdp_pkt_resizer.h"

/* RFC 1624 incremental 16-bit IPv4 header checksum update */
static __always_inline void ipv4_csum_update_u16(__sum16 *csum,
						 __be16 old_val,
						 __be16 new_val)
{
	__u32 sum;

	sum = (~(__u32)(*csum) & 0xffff) +
	      (~(__u32)old_val & 0xffff) +
	      (__u32)new_val;
	sum = (sum & 0xffff) + (sum >> 16);
	sum = (sum & 0xffff) + (sum >> 16);
	*csum = (__sum16)(~sum & 0xffff);
}

static __always_inline int grow_and_stamp_udp(struct xdp_md *ctx, __u64 orig_len)
{
	void *data, *data_end, *tail_ptr;
	struct ethhdr *eth;
	struct iphdr *iph;
	struct udphdr *udph;
	struct xdp_tail_stamp *stamp;
	__be16 old_tot_len, new_tot_len;

	if (orig_len > MAX_LINEAR_PKT)
		return XDP_PASS;

	if (bpf_xdp_adjust_tail(ctx, (int)sizeof(struct xdp_tail_stamp)) < 0)
		return XDP_DROP;

	/* bpf_xdp_adjust_tail invalidates all prior packet pointers */
	data = (void *)(long)ctx->data;
	data_end = (void *)(long)ctx->data_end;

	eth = data;
	if ((void *)(eth + 1) > data_end)
		return XDP_DROP;

	iph = (void *)(eth + 1);
	if ((void *)(iph + 1) > data_end)
		return XDP_DROP;

	udph = (void *)(iph + 1);
	if ((void *)(udph + 1) > data_end)
		return XDP_DROP;

	/*
	 * Keep orig_len bounded in a 64-bit register and pin tail_ptr so Clang
	 * emits the bounds check and struct store against the same pointer ID.
	 */
	asm volatile("" : "+r"(orig_len));
	orig_len &= 0x0fffULL;
	tail_ptr = data + orig_len;
	asm volatile("" : "+r"(tail_ptr));
	if (tail_ptr + sizeof(struct xdp_tail_stamp) > data_end)
		return XDP_DROP;

	stamp = tail_ptr;
	stamp->rx_ktime_ns = bpf_cpu_to_be64(bpf_ktime_get_ns());
	stamp->magic = bpf_htonl(STAMP_MAGIC);

	old_tot_len = iph->tot_len;
	new_tot_len = bpf_htons(bpf_ntohs(old_tot_len) + sizeof(struct xdp_tail_stamp));
	iph->tot_len = new_tot_len;
	ipv4_csum_update_u16(&iph->check, old_tot_len, new_tot_len);

	udph->len = bpf_htons(bpf_ntohs(udph->len) + sizeof(struct xdp_tail_stamp));
	udph->check = 0; /* Optional for UDP over IPv4 per RFC 768 */

	return XDP_PASS;
}

static __always_inline int shrink_and_slice_udp(struct xdp_md *ctx, __u64 pkt_len)
{
	const __u32 hdr_len = sizeof(struct ethhdr) + sizeof(struct iphdr) +
			      sizeof(struct udphdr);
	const __u32 target_frame_len = hdr_len + SNAP_PAYLOAD_LEN;
	void *data, *data_end;
	struct ethhdr *eth;
	struct iphdr *iph;
	struct udphdr *udph;
	__be16 old_tot_len, new_tot_len;
	int delta;

	if (pkt_len <= target_frame_len)
		return XDP_PASS;

	delta = (int)target_frame_len - (int)pkt_len; /* Negative delta trims tail */
	if (bpf_xdp_adjust_tail(ctx, delta) < 0)
		return XDP_DROP;

	data = (void *)(long)ctx->data;
	data_end = (void *)(long)ctx->data_end;

	eth = data;
	if ((void *)(eth + 1) > data_end)
		return XDP_DROP;

	iph = (void *)(eth + 1);
	if ((void *)(iph + 1) > data_end)
		return XDP_DROP;

	udph = (void *)(iph + 1);
	if ((void *)(udph + 1) > data_end)
		return XDP_DROP;

	old_tot_len = iph->tot_len;
	new_tot_len = bpf_htons(sizeof(struct iphdr) + sizeof(struct udphdr) +
				SNAP_PAYLOAD_LEN);
	iph->tot_len = new_tot_len;
	ipv4_csum_update_u16(&iph->check, old_tot_len, new_tot_len);

	udph->len = bpf_htons(sizeof(struct udphdr) + SNAP_PAYLOAD_LEN);
	udph->check = 0;

	return XDP_PASS;
}

SEC("xdp")
int xdp_resize_udp(struct xdp_md *ctx)
{
	void *data = (void *)(long)ctx->data;
	void *data_end = (void *)(long)ctx->data_end;
	struct ethhdr *eth = data;
	struct iphdr *iph;
	struct udphdr *udph;
	__u64 pkt_len;
	__u16 ip_tot_len, udp_len, dport;

	if ((void *)(eth + 1) > data_end)
		return XDP_PASS;
	if (eth->h_proto != bpf_htons(ETH_P_IP))
		return XDP_PASS;

	iph = (void *)(eth + 1);
	if ((void *)(iph + 1) > data_end)
		return XDP_PASS;

	/* Require standard 20-byte IPv4 header and unfragmented datagram */
	if (iph->version != 4 || iph->ihl != 5)
		return XDP_PASS;
	if (iph->frag_off & bpf_htons(0x3FFF))
		return XDP_PASS;
	if (iph->protocol != IPPROTO_UDP)
		return XDP_PASS;

	udph = (void *)(iph + 1);
	if ((void *)(udph + 1) > data_end)
		return XDP_PASS;

	pkt_len = (__u64)((long)data_end - (long)data);
	ip_tot_len = bpf_ntohs(iph->tot_len);
	udp_len = bpf_ntohs(udph->len);

	/* Skip malformed packets or L2-padded frames */
	if (ip_tot_len < sizeof(*iph) + sizeof(*udph))
		return XDP_PASS;
	if ((__u64)ip_tot_len + sizeof(*eth) != pkt_len)
		return XDP_PASS;
	if (udp_len < sizeof(*udph) || (__u32)udp_len + sizeof(*iph) != ip_tot_len)
		return XDP_PASS;

	dport = bpf_ntohs(udph->dest);
	if (dport == PORT_STAMP_GROW)
		return grow_and_stamp_udp(ctx, pkt_len);
	if (dport == PORT_SLICE_SHRINK)
		return shrink_and_slice_udp(ctx, pkt_len);

	return XDP_PASS;
}

char _license[] SEC("license") = "GPL";
