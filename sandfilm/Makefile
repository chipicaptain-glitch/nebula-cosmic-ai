# make ISPC=/path/to/ispc BUILD=/path/to/build
ISPC ?= ispc
BUILD ?= build
TARGET ?= avx512spr-x16
CXX = g++
CXXFLAGS = -O3 -march=native -ffast-math -fopenmp -std=c++20 -I$(BUILD) -Isrc -w
KERN = desert post optics
OBJ = $(KERN:%=$(BUILD)/%.o)
$(BUILD)/film: src/main.cpp $(wildcard src/*.hpp) $(OBJ)
	$(CXX) $(CXXFLAGS) src/main.cpp $(OBJ) -o $@
$(BUILD)/%.o: src/%.ispc src/common.isph
	@mkdir -p $(BUILD)
	$(ISPC) -O3 --opt=fast-math --target=$(TARGET) --pic $< -o $@ -h $(BUILD)/$*_ispc.h
