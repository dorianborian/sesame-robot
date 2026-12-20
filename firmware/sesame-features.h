#pragma once

// Optional firmware modules are off unless explicitly enabled at build time.
#ifndef SESAME_ENABLE_PAW_CONTROL
#define SESAME_ENABLE_PAW_CONTROL 0
#endif

#if SESAME_ENABLE_PAW_CONTROL != 0 && SESAME_ENABLE_PAW_CONTROL != 1
#error "SESAME_ENABLE_PAW_CONTROL must be 0 or 1"
#endif
