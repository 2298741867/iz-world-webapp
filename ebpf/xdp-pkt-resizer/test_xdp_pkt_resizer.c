// SPDX-License-Identifier: GPL-2.0
#include <arpa/inet.h>
#include <assert.h>
#include <endian.h>
#include <errno.h>
#include <linux/bpf.h>
#include <linux/if_ether.h>
#include <linux/ip.h>
#include <linux/udp.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <bpf/bpf.h>
#include <bpf/libbpf.h>

#include "xdp_pkt_resizer.h"

static uint16_t compute_ipv4_csum(const void *iph_ptr, size_t ihl_bytes)
{
	const uint16_t *words = iph_ptr;
	uint32_t sum = 0;

	for (size_t i = 0; i < ihl_bytes / 2; i++) {
		uint16_t w;

		memcpy(&w, &words[i], sizeof(w));
		sum += w;
	}
	while (sum >> 16)
		sum = (sum & 0xffff) + (sum >> 16);

	return (uint16_t)~sum;
}

static size_t build_udp_v4_pkt(uint8_t *buf, size_t buf_cap, uint16_t dport,
			       const uint8_t *payload, size_t payload_len)
{
	const size_t total_len = sizeof(struct ethhdr) + sizeof(struct iphdr) +
				 sizeof(struct udphdr) + payload_len;
	const uint8_t dst_mac[ETH_ALEN] = {0x02, 0x00, 0x00, 0x00, 0x00, 0x02};
	const uint8_t src_mac[ETH_ALEN] = {0x02, 0x00, 0x00, 0x00, 0x00, 0x01};
	struct ethhdr *eth;
	struct iphdr *iph;
	struct udphdr *udph;

	assert(total_len <= buf_cap);
	memset(buf, 0, total_len);

	eth = (struct ethhdr *)buf;
	memcpy(eth->h_dest, dst_mac, ETH_ALEN);
	memcpy(eth->h_source, src_mac, ETH_ALEN);
	eth->h_proto = htons(ETH_P_IP);

	iph = (struct iphdr *)(eth + 1);
	iph->version = 4;
	iph->ihl = 5;
	iph->ttl = 64;
	iph->protocol = IPPROTO_UDP;
	iph->tot_len = htons((uint16_t)(sizeof(*iph) + sizeof(*udph) + payload_len));
	iph->saddr = htonl(0x0a000001U); /* 10.0.0.1 */
	iph->daddr = htonl(0x0a000002U); /* 10.0.0.2 */
	iph->check = 0;
	iph->check = compute_ipv4_csum(iph, sizeof(*iph));

	udph = (struct udphdr *)(iph + 1);
	udph->source = htons(54321);
	udph->dest = htons(dport);
	udph->len = htons((uint16_t)(sizeof(*udph) + payload_len));
	udph->check = 0;

	if (payload_len > 0)
		memcpy(udph + 1, payload, payload_len);

	return total_len;
}

static void test_grow_telemetry_stamp(int prog_fd)
{
	uint8_t in_buf[256], out_buf[4096], payload[24];
	struct xdp_tail_stamp stamp;
	const struct iphdr *out_iph;
	const struct udphdr *out_udph;
	size_t in_len, exp_len;
	int err;

	memset(payload, 0xAA, sizeof(payload));
	memset(out_buf, 0xFF, sizeof(out_buf));
	in_len = build_udp_v4_pkt(in_buf, sizeof(in_buf), PORT_STAMP_GROW,
				  payload, sizeof(payload));
	exp_len = in_len + sizeof(struct xdp_tail_stamp);

	LIBBPF_OPTS(bpf_test_run_opts, topts,
		.data_in = in_buf,
		.data_size_in = (uint32_t)in_len,
		.data_out = out_buf,
		.data_size_out = sizeof(out_buf),
		.repeat = 1,
	);

	err = bpf_prog_test_run_opts(prog_fd, &topts);
	assert(err == 0);
	assert(topts.retval == XDP_PASS);
	assert(topts.data_size_out == exp_len);

	/* Original payload intact, user buffer past exp_len untouched */
	assert(memcmp(out_buf + 42, payload, sizeof(payload)) == 0);
	assert(out_buf[exp_len] == 0xFF);

	/* Verify appended timestamp and magic trailer */
	memcpy(&stamp, out_buf + in_len, sizeof(stamp));
	assert(ntohl(stamp.magic) == STAMP_MAGIC);
	assert(be64toh(stamp.rx_ktime_ns) > 0);

	/* Verify L3/L4 lengths and incremental IPv4 checksum */
	out_iph = (const struct iphdr *)(out_buf + sizeof(struct ethhdr));
	out_udph = (const struct udphdr *)(out_iph + 1);
	assert(ntohs(out_iph->tot_len) == exp_len - sizeof(struct ethhdr));
	assert(ntohs(out_udph->len) == sizeof(*out_udph) + sizeof(payload) + sizeof(stamp));
	assert(compute_ipv4_csum(out_iph, sizeof(*out_iph)) == 0);

	printf("[PASS] grow_telemetry_stamp: %zu B -> %u B (rx_ktime_ns=%llu)\n",
	       in_len, topts.data_size_out,
	       (unsigned long long)be64toh(stamp.rx_ktime_ns));
}

