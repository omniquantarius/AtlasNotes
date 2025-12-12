#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Serialize, Deserialize};
use std::fs;
use std::path::PathBuf;
use walkdir::WalkDir;
use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};
use tauri::Manager;

#[derive(Serialize)]
struct FileEntry { path: String, content: String }

#[tauri::command]
fn pick_folder(_window: tauri::Window) -> Result<String, String> {
  let dir = tauri::api::dialog::blocking::FileDialogBuilder::new()
    .set_title("Select your notes folder")
    .pick_folder();
  dir.map(|p| p.display().to_string()).ok_or_else(|| "No folder selected".into())
}

#[tauri::command]
fn read_markdown_folder(path: String) -> Result<Vec<FileEntry>, String> {
  let root = PathBuf::from(path);
  if !root.exists() { return Err("Folder does not exist".into()); }
  let mut out: Vec<FileEntry> = Vec::new();
  for entry in WalkDir::new(&root).into_iter().filter_map(|e| e.ok()) {
    let p = entry.path();
    if p.is_file() {
      if let Some(ext) = p.extension() {
        if ext.to_string_lossy().to_lowercase() == "md" {
          if let Ok(content) = fs::read_to_string(p) {
            let rel = p.strip_prefix(&root).unwrap_or(p).to_string_lossy().to_string();
            out.push(FileEntry { path: rel.replace('\\', "/"), content });
          }
        }
      }
    }
  }
  Ok(out)
}

#[derive(Serialize, Deserialize)]
struct NodeLayout { id: String, x: Option<f32>, y: Option<f32>, hidden: Option<bool> }

#[tauri::command]
fn save_layout(window: tauri::Window, layout: Vec<NodeLayout>, vault_path: Option<String>) -> Result<(), String> {
  let app_data_dir = tauri::api::path::app_data_dir(&window.config()).ok_or("Failed to get app data dir")?;
  fs::create_dir_all(&app_data_dir).map_err(|e| e.to_string())?;
  
  let filename = if let Some(path) = vault_path {
    let mut hasher = DefaultHasher::new();
    path.hash(&mut hasher);
    format!("layout_{:x}.json", hasher.finish())
  } else {
    "layout_default.json".to_string()
  };
  
  let file = app_data_dir.join(filename);
  let json = serde_json::to_string_pretty(&layout).map_err(|e| e.to_string())?;
  fs::write(&file, json).map_err(|e| e.to_string())?;
  window.emit("layout_saved", file.display().to_string()).ok();
  Ok(())
}

#[tauri::command]
fn load_layout(window: tauri::Window, vault_path: Option<String>) -> Result<Vec<NodeLayout>, String> {
  let app_data_dir = tauri::api::path::app_data_dir(&window.config()).ok_or("Failed to get app data dir")?;
  
  let filename = if let Some(path) = vault_path {
    let mut hasher = DefaultHasher::new();
    path.hash(&mut hasher);
    format!("layout_{:x}.json", hasher.finish())
  } else {
    "layout_default.json".to_string()
  };
  
  let file = app_data_dir.join(filename);
  if !file.exists() { return Ok(vec![]); }
  let data = fs::read_to_string(&file).map_err(|e| e.to_string())?;
  let layout: Vec<NodeLayout> = serde_json::from_str(&data).map_err(|e| e.to_string())?;
  Ok(layout)
}

#[tauri::command]
fn delete_layout(window: tauri::Window, vault_path: Option<String>) -> Result<(), String> {
  let app_data_dir = tauri::api::path::app_data_dir(&window.config()).ok_or("Failed to get app data dir")?;
  
  let filename = if let Some(path) = vault_path {
    let mut hasher = DefaultHasher::new();
    path.hash(&mut hasher);
    format!("layout_{:x}.json", hasher.finish())
  } else {
    "layout_default.json".to_string()
  };
  
  let file = app_data_dir.join(filename);
  if file.exists() {
    fs::remove_file(&file).map_err(|e| e.to_string())?;
    window.emit("layout_reset", {}).ok();
  }
  Ok(())
}

