cmake_minimum_required(VERSION 3.20)
project(AetherAPI LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
include(FetchContent)
set(LUAU_BUILD_CLI OFF CACHE BOOL "" FORCE)
set(LUAU_BUILD_TESTS OFF CACHE BOOL "" FORCE)
FetchContent_Declare(luau
  GIT_REPOSITORY https://github.com/luau-lang/luau.git
  GIT_TAG master
  GIT_SHALLOW TRUE
)
FetchContent_MakeAvailable(luau)
add_library(AetherAPI SHARED src/AetherAPI.cpp)
target_include_directories(AetherAPI PRIVATE
  ${luau_SOURCE_DIR}/VM/include
  ${luau_SOURCE_DIR}/Compiler/include
  ${CMAKE_CURRENT_SOURCE_DIR}/include
)
target_link_libraries(AetherAPI PRIVATE Luau.Compiler Luau.VM)
include(CTest)
if(BUILD_TESTING)
  add_executable(AetherSmoke tests/smoke.cpp)
  target_include_directories(AetherSmoke PRIVATE include)
  target_link_libraries(AetherSmoke PRIVATE AetherAPI)
  add_test(NAME aether-smoke COMMAND AetherSmoke)
endif()
