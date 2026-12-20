// Compile the real portal fragments on the host without depending on Arduino.
#include <cstdio>
#include "../firmware/captive-portal.h"
int main() { return std::fputs(index_html, stdout) == EOF; }
