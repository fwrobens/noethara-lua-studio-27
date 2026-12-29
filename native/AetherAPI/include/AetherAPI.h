#pragma once
#include <stdint.h>
#ifdef _WIN32
#define AETHER_API extern "C" __declspec(dllexport)
#else
#define AETHER_API extern "C"
#endif
// A local Luau VM, not a game-process injector.
AETHER_API const char* Aether_Version(void);
// Status: 0 success; 1 script error; 2 invalid input; 3 timeout; 4 internal error.
AETHER_API int Aether_RunScript(const char* source, char* output, uint32_t output_capacity);