static void test_shrink_payload_slice(int prog_fd)
{
	uint8_t in_buf[512], out_buf[512], payload[128];
	const struct iphdr *out_iph;
	const struct udphdr *out_udph;
	size_t in_len, exp_len;
	int err;

	for (size_t i = 0; i < sizeof(payload); i++)
		payload[i] = (uint8_t)i;

	in_len = build_udp_v4_pkt(in_buf, sizeof(in_buf), PORT_SLICE_SHRINK,
				  payload, sizeof(payload));
	exp_len = sizeof(struct ethhdr) + sizeof(struct iphdr) +
		  sizeof(struct udphdr) + SNAP_PAYLOAD_LEN;

	LIBBPF_OPTS(bpf_test_run_opts, topts,
		.data_in = in_buf,
		.data_size_in = (uint32_t)in_len,
		.data_out = out_buf,
		.data_size_out = sizeof(out_buf),
		.repeat = 1,
	);

	err = bpf_prog_test_run_opts(prog_fd, &topts);
	assert(err == 0);
	assert(topts.retval == XDP_PASS);
	assert(topts.data_size_out == exp_len);

	/* First SNAP_PAYLOAD_LEN bytes preserved */
	assert(memcmp(out_buf + 42, payload, SNAP_PAYLOAD_LEN) == 0);

	out_iph = (const struct iphdr *)(out_buf + sizeof(struct ethhdr));
	out_udph = (const struct udphdr *)(out_iph + 1);
	assert(ntohs(out_iph->tot_len) == sizeof(*out_iph) + sizeof(*out_udph) + SNAP_PAYLOAD_LEN);
	assert(ntohs(out_udph->len) == sizeof(*out_udph) + SNAP_PAYLOAD_LEN);
	assert(compute_ipv4_csum(out_iph, sizeof(*out_iph)) == 0);

	printf("[PASS] shrink_payload_slice: %zu B -> %u B\n",
	       in_len, topts.data_size_out);
}

static void test_passthrough_unmatched_port(int prog_fd)
{
	uint8_t in_buf[256], out_buf[256], payload[48];
	size_t in_len;
	int err;

	memset(payload, 0x5A, sizeof(payload));
	in_len = build_udp_v4_pkt(in_buf, sizeof(in_buf), 8080,
				  payload, sizeof(payload));

	LIBBPF_OPTS(bpf_test_run_opts, topts,
		.data_in = in_buf,
		.data_size_in = (uint32_t)in_len,
		.data_out = out_buf,
		.data_size_out = sizeof(out_buf),
		.repeat = 1,
	);

	err = bpf_prog_test_run_opts(prog_fd, &topts);
	assert(err == 0);
	assert(topts.retval == XDP_PASS);
	assert(topts.data_size_out == in_len);
	assert(memcmp(in_buf, out_buf, in_len) == 0);

	printf("[PASS] passthrough_unmatched_port: %zu B unchanged\n", in_len);
}

static void test_grow_tailroom_limit(int prog_fd)
{
	long page_sz = sysconf(_SC_PAGESIZE);
	uint8_t in_buf[4096], out_buf[4096];
	uint8_t payload[3600];
	size_t max_linear, target_in_len, hdr_len, in_len;
	int err;

#if defined(__s390x__)
	const size_t tailroom = 512;
#elif defined(__powerpc__)
	const size_t tailroom = 384;
#else
	const size_t tailroom = 320;
#endif

	if (page_sz != 4096) {
		printf("[SKIP] grow_tailroom_limit: host page size is %ld B (not 4096 B)\n",
		       page_sz);
		return;
	}

	/* Leave only 4 bytes of tailroom so +12B grow fails inside the kernel */
	max_linear = (size_t)page_sz - XDP_PACKET_HEADROOM - tailroom;
	target_in_len = max_linear - 4;
	hdr_len = sizeof(struct ethhdr) + sizeof(struct iphdr) + sizeof(struct udphdr);

	memset(payload, 0x11, sizeof(payload));
	in_len = build_udp_v4_pkt(in_buf, sizeof(in_buf), PORT_STAMP_GROW,
				  payload, target_in_len - hdr_len);

	LIBBPF_OPTS(bpf_test_run_opts, topts,
		.data_in = in_buf,
		.data_size_in = (uint32_t)in_len,
		.data_out = out_buf,
		.data_size_out = sizeof(out_buf),
		.repeat = 1,
	);

	err = bpf_prog_test_run_opts(prog_fd, &topts);
	assert(err == 0);
	assert(topts.retval == XDP_DROP);
	assert(topts.data_size_out == in_len);

	printf("[PASS] grow_tailroom_limit: %zu B + 12 B rejected with XDP_DROP (max_linear=%zu B)\n",
	       in_len, max_linear);
}

int main(void)
{
	struct bpf_object *obj;
	struct bpf_program *prog;
	int err, prog_fd;

	obj = bpf_object__open_file("xdp_pkt_resizer.bpf.o", NULL);
	if (!obj) {
		fprintf(stderr, "Failed to open BPF object: %s\n", strerror(errno));
		return EXIT_FAILURE;
	}

	err = bpf_object__load(obj);
	if (err) {
		fprintf(stderr, "Failed to load BPF object (%d): %s\n"
			"Hint: run with sudo or CAP_BPF + CAP_NET_ADMIN.\n",
			err, strerror(-err));
		bpf_object__close(obj);
		return EXIT_FAILURE;
	}

	prog = bpf_object__find_program_by_name(obj, "xdp_resize_udp");
	if (!prog) {
		fprintf(stderr, "Failed to find xdp_resize_udp program\n");
		bpf_object__close(obj);
		return EXIT_FAILURE;
	}

	prog_fd = bpf_program__fd(prog);
	test_grow_telemetry_stamp(prog_fd);
	test_shrink_payload_slice(prog_fd);
	test_passthrough_unmatched_port(prog_fd);
	test_grow_tailroom_limit(prog_fd);

	bpf_object__close(obj);
	return EXIT_SUCCESS;
}