#[tauri::command]
fn create_note(vault_path: String, section: String, title: String, content: Option<String>) -> Result<String, String> {
  let root = PathBuf::from(&vault_path);
  if !root.exists() { return Err("Vault does not exist".into()); }
  
  // Create section directory if it doesn't exist
  let section_dir = root.join(&section);
  fs::create_dir_all(&section_dir).map_err(|e| e.to_string())?;
  
  // Generate filename from title
  let filename = format!("{}.md", title.trim().replace(" ", "-").to_lowercase());
  let file_path = section_dir.join(&filename);
  
  // Create initial content
  let initial_content = format!("# {}\n\n{}", title, content.unwrap_or_else(|| "Write your note here...".to_string()));
  
  fs::write(&file_path, initial_content).map_err(|e| e.to_string())?;
  
  Ok(file_path.strip_prefix(&root).unwrap_or(&file_path).to_string_lossy().replace('\\', "/"))
}

#[tauri::command]
fn update_note(
  vault_path: String,
  original_path: String,
  new_section: String,
  new_title: String,
  content: String
) -> Result<String, String> {
  let root = PathBuf::from(&vault_path);
  if !root.exists() { return Err("Vault does not exist".into()); }

  // Original full path
  let original_full = root.join(&original_path);

  // Ensure new section directory exists
  let new_section_dir = root.join(&new_section);
  fs::create_dir_all(&new_section_dir).map_err(|e| e.to_string())?;

  // Sanitize title for filename similar to create_note
  let new_filename = format!("{}.md", new_title.trim().replace(" ", "-").to_lowercase());
  let new_full = new_section_dir.join(&new_filename);

  // If moving/renaming, write to new path then remove old if different
  if new_full != original_full {
    fs::write(&new_full, &content).map_err(|e| e.to_string())?;
    if original_full.exists() {
      let _ = fs::remove_file(&original_full); // ignore error to avoid data loss if write succeeded
    }
  } else {
    fs::write(&original_full, &content).map_err(|e| e.to_string())?;
  }

  Ok(new_full.strip_prefix(&root).unwrap_or(&new_full).to_string_lossy().replace('\\', "/"))
}

#[tauri::command]
fn save_note(vault_path: String, note_path: String, content: String) -> Result<(), String> {
  let root = PathBuf::from(&vault_path);
  let full_path = root.join(&note_path);
  
  // Ensure parent directory exists
  if let Some(parent) = full_path.parent() {
    fs::create_dir_all(parent).map_err(|e| e.to_string())?;
  }
  
  fs::write(&full_path, content).map_err(|e| e.to_string())?;
  Ok(())
}

#[tauri::command]
fn delete_note(vault_path: String, note_path: String) -> Result<(), String> {
  let root = PathBuf::from(&vault_path);
  let full_path = root.join(&note_path);
  
  if full_path.exists() {
    fs::remove_file(&full_path).map_err(|e| e.to_string())?;
  }
  
  Ok(())
}

#[tauri::command]
fn get_sections(vault_path: String) -> Result<Vec<String>, String> {
  let root = PathBuf::from(&vault_path);
  if !root.exists() { return Ok(vec![]); }
  
  let mut sections = Vec::new();
  
  for entry in fs::read_dir(&root).map_err(|e| e.to_string())? {
    let entry = entry.map_err(|e| e.to_string())?;
    if entry.file_type().map_err(|e| e.to_string())?.is_dir() {
      if let Some(name) = entry.file_name().to_str() {
        sections.push(name.to_string());
      }
    }
  }
  
  sections.sort();
  Ok(sections)
}

fn main() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![pick_folder, read_markdown_folder, save_layout, load_layout, delete_layout, create_note, save_note, delete_note, get_sections, update_note])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
