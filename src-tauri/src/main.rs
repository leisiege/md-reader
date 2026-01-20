// Prevents additional console window on Windows in release builds
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::env;
use std::fs;
use std::path::PathBuf;

#[tauri::command]
fn read_markdown_file(path: Option<String>) -> Result<String, String> {
    if let Some(file_path) = path {
        let path_buf = PathBuf::from(&file_path);
        if !path_buf.exists() {
            return Err(format!("File not found: {}", file_path));
        }
        fs::read_to_string(&path_buf).map_err(|e| format!("Failed to read file: {}", e))
    } else {
        // Return default content if no file specified
        Ok(String::from("# Welcome to Markdown Reader\n\nOpen a Markdown file to get started.\n\n## Features\n\n- Fast and lightweight\n- Code highlighting\n- Math formula support\n- Table of contents\n\n```rust\nfn main() {\n    println!(\"Hello, Markdown!\");\n}\n```\n\n\\[E = mc^2\\]\n"))
    }
}

#[tauri::command]
fn get_initial_file() -> Option<String> {
    // Check if app was started with a file argument (for file associations)
    let args: Vec<String> = env::args().collect();
    println!("[DEBUG] Command line args: {:?}", args);

    env::args().nth(1).filter(|arg| {
        let path = PathBuf::from(arg);
        println!("[DEBUG] Checking file: {:?}, exists: {}", path, path.exists());
        path.exists() && (path.extension().map_or(false, |ext| {
            ext == "md" || ext == "markdown" || ext == "mdown" || ext == "mkd" || ext == "mkdn"
        }))
    })
}

#[tauri::command]
fn get_file_name(path: String) -> Result<String, String> {
    let path_buf = PathBuf::from(&path);
    path_buf
        .file_stem()
        .and_then(|s| s.to_str())
        .map(String::from)
        .ok_or_else(|| "Invalid file path".to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            read_markdown_file,
            get_initial_file,
            get_file_name
        ])
        .setup(|_app| {
            // Enable file drop
            #[cfg(target_os = "macos")]
            {
                _app.set_activation_policy(tauri::ActivationPolicy::Regular);
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
