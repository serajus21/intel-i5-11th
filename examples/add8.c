#include <stdint.h>
#define INITIAL_A 255
#define INITIAL_B 1

uint8_t add8(uint8_t a, uint8_t b) {
    return (uint8_t)(a + b);
}

int main(void) {
    volatile uint8_t a = INITIAL_A;
    volatile uint8_t b = INITIAL_B;
    return add8(a, b);
}
