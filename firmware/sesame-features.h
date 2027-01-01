#pragma once

// Set to 0 to omit the paw controls, motion state and HTTP endpoint.
#ifndef SESAME_ENABLE_PAW_CONTROL
#define SESAME_ENABLE_PAW_CONTROL 1
#endif

#if SESAME_ENABLE_PAW_CONTROL != 0 && SESAME_ENABLE_PAW_CONTROL != 1
#error "SESAME_ENABLE_PAW_CONTROL must be 0 or 1"
#endif
