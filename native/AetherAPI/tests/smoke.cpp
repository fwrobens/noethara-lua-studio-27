#include "AetherAPI.h"
#include <string>
int main() {
    char output[4096] = {};
    int rc = Aether_RunScript("print('Aether', 2 + 3)", output, sizeof(output));
    if (rc != 0 || std::string(output).find("5") == std::string::npos) return 1;
    rc = Aether_RunScript("error('expected failure')", output, sizeof(output));
    if (rc != 1 || std::string(output).find("expected failure") == std::string::npos) return 2;
    rc = Aether_RunScript("while true do end", output, sizeof(output));
    if (rc != 3 || std::string(output).find("exceeded") == std::string::npos) return 3;
    return 0;
}
