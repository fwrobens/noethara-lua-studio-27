# AetherAPI.dll — local Luau VM

A **native Windows DLL** built using the official Luau compiler and VM. It executes Luau in a sandboxed VM owned by this DLL, captures output/errors, and limits execution to 2 seconds.

This does NOT attach to Roblox, inject DLLs into games, bypass anti-cheat, or expose an existing game's internal ScriptContext. It does not supply Roblox's game/Players/workspace globals.

Build on Windows x64:

    cmake -S native/AetherAPI -B build/aether -A x64
    cmake --build build/aether --config Release
    ctest --test-dir build/aether -C Release --output-on-failure

The Windows GitHub Action builds and tests the DLL and uploads AetherAPI.dll as an artifact.

Exports:

    const char* Aether_Version();
    int Aether_RunScript(const char* source, char* output, uint32_t output_capacity);

Return status codes: 0 success, 1 compile/runtime error, 2 invalid input, 3 timeout, 4 internal error. Maximum source length is 1 MiB. Each call gets a new Luau state.

This is a development host embedded in the desktop process, not a hardened process isolation boundary. Do not run untrusted code from public script libraries in this build.
