CLANG      ?= clang
CC         ?= cc
ARCH_INC   := -I/usr/include/$(shell uname -m)-linux-gnu
BPF_CFLAGS := -O2 -g -Wall -Wextra -target bpf $(ARCH_INC)
CFLAGS     := -O2 -g -Wall -Wextra

all: xdp_pkt_resizer.bpf.o test_xdp_pkt_resizer

xdp_pkt_resizer.bpf.o: xdp_pkt_resizer.bpf.c xdp_pkt_resizer.h
	$(CLANG) $(BPF_CFLAGS) -c $< -o $@

test_xdp_pkt_resizer: test_xdp_pkt_resizer.c xdp_pkt_resizer.h
	$(CC) $(CFLAGS) $< -o $@ -lbpf

clean:
	rm -f xdp_pkt_resizer.bpf.o test_xdp_pkt_resizer

.PHONY: all clean
