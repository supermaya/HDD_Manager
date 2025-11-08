#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod database;
mod scanner;
mod similarity;
mod gpt_tagger;

use tauri::Manager;

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            // 데이터베이스 초기화
            let app_dir = app.path_resolver()
                .app_data_dir()
                .expect("Failed to get app data directory");

            std::fs::create_dir_all(&app_dir)?;
            let db_path = app_dir.join("metadata.db");

            database::init_database(&db_path)?;

            // 앱 상태에 DB 경로 저장
            app.manage(database::AppState {
                db_path: db_path.to_string_lossy().to_string(),
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            scanner::scan_drive,
            scanner::get_drives,
            scanner::get_drive_details,
            database::search_files,
            database::search_folders,
            database::get_all_tags,
            database::update_folder_tags,
            database::delete_drive,
            similarity::find_similar_folders,
            gpt_tagger::generate_tags_for_folder,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
