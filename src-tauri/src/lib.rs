use serde::Serialize;

#[derive(Serialize)]
struct RuntimeStatus {
    ready: bool,
    detail: String,
}

#[derive(Serialize)]
struct RuntimeResult {
    status: i32,
    output: String,
}

#[cfg(windows)]
fn get_dll_path() -> Result<std::path::PathBuf, String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    Ok(exe.parent().ok_or("Cannot locate app directory")?.join("AetherAPI.dll"))
}

/// "Attach" to the local VM means validating a DLL, never a game client.
#[tauri::command]
fn aether_status() -> RuntimeStatus {
    #[cfg(windows)]
    {
        use libloading::{Library, Symbol};
        type Version = unsafe extern "C" fn() -> *const std::ffi::c_char;
        let path = match get_dll_path() {
            Ok(p) => p,
            Err(e) => return RuntimeStatus { ready: false, detail: e },
        };
        if !path.is_file() {
            return RuntimeStatus { ready: false, detail: format!("AetherAPI.dll not found: {}", path.display()) };
        }
        let result = unsafe {
            (|| -> Result<String, String> {
                let library = Library::new(&path).map_err(|e| e.to_string())?;
                let version: Symbol<Version> = library.get(b"Aether_Version\0").map_err(|e| e.to_string())?;
                let ptr = version();
                if ptr.is_null() { return Err("DLL returned null version".into()); }
                Ok(std::ffi::CStr::from_ptr(ptr).to_string_lossy().into_owned())
            })()
        };
        return match result {
            Ok(v) => RuntimeStatus { ready: true, detail: format!("Local Luau VM ready ({v}). No game process is attached.") },
            Err(e) => RuntimeStatus { ready: false, detail: format!("DLL verification failed: {e}") },
        };
    }
    #[cfg(not(windows))]
    {
        RuntimeStatus { ready: false, detail: "AetherAPI.dll requires Windows.".into() }
    }
}

#[tauri::command]
fn aether_execute(script: String) -> Result<RuntimeResult, String> {
    #[cfg(windows)]
    {
        use libloading::{Library, Symbol};
        type Run = unsafe extern "C" fn(*const std::ffi::c_char, *mut std::ffi::c_char, u32) -> i32;
        if script.len() > 1024 * 1024 { return Err("Script exceeds 1 MiB".into()); }
        let source = std::ffi::CString::new(script).map_err(|_| "Script contains an embedded null byte")?;
        let path = get_dll_path()?;
        unsafe {
            let library = Library::new(&path).map_err(|e| format!("Could not load DLL: {e}"))?;
            let run: Symbol<Run> = library.get(b"Aether_RunScript\0").map_err(|e| e.to_string())?;
            let mut output = vec![0u8; 131_072];
            let status = run(source.as_ptr(), output.as_mut_ptr().cast(), output.len() as u32);
            let message = std::ffi::CStr::from_ptr(output.as_ptr().cast()).to_string_lossy().into_owned();
            return Ok(RuntimeResult { status, output: message });
        }
    }
    #[cfg(not(windows))]
    {
        let _ = script;
        Err("AetherAPI.dll requires Windows.".into())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_http::init())
        .invoke_handler(tauri::generate_handler![aether_status, aether_execute])
        .run(tauri::generate_context!())
        .expect("error while running Noethara Studio");
}
