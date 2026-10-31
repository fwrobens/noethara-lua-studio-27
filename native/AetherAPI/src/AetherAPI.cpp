#include "AetherAPI.h"
#include "lua.h"
#include "lualib.h"
#include "luacode.h"
#include <algorithm>
#include <chrono>
#include <cstdlib>
#include <cstring>
#include <exception>
#include <string>

namespace {
struct Context {
    std::string output;
    std::chrono::steady_clock::time_point deadline;
    bool timeout = false;
    void append(const char* p, size_t n) {
        if (!p) return;
        const size_t max_size = 120 * 1024;
        if (output.size() < max_size) output.append(p, std::min(n, max_size - output.size()));
    }
};
void copy(const std::string& value, char* out, uint32_t cap) {
    if (!out || !cap) return;
    size_t n = std::min(value.size(), static_cast<size_t>(cap - 1));
    std::memcpy(out, value.data(), n);
    out[n] = '\0';
}
void interrupt(lua_State* L, int) {
    Context* ctx = static_cast<Context*>(lua_callbacks(L)->userdata);
    if (ctx && std::chrono::steady_clock::now() >= ctx->deadline) {
        ctx->timeout = true;
        luaL_error(L, "Script exceeded the 2-second local execution limit");
    }
}
int print_callback(lua_State* L) {
    Context* ctx = static_cast<Context*>(lua_callbacks(L)->userdata);
    if (!ctx) return 0;
    int count = lua_gettop(L);
    for (int i = 1; i <= count; ++i) {
        if (i > 1) ctx->append("\t", 1);
        size_t n = 0;
        const char* s = luaL_tolstring(L, i, &n);
        ctx->append(s, n);
        lua_pop(L, 1);
    }
    ctx->append("\n", 1);
    return 0;
}
}

AETHER_API const char* Aether_Version() { return "AetherAPI 0.1 local Luau VM"; }

AETHER_API int Aether_RunScript(const char* source, char* output, uint32_t cap) {
    if (output && cap) output[0] = '\0';
    if (!source || !output || cap < 2) return 2;
    size_t len = std::strlen(source);
    if (len > 1024 * 1024) {
        copy("Script exceeds 1 MiB", output, cap);
        return 2;
    }

    try {
        Context ctx;
        ctx.deadline = std::chrono::steady_clock::now() + std::chrono::seconds(2);
        lua_State* main = luaL_newstate();
        if (!main) { copy("Failed to initialize Luau VM", output, cap); return 4; }
        luaL_openlibs(main);
        lua_callbacks(main)->userdata = &ctx;
        lua_callbacks(main)->interrupt = interrupt;
        lua_pushcfunction(main, print_callback, "print");
        lua_setglobal(main, "print");
        luaL_sandbox(main);
        lua_State* thread = lua_newthread(main);
        luaL_sandboxthread(thread);

        size_t bc_size = 0;
        char* bytecode = luau_compile(source, len, nullptr, &bc_size);
        int rc = 0;
        if (!bytecode) {
            ctx.append("Bytecode compilation failed", 27);
            rc = 4;
        } else {
            const int loaded = luau_load(thread, "=AetherEditor", bytecode, bc_size, 0);
            std::free(bytecode);
            if (loaded != 0 || lua_pcall(thread, 0, 0, 0) != 0) {
                const char* message = lua_tostring(thread, -1);
                if (message) ctx.append(message, std::strlen(message));
                rc = ctx.timeout ? 3 : 1;
            }
        }
        copy(ctx.output, output, cap);
        lua_close(main);
        return rc;
    } catch (const std::exception& e) {
        copy(e.what(), output, cap);
        return 4;
    } catch (...) {
        copy("Unknown Luau VM failure", output, cap);
        return 4;
    }
}
