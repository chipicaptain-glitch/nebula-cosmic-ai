ISPC ?= ispc
OUT ?= build
TARGET ?= $(shell grep -qw avx512_fp16 /proc/cpuinfo && echo avx512spr-x16 || { grep -qw avx512bw /proc/cpuinfo && echo avx512skx-x16 || echo avx2-i32x8; })
$(OUT)/world: world.cpp world.ispc Makefile
	mkdir -p $(OUT) && $(ISPC) -O3 --opt=fast-math --woff --target=$(TARGET) --pic world.ispc -o $(OUT)/world.o -h $(OUT)/world_ispc.h && g++ -std=c++20 -O3 -march=native -fopenmp -I$(OUT) world.cpp $(OUT)/world.o -o $@
